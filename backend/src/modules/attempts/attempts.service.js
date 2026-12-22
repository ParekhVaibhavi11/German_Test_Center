import { ConflictError, ForbiddenError, NotFoundError } from '../../errors/AppError.js';
import * as repo from './attempts.repository.js';

export async function startOrResumeAttempt(user, { paperId, sessionId, mode }) {
  // Enforce single attempt per scheduled exam session
  if (mode === 'exam' && sessionId) {
    const finalized = await repo.findFinalizedSessionAttempt(user.id, sessionId);
    if (finalized) {
      throw new ConflictError('You have already completed this exam session.');
    }
  }

  const existing = await repo.findActiveAttempt({
    userId: user.id,
    paperId,
    sessionId: sessionId || null,
    mode,
  });
  if (existing) {
    return { attempt: existing, resumed: true };
  }
  const attempt = await repo.insertAttempt({
    userId: user.id,
    paperId,
    sessionId: sessionId || null,
    mode,
  });
  return { attempt, resumed: false };
}

export async function submitModuleForAttempt(user, attemptId, payload) {
  const existing = await repo.findAttemptById(attemptId);
  if (!existing) {
    throw new NotFoundError('Attempt not found');
  }
  if (existing.user_id !== user.id && user.role !== 'admin') {
    throw new ForbiddenError('You do not own this attempt');
  }
  if (existing.status !== 'in_progress') {
    throw new ConflictError('This attempt has already been submitted.');
  }

  const prevResponses = existing.responses_json || {};
  if (prevResponses[payload.module]?.submittedAt) {
    throw new ConflictError(`The ${payload.module} module has already been submitted.`);
  }
  const nextResponses = {
    ...prevResponses,
    [payload.module]: {
      answers: payload.responses,
      score: payload.score ?? null,
      maxScore: payload.maxScore ?? null,
      submittedAt: new Date().toISOString(),
    },
  };

  let objectiveScore = existing.objective_score;
  let objectiveMax = existing.objective_max;
  if (['listening', 'reading', 'grammar'].includes(payload.module)) {
    const lScore = Number(nextResponses.listening?.score || 0);
    const rScore = Number(nextResponses.reading?.score || 0);
    const gScore = Number(nextResponses.grammar?.score || 0);
    const lMax = Number(nextResponses.listening?.maxScore || 0);
    const rMax = Number(nextResponses.reading?.maxScore || 0);
    const gMax = Number(nextResponses.grammar?.maxScore || 0);
    objectiveScore = lScore + rScore + gScore;
    objectiveMax = lMax + rMax + gMax;
  }

  const markSubmitted = Boolean(payload.isFinal || payload.module === 'writing');
  const nextStatus = markSubmitted ? 'pending_review' : 'in_progress';

  const updated = await repo.updateAttemptModule({
    attemptId,
    responsesJson: nextResponses,
    objectiveScore,
    objectiveMax,
    nextStatus,
    markSubmitted,
  });

  return { attempt: updated };
}

export async function listMyAttempts(user) {
  const attempts = await repo.findMyAttempts(user.id);
  return { attempts };
}

export async function listAllAttemptsForRole(user) {
  const attempts = await repo.findAllAttempts({ userId: user.id, role: user.role });
  return { attempts };
}

export async function getAttemptDetail(user, attemptId) {
  const attempt = await repo.findAttemptById(attemptId);
  if (!attempt) {
    throw new NotFoundError('Attempt not found');
  }
  if (user.role === 'student' && attempt.user_id !== user.id) {
    throw new ForbiddenError('Access denied');
  }
  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherForAttempt(user.id, attempt);
    if (!allowed) {
      throw new ForbiddenError('You are not assigned to this student batch');
    }
  }
  return { attempt };
}

export async function getWritingReviewQueue(user) {
  const queue = await repo.findWritingReviewQueue({ userId: user.id, role: user.role });
  return { queue };
}

export async function gradeWritingSubmission(user, attemptId, payload) {
  const attempt = await repo.findAttemptById(attemptId);
  if (!attempt) {
    throw new NotFoundError('Attempt not found');
  }
  if (user.role === 'teacher') {
    const allowed = await repo.isTeacherForAttempt(user.id, attempt);
    if (!allowed) {
      throw new ForbiddenError('You can only grade students in your assigned batches');
    }
  }

  const updated = await repo.gradeAttemptWriting({
    attemptId,
    writingScore: payload.writingScore,
    writingMax: payload.writingMax,
    writingFeedback: payload.writingFeedback,
    gradedBy: user.id,
  });

  return { attempt: updated };
}

export async function recordAttemptWarning(user, attemptId, payload) {
  const existing = await repo.findAttemptById(attemptId);
  if (!existing) {
    throw new NotFoundError('Attempt not found');
  }
  if (existing.user_id !== user.id && user.role !== 'admin') {
    throw new ForbiddenError('You do not own this attempt');
  }
  if (existing.status !== 'in_progress') {
    return {
      attempt: {
        id: existing.id,
        warning_count: existing.warning_count ?? 0,
        warning_events: existing.warning_events ?? [],
      },
    };
  }
  const updated = await repo.appendAttemptWarning(attemptId, payload.reason);
  return { attempt: updated };
}
