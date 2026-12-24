import { withTransaction } from '../../../core/config/db.js';
import { AppError, BadRequestError, ConflictError, NotFoundError } from '../../../core/errors/AppError.js';
import {
  findBatchDetailsById,
  findScheduleConflictsForMember,
  findScheduleConflictsForNewSlot,
  findUserForBatchAssignment,
  insertAuditLog,
  listActiveBranches,
  listBatchesPaginated,
  listDynamicCourseLevels,
} from '../repositories/batches.repository.js';

export async function getBranchesCatalog() {
  return listActiveBranches();
}

export async function getCourseLevelsCatalog() {
  return listDynamicCourseLevels();
}

export async function getAllBatches(query) {
  return listBatchesPaginated(query);
}

export async function getBatchDetails(batchId) {
  const batch = await findBatchDetailsById(batchId);
  if (!batch) throw new NotFoundError('Batch not found');
  return batch;
}

export async function createNewBatch({ name, branchId, levels, capacity, description, timing, schedule }, actorId) {
  const uniqueLevels = [...new Set(levels.map((l) => l.toUpperCase()))];
  const cap = capacity ? Number(capacity) : null;

  const batch = await withTransaction(async (client) => {
    const brCheck = await client.query('SELECT id, name FROM branches WHERE id = $1 AND is_active = TRUE', [branchId]);
    if (brCheck.rows.length === 0) {
      throw new BadRequestError('Selected branch is invalid or inactive');
    }

    const { rows } = await client.query(
      `INSERT INTO batches (name, level, branch_id, capacity, description, timing, status, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, 'active', TRUE)
       RETURNING *`,
      [name.trim(), uniqueLevels[0], branchId, cap, description.trim(), timing.trim() || null]
    );
    const created = rows[0];

    for (const lvl of uniqueLevels) {
      await client.query(
        `INSERT INTO batch_courses (batch_id, level) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [created.id, lvl]
      );
    }

    if (schedule?.daysOfWeek?.length && schedule.startTime && schedule.endTime) {
      await client.query(
        `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
         VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
        [created.id, uniqueLevels[0], schedule.daysOfWeek, schedule.startTime, schedule.endTime]
      );
    }

    if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
      batchId: created.id,
      actorId,
      action: 'BATCH_CREATED',
      details: { name: created.name, branchId, levels: uniqueLevels, capacity: cap },
    });

    return created;
  });

  return getBatchDetails(batch.id);
}

export async function updateExistingBatch(batchId, payload, actorId) {
  await withTransaction(async (client) => {
    const currentRes = await client.query('SELECT * FROM batches WHERE id = $1 FOR UPDATE', [batchId]);
    if (currentRes.rows.length === 0) throw new NotFoundError('Batch not found');
    const current = currentRes.rows[0];

    const nextStatus =
      payload.status !== undefined
        ? payload.status
        : payload.is_active !== undefined
          ? payload.is_active
            ? 'active'
            : 'archived'
          : current.status;
    const nextIsActive = nextStatus === 'active';
    const nextCap =
      payload.capacity === undefined
        ? current.capacity
        : payload.capacity === '' || payload.capacity === null
          ? null
          : Number(payload.capacity);

    let nextPrimaryLevel = current.level;
    if (Array.isArray(payload.levels) && payload.levels.length > 0) {
      const uniqueLevels = [...new Set(payload.levels.map((l) => l.toUpperCase()))];
      nextPrimaryLevel = uniqueLevels[0];

      // Block removing a course level that still has assigned members
      const existingCoursesRes = await client.query(
        'SELECT level FROM batch_courses WHERE batch_id = $1',
        [batchId]
      );
      const existingLevels = existingCoursesRes.rows.map((r) => r.level);
      const removed = existingLevels.filter((l) => !uniqueLevels.includes(l));
      if (removed.length > 0) {
        const inUseRes = await client.query(
          `SELECT DISTINCT level FROM batch_member_courses WHERE batch_id = $1 AND level = ANY($2::text[])`,
          [batchId, removed]
        );
        if (inUseRes.rows.length > 0) {
          throw new BadRequestError(
            `Cannot remove course level(s) ${inUseRes.rows.map((r) => r.level).join(', ')} while members are assigned to them.`
          );
        }
        await client.query(
          `DELETE FROM batch_courses WHERE batch_id = $1 AND level = ANY($2::text[])`,
          [batchId, removed]
        );
      }
      for (const lvl of uniqueLevels) {
        await client.query(
          `INSERT INTO batch_courses (batch_id, level) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [batchId, lvl]
        );
      }
    }

    if (payload.branchId !== undefined && Number(payload.branchId) !== Number(current.branch_id)) {
      const studentCountRes = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM batch_members WHERE batch_id = $1 AND member_role = 'student'`,
        [batchId]
      );
      if ((studentCountRes.rows[0]?.cnt || 0) > 0) {
        throw new BadRequestError(
          'Cannot change branch while students are enrolled in this batch. Remove or transfer students first.'
        );
      }
    }

    await client.query(
      `UPDATE batches
       SET name = COALESCE($1, name),
           branch_id = COALESCE($2, branch_id),
           level = $3,
           capacity = $4,
           description = COALESCE($5, description),
           timing = COALESCE($6, timing),
           status = $7::varchar,
           is_active = $8,
           archived_at = CASE WHEN $7::varchar = 'archived' AND status <> 'archived' THEN NOW() WHEN $7::varchar = 'active' THEN NULL ELSE archived_at END
       WHERE id = $9`,
      [
        payload.name ?? null,
        payload.branchId ?? null,
        nextPrimaryLevel,
        nextCap,
        payload.description ?? null,
        payload.timing ?? null,
        nextStatus,
        nextIsActive,
        batchId,
      ]
    );

    if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
      batchId,
      actorId,
      action: nextStatus !== current.status ? (nextStatus === 'archived' ? 'BATCH_ARCHIVED' : 'BATCH_RESTORED') : 'BATCH_UPDATED',
      details: payload,
    });
  });

  return getBatchDetails(batchId);
}

export async function updateBatchCourses(batchId, levels, actorId) {
  return updateExistingBatch(batchId, { levels }, actorId);
}

export async function addBatchSchedule(batchId, slot, actorId) {
  await withTransaction(async (client) => {
    const batchRes = await client.query('SELECT id, name FROM batches WHERE id = $1', [batchId]);
    if (batchRes.rows.length === 0) throw new NotFoundError('Batch not found');

    const courseCheck = await client.query(
      'SELECT 1 FROM batch_courses WHERE batch_id = $1 AND level = $2',
      [batchId, slot.level]
    );
    if (courseCheck.rows.length === 0) {
      throw new BadRequestError(`Course level ${slot.level} is not enabled on this batch`);
    }

    const conflicts = await findScheduleConflictsForNewSlot(client, batchId, slot);
    if (conflicts.length > 0 && !slot.overrideConflict) {
      throw new AppError(
        `Schedule overlaps with existing batches for ${conflicts.length} assigned member(s).`,
        409,
        { code: 'SCHEDULE_CONFLICT', conflicts, requestedSlot: slot, batchName: batchRes.rows[0].name }
      );
    }

    await client.query(
      `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
       VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
      [batchId, slot.level, slot.daysOfWeek, slot.startTime, slot.endTime]
    );

    if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
      batchId,
      actorId,
      action: 'SCHEDULE_ADDED',
      details: slot,
      reason: slot.reason || null,
    });
  });

  return getBatchDetails(batchId);
}

export async function removeBatchSchedule(batchId, scheduleId, actorId) {
  await withTransaction(async (client) => {
    const { rows } = await client.query(
      `DELETE FROM batch_schedules WHERE id = $1 AND batch_id = $2 RETURNING level, days_of_week, start_time, end_time`,
      [scheduleId, batchId]
    );
    if (rows.length === 0) throw new NotFoundError('Schedule slot not found');

    if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
      batchId,
      actorId,
      action: 'SCHEDULE_REMOVED',
      details: rows[0],
    });
  });

  return getBatchDetails(batchId);
}

async function assignMemberInClient(client, batchId, { userId, memberRole, levels, overrideConflict, removeConflictingBatchIds = [], reason }, actorId) {
  const batchRes = await client.query(
    `SELECT b.id, b.name, b.branch_id, b.capacity, b.status, br.name AS branch_name
     FROM batches b
     LEFT JOIN branches br ON br.id = b.branch_id
     WHERE b.id = $1 FOR UPDATE OF b`,
    [batchId]
  );
  if (batchRes.rows.length === 0) throw new NotFoundError('Batch not found');
  const batch = batchRes.rows[0];
  if (batch.status === 'archived') {
    throw new BadRequestError('Cannot assign members to an archived batch');
  }

  const user = await findUserForBatchAssignment(client, userId);
  if (!user) throw new NotFoundError('User not found');
  if (user.status !== 'approved') {
    throw new BadRequestError(`${user.name} is not approved yet`);
  }

  const resolvedRole = memberRole || (user.role === 'teacher' ? 'teacher' : 'student');
  if (resolvedRole === 'student' && user.role !== 'student') {
    throw new BadRequestError(`${user.name} has role '${user.role}' and cannot be added as a student`);
  }
  if (resolvedRole === 'teacher' && user.role !== 'teacher') {
    throw new BadRequestError(`${user.name} has role '${user.role}' and cannot be added as a teacher`);
  }

  // Branch validation
  if (resolvedRole === 'student') {
    if (!user.branch_id || Number(user.branch_id) !== Number(batch.branch_id)) {
      throw new BadRequestError(
        `Branch mismatch: ${user.name} belongs to "${user.branch_name || 'Unassigned'}", but this batch is in "${batch.branch_name || 'Unassigned'}".`
      );
    }
  } else if (resolvedRole === 'teacher') {
    const authBranches = (user.authorized_branch_ids || []).map(Number);
    if (!authBranches.includes(Number(batch.branch_id)) && Number(user.branch_id) !== Number(batch.branch_id)) {
      throw new BadRequestError(
        `Teacher ${user.name} is not authorized for branch "${batch.branch_name}".`
      );
    }
  }

  // Duplicate membership prevention
  const dupRes = await client.query(
    'SELECT 1 FROM batch_members WHERE batch_id = $1 AND user_id = $2',
    [batchId, userId]
  );
  if (dupRes.rows.length > 0) {
    throw new ConflictError(`${user.name} is already assigned to ${batch.name}`);
  }

  // Capacity check (students only)
  if (resolvedRole === 'student' && batch.capacity) {
    const countRes = await client.query(
      `SELECT COUNT(DISTINCT user_id)::int AS cnt FROM batch_members WHERE batch_id = $1 AND member_role = 'student'`,
      [batchId]
    );
    if ((countRes.rows[0]?.cnt || 0) >= batch.capacity && !overrideConflict) {
      throw new AppError(
        `Batch capacity (${batch.capacity} students) reached for ${batch.name}.`,
        409,
        { code: 'CAPACITY_REACHED', capacity: batch.capacity, currentCount: countRes.rows[0]?.cnt || 0 }
      );
    }
  }

  // Validate enabled course levels
  const enabledRes = await client.query(
    'SELECT level FROM batch_courses WHERE batch_id = $1 ORDER BY level ASC',
    [batchId]
  );
  const enabledLevels = enabledRes.rows.map((r) => r.level);
  const targetLevels =
    Array.isArray(levels) && levels.length > 0
      ? [...new Set(levels.map((l) => l.toUpperCase()))]
      : enabledLevels.slice(0, 1);

  if (targetLevels.length === 0) {
    throw new BadRequestError('No course levels are enabled on this batch');
  }
  const invalidLevels = targetLevels.filter((l) => !enabledLevels.includes(l));
  if (invalidLevels.length > 0) {
    throw new BadRequestError(`Course level(s) ${invalidLevels.join(', ')} are not enabled on ${batch.name}`);
  }

  // Optional conflict resolution: remove from conflicting batches first
  if (Array.isArray(removeConflictingBatchIds) && removeConflictingBatchIds.length > 0) {
    for (const oldBatchId of removeConflictingBatchIds) {
      await client.query(
        'DELETE FROM batch_members WHERE batch_id = $1 AND user_id = $2',
        [oldBatchId, userId]
      );
      if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
        batchId: oldBatchId,
        actorId,
        action: 'MEMBER_MOVED_OUT',
        targetUserId: userId,
        details: { movedToBatchId: batchId, movedToBatchName: batch.name },
        reason: reason || 'Resolved schedule conflict by transferring batch',
      });
    }
  }

  // Schedule conflict detection across remaining active batches
  const conflicts = await findScheduleConflictsForMember(client, userId, batchId);
  if (conflicts.length > 0 && !overrideConflict) {
    throw new AppError(
      `Schedule conflict detected for ${user.name} across batches.`,
      409,
      {
        code: 'SCHEDULE_CONFLICT',
        member: { id: user.id, name: user.name, email: user.email, role: resolvedRole },
        conflicts,
      }
    );
  }

  await client.query(
    `INSERT INTO batch_members (batch_id, user_id, member_role) VALUES ($1, $2, $3)`,
    [batchId, userId, resolvedRole]
  );

  for (const lvl of targetLevels) {
    await client.query(
      `INSERT INTO batch_member_courses (batch_id, user_id, level) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [batchId, userId, lvl]
    );
  }

  await insertAuditLog(client, {
    batchId,
    actorId,
    action: overrideConflict && conflicts.length > 0 ? 'MEMBER_ASSIGNED_OVERRIDE' : 'MEMBER_ASSIGNED',
    targetUserId: userId,
    details: { memberRole: resolvedRole, levels: targetLevels, conflictsOverridden: conflicts.length },
    reason: reason || null,
  });

  return { userId, name: user.name, levels: targetLevels };
}

export async function assignBatchMember(batchId, payload, actorId) {
  await withTransaction((client) => assignMemberInClient(client, batchId, payload, actorId));
  return getBatchDetails(batchId);
}

export async function bulkAssignBatchMembers(batchId, { memberRole, userIds, levels, overrideConflict, reason }, actorId) {
  const succeeded = [];
  const failed = [];

  for (const userId of userIds) {
    try {
      const assigned = await withTransaction((client) =>
        assignMemberInClient(
          client,
          batchId,
          { userId, memberRole, levels, overrideConflict, reason },
          actorId
        )
      );
      succeeded.push(assigned);
    } catch (err) {
      failed.push({
        userId,
        name: err?.details?.member?.name || `User #${userId}`,
        reason: err.message,
        code: err?.details?.code || 'VALIDATION_ERROR',
        conflicts: err?.details?.conflicts || [],
      });
    }
  }

  const batch = await getBatchDetails(batchId);
  return { batch, summary: { succeeded, failed } };
}

export async function updateMemberCourses(batchId, userId, levels, actorId) {
  const uniqueLevels = [...new Set(levels.map((l) => l.toUpperCase()))];
  await withTransaction(async (client) => {
    const memberRes = await client.query(
      'SELECT 1 FROM batch_members WHERE batch_id = $1 AND user_id = $2',
      [batchId, userId]
    );
    if (memberRes.rows.length === 0) throw new NotFoundError('Member not found in this batch');

    const enabledRes = await client.query(
      'SELECT level FROM batch_courses WHERE batch_id = $1',
      [batchId]
    );
    const enabled = enabledRes.rows.map((r) => r.level);
    const invalid = uniqueLevels.filter((l) => !enabled.includes(l));
    if (invalid.length > 0) {
      throw new BadRequestError(`Course level(s) ${invalid.join(', ')} are not enabled on this batch`);
    }

    await client.query(
      'DELETE FROM batch_member_courses WHERE batch_id = $1 AND user_id = $2',
      [batchId, userId]
    );
    for (const lvl of uniqueLevels) {
      await client.query(
        'INSERT INTO batch_member_courses (batch_id, user_id, level) VALUES ($1, $2, $3)',
        [batchId, userId, lvl]
      );
    }

    if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
      batchId,
      actorId,
      action: 'MEMBER_COURSES_UPDATED',
      targetUserId: userId,
      details: { levels: uniqueLevels },
    });
  });

  return getBatchDetails(batchId);
}

export async function removeBatchMemberById(batchId, userId, reason, actorId) {
  await withTransaction(async (client) => {
    const { rows } = await client.query(
      'DELETE FROM batch_members WHERE batch_id = $1 AND user_id = $2 RETURNING member_role',
      [batchId, userId]
    );
    if (rows.length === 0) throw new NotFoundError('Member not found in this batch');

    if (payload.schedule?.daysOfWeek?.length && payload.schedule.startTime && payload.schedule.endTime) {
      const existingSlots = await client.query(
        'SELECT id FROM batch_schedules WHERE batch_id = $1 ORDER BY id ASC LIMIT 1',
        [batchId]
      );
      if (existingSlots.rows.length === 0) {
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3::text[], $4::time, $5::time)`,
          [batchId, nextPrimaryLevel, payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime]
        );
      } else {
        await client.query(
          `UPDATE batch_schedules
           SET days_of_week = $1::text[], start_time = $2::time, end_time = $3::time
           WHERE id = $4`,
          [payload.schedule.daysOfWeek, payload.schedule.startTime, payload.schedule.endTime, existingSlots.rows[0].id]
        );
      }
    }

    await insertAuditLog(client, {
      batchId,
      actorId,
      action: 'MEMBER_REMOVED',
      targetUserId: userId,
      details: { memberRole: rows[0].member_role },
      reason: reason || null,
    });
  });

  return getBatchDetails(batchId);
}
