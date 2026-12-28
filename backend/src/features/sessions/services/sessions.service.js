import { BadRequestError, ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { matchesAnyGermanSearch } from '../../../core/utils/searchNormalize.js';
import { resolvePaperDir, updatePackageDurations } from '../../library/services/packageUtils.js';
import * as repo from '../repositories/sessions.repository.js';

const MIN_SCHEDULE_LEAD_MS = 15 * 60 * 1000;

function assertValidScheduleStart(startDate) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    throw new BadRequestError('Valid start date and time is required');
  }
  if (startDate.getTime() < Date.now() + MIN_SCHEDULE_LEAD_MS) {
    throw new BadRequestError('Start time must be at least 15 minutes from now');
  }
}

export async function listBatchesForUser(user, query = {}) {
  const { search, page, limit, offset, isPaged } = parseListParams(query);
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
  if (!paper) {
    throw new NotFoundError('Selected test paper not found');
  }

  if (payload.moduleDurations && Object.keys(payload.moduleDurations).length > 0) {
    const dirPath = await resolvePaperDir(paper.id, paper.name || '');
    await updatePackageDurations(dirPath, payload.moduleDurations);
  }

  const startDate = new Date(payload.startTime);
  assertValidScheduleStart(startDate);
  const endDate = new Date(startDate.getTime() + payload.durationMinutes * 60 * 1000);

  const session = await repo.insertSession({
    batchId: payload.batchId,
    paperId: payload.paperId,
    title: payload.title || paper.name,
    startTime: startDate.toISOString(),
    endTime: endDate.toISOString(),
    durationMinutes: payload.durationMinutes,
    createdBy: user.id,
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

  const session = await repo.cancelSessionById(sessionId);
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
  if (!paper) {
    throw new NotFoundError('Selected test paper not found');
  }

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

  const session = await repo.updateSessionById(sessionId, {
    paperId: targetPaperId,
    title: payload.title !== undefined ? payload.title || paper.name : existing.title,
    startTime: startDate.toISOString(),
    endTime: endDate.toISOString(),
    durationMinutes: payload.durationMinutes,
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
