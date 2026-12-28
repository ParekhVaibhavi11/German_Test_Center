import { ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import { resolvePaperDir, updatePackageDurations } from '../../library/services/packageUtils.js';
import * as repo from '../repositories/sessions.repository.js';

export async function listBatchesForUser(user, query) {
  return repo.findBatchesSummary({
    userId: user.id,
    role: user.role,
    search: query.search,
  });
}

export async function getBatchSessionsForUser(user, batchId, query) {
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

  const [sessions, counts] = await Promise.all([
    repo.findSessionsByBatch(batchId, query),
    repo.findSessionCountsByBatch(batchId),
  ]);

  return { batch, counts, sessions };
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

export async function getSessionParticipantsForUser(user, sessionId) {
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

  const participants = await repo.findSessionParticipants(sessionId);
  return { session, participants };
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
