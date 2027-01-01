import { BadRequestError, ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import { logger } from '../../../core/utils/logger.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { matchesAnyGermanSearch } from '../../../core/utils/searchNormalize.js';
import { resolvePaperDir, updatePackageDurations } from '../../library/services/packageUtils.js';
import {
  deleteSessionNotifications,
  sendNotification,
} from '../../notifications/services/notifications.service.js';
import * as repo from '../repositories/sessions.repository.js';

const NOTIFICATION_TITLE_MAX = 160;
const WORKSHEET_SLUGS = new Set(['worksheet', 'b1-worksheet', 'practice-test']);

export function assertSchedulablePaper(paper) {
  if (!paper) {
    throw new NotFoundError('Selected test paper not found');
  }
  if (paper.status !== 'published') {
    throw new BadRequestError('Only published test papers can be scheduled for an exam');
  }
  const isPractice = paper.usage_mode
    ? paper.usage_mode !== 'exam'
    : WORKSHEET_SLUGS.has(paper.category_slug);
  if (isPractice) {
    throw new BadRequestError('Practice-only papers cannot be scheduled for an exam');
  }
}

export function buildExamScheduleNotification({
  event = 'scheduled',
  batchName,
  title,
  startDate,
  durationMinutes,
}) {
  const safeBatch = String(batchName || 'Unknown batch').trim();
  const safeTitle = String(title || 'Exam').trim();
  const dateObj = startDate instanceof Date ? startDate : new Date(startDate);
  const formattedDate = dateObj.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = dateObj.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const prefix =
    event === 'updated'
      ? 'Exam Updated'
      : event === 'cancelled'
        ? 'Exam Cancelled'
        : 'Exam Scheduled';

  const rawTitle = `${prefix}: ${safeTitle} (${safeBatch})`;
  const notifTitle =
    rawTitle.length > NOTIFICATION_TITLE_MAX
      ? `${rawTitle.slice(0, NOTIFICATION_TITLE_MAX - 1)}…`
      : rawTitle;

  let message;
  if (event === 'updated') {
    message = `Schedule updated for ${safeTitle} (batch "${safeBatch}"): ${formattedDate} at ${formattedTime} IST (${durationMinutes} min).`;
  } else if (event === 'cancelled') {
    message = `${safeTitle} scheduled for batch "${safeBatch}" on ${formattedDate} at ${formattedTime} IST has been cancelled.`;
  } else {
    message = `${safeTitle} is scheduled for batch "${safeBatch}" on ${formattedDate} at ${formattedTime} IST (${durationMinutes} min).`;
  }

  return {
    title: notifTitle,
    message,
    severity: event === 'cancelled' ? 'warning' : 'info',
  };
}

async function notifyExamScheduleChange(user, params) {
  try {
    if (params.replaceExisting && params.sessionId) {
      await deleteSessionNotifications(params.sessionId);
    }
    const content = buildExamScheduleNotification(params);
    await sendNotification(user, {
      ...content,
      targetRole: 'all',
      targetRoles: ['admin', 'teacher', 'student'],
      category: 'exam',
      expiresAt: params.expiresAt || null,
      sessionId: params.sessionId || null,
    });
  } catch (err) {
    logger.warn('exam_schedule_notification_failed', {
      event: params.event,
      userId: user?.id,
      error: err?.message,
    });
  }
}

export function assertValidScheduleStart(startDate) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    throw new BadRequestError('Valid start date and time is required');
  }
  if (startDate.getTime() < Date.now() - 60 * 1000) {
    throw new BadRequestError('Start time cannot be in the past');
  }
}

export async function listBatchesForUser(user, query = {}) {
  const { search, page, limit, isPaged } = parseListParams(query);
  const result = await repo.findBatchesSummary({
    userId: user.id,
    role: user.role,
    search,
  });

  let rows = result.batches || [];
  if (query.branch) {
    rows =
      query.branch === 'unassigned'
        ? rows.filter((b) => !b.branch_name)
        : rows.filter((b) => b.branch_name === query.branch);
  }
  if (query.level) {
    const lvl = String(query.level).toUpperCase();
    rows = rows.filter((b) => {
      const levels = Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0 ? b.enabled_levels : [b.level];
      return levels.includes(lvl);
    });
  }
  if (query.status && query.status !== 'all') {
    rows = rows.filter((b) => (b.status || (b.is_active === false ? 'archived' : 'active')) === query.status);
  }

  if (isPaged) {
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const safeOffset = (safePage - 1) * limit;
    const pagedRows = rows.slice(safeOffset, safeOffset + limit);
    return buildPaginatedResponse('batches', pagedRows, {
      page: safePage,
      limit,
      total,
      extra: { summary: result.summary },
    });
  }

  return { data: rows, ...result };
}

export async function getBatchSessionsForUser(user, batchId, query = {}) {
  const batch = await repo.findBatchById(batchId);
  if (!batch) {
    throw new NotFoundError('Batch not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, batchId);
    if (!allowed) {
      throw new ForbiddenError('You are not assigned to this batch');
    }
  }

  const { search, page, limit, isPaged } = parseListParams(query);
  const [allSessions, counts] = await Promise.all([
    repo.findSessionsByBatch(batchId, { ...query, search }),
    repo.findSessionCountsByBatch(batchId),
  ]);

  if (isPaged) {
    const total = allSessions.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const safeOffset = (safePage - 1) * limit;
    const pagedRows = allSessions.slice(safeOffset, safeOffset + limit);
    return buildPaginatedResponse('sessions', pagedRows, {
      page: safePage,
      limit,
      total,
      extra: { batch, counts },
    });
  }

  return { data: allSessions, batch, counts, sessions: allSessions };
}

export async function scheduleExamSession(user, payload) {
  const batch = await repo.findBatchById(payload.batchId);
  if (!batch) {
    throw new NotFoundError('Batch not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, payload.batchId);
    if (!allowed) {
      throw new ForbiddenError('You can only schedule exams for your own batches');
    }
  }

  const paper = await repo.findPaperById(payload.paperId);
  assertSchedulablePaper(paper);

  if (payload.moduleDurations && Object.keys(payload.moduleDurations).length > 0) {
    const dirPath = await resolvePaperDir(paper.id, paper.name || '');
    await updatePackageDurations(dirPath, payload.moduleDurations);
  }

  const startDate = new Date(payload.startTime);
  assertValidScheduleStart(startDate);
  const endDate = new Date(startDate.getTime() + payload.durationMinutes * 60 * 1000);

  const sessionTitle = payload.title || paper.name;
  const session = await repo.insertSession({
    batchId: payload.batchId,
    paperId: payload.paperId,
    title: sessionTitle,
    startTime: startDate.toISOString(),
    endTime: endDate.toISOString(),
    durationMinutes: payload.durationMinutes,
    createdBy: user.id,
  });

  await notifyExamScheduleChange(user, {
    event: 'scheduled',
    sessionId: session.id,
    batchName: batch.name,
    title: sessionTitle,
    startDate,
    durationMinutes: payload.durationMinutes,
    expiresAt: endDate.toISOString(),
  });

  return { session };
}

export async function cancelExamSession(user, sessionId) {
  const existing = await repo.findSessionById(sessionId);
  if (!existing) {
    throw new NotFoundError('Exam session not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, existing.batch_id);
    if (!allowed) {
      throw new ForbiddenError('You can only cancel exams for your own batches');
    }
  }

  const [session, batch] = await Promise.all([
    repo.cancelSessionById(sessionId),
    repo.findBatchById(existing.batch_id),
  ]);

  const existingEndDate = existing.end_time
    ? new Date(existing.end_time)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);

  await notifyExamScheduleChange(user, {
    event: 'cancelled',
    sessionId: existing.id,
    replaceExisting: true,
    batchName: batch?.name || `Batch #${existing.batch_id}`,
    title: existing.title || 'Exam',
    startDate: existing.start_time,
    durationMinutes: existing.duration_minutes,
    expiresAt: existingEndDate.toISOString(),
  });

  return { session };
}

export async function updateExamSession(user, sessionId, payload) {
  const existing = await repo.findSessionById(sessionId);
  if (!existing) {
    throw new NotFoundError('Exam session not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, existing.batch_id);
    if (!allowed) {
      throw new ForbiddenError('You can only edit exams for your own batches');
    }
  }

  const targetPaperId = payload.paperId || existing.paper_id;
  const paper = await repo.findPaperById(targetPaperId);
  assertSchedulablePaper(paper);

  if (payload.moduleDurations && Object.keys(payload.moduleDurations).length > 0) {
    const dirPath = await resolvePaperDir(paper.id, paper.name || '');
    await updatePackageDurations(dirPath, payload.moduleDurations);
  }

  const startDate = new Date(payload.startTime);
  const existingStartMs = existing.start_time ? new Date(existing.start_time).getTime() : NaN;
  if (startDate.getTime() !== existingStartMs) {
    assertValidScheduleStart(startDate);
  }
  const endDate = new Date(startDate.getTime() + payload.durationMinutes * 60 * 1000);

  const updatedTitle = payload.title !== undefined ? payload.title || paper.name : existing.title;
  const [session, batch] = await Promise.all([
    repo.updateSessionById(sessionId, {
      paperId: targetPaperId,
      title: updatedTitle,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
      durationMinutes: payload.durationMinutes,
    }),
    repo.findBatchById(existing.batch_id),
  ]);

  await notifyExamScheduleChange(user, {
    event: 'updated',
    sessionId: existing.id,
    replaceExisting: true,
    batchName: batch?.name || `Batch #${existing.batch_id}`,
    title: updatedTitle || paper.name,
    startDate,
    durationMinutes: payload.durationMinutes,
    expiresAt: endDate.toISOString(),
  });

  return { session };
}

export async function deleteExamSessionPermanently(user, sessionId) {
  const existing = await repo.findSessionById(sessionId);
  if (!existing) {
    throw new NotFoundError('Exam session not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, existing.batch_id);
    if (!allowed) {
      throw new ForbiddenError('You can only delete exams for your own batches');
    }
  }

  const deleted = await repo.deleteSessionPermanentlyById(sessionId);
  return { deleted };
}

export async function listStudentAssignedSessions(user) {
  const sessions = await repo.findStudentSessions(user.id);
  return { sessions };
}

export async function getSessionParticipantsForUser(user, sessionId, query = {}) {
  const session = await repo.findSessionDetailById(sessionId);
  if (!session) {
    throw new NotFoundError('Exam session not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, session.batch_id);
    if (!allowed) {
      throw new ForbiddenError('You are not assigned to this batch');
    }
  }

  const { search, page, limit, isPaged } = parseListParams(query);
  const allParticipants = await repo.findSessionParticipants(sessionId);
  const filtered = allParticipants.filter((p) =>
    matchesAnyGermanSearch([p.student_name, p.student_email], search)
  );

  if (isPaged) {
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const safeOffset = (safePage - 1) * limit;
    const pagedRows = filtered.slice(safeOffset, safeOffset + limit);
    return buildPaginatedResponse('participants', pagedRows, {
      page: safePage,
      limit,
      total,
      extra: { session },
    });
  }

  return { data: filtered, session, participants: filtered };
}

export async function getParticipantResultForUser(user, sessionId, studentId) {
  const session = await repo.findSessionDetailById(sessionId);
  if (!session) {
    throw new NotFoundError('Exam session not found');
  }

  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherInBatch(user.id, session.batch_id);
    if (!allowed) {
      throw new ForbiddenError('You are not assigned to this batch');
    }
  }

  const result = await repo.findParticipantResult(sessionId, studentId);
  if (!result) {
    throw new NotFoundError('No attempt found for this student in this session');
  }

  return { session, result };
}
