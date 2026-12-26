import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import * as repo from '../repositories/attempts.repository.js';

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

  const hasQuestionMarks = Array.isArray(payload.questionMarks) && payload.questionMarks.length > 0;
  const computedScore = hasQuestionMarks
    ? payload.questionMarks.reduce((sum, q) => sum + Number(q.score || 0), 0)
    : payload.writingScore;
  const computedMax = hasQuestionMarks
    ? payload.questionMarks.reduce((sum, q) => sum + Number(q.maxScore || 0), 0) || payload.writingMax
    : payload.writingMax;

  const updated = await repo.gradeAttemptWriting({
    attemptId,
    writingScore: computedScore,
    writingMax: computedMax,
    writingFeedback: payload.writingFeedback,
    questionMarks: hasQuestionMarks ? payload.questionMarks : null,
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

function resolveMonthRange(monthStr) {
  const now = new Date();
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth() + 1;
  if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
    const [y, m] = monthStr.split('-').map(Number);
    if (y >= 2000 && m >= 1 && m <= 12) {
      year = y;
      month = m;
    }
  }
  const monthStart = new Date(Date.UTC(year, month - 1, 1)).toISOString();
  const monthEnd = new Date(Date.UTC(year, month, 1)).toISOString();
  const resolvedMonth = `${year}-${String(month).padStart(2, '0')}`;
  return { month: resolvedMonth, monthStart, monthEnd };
}

export async function getAttemptsHistory(user, query) {
  const range = query.month ? resolveMonthRange(query.month) : null;
  const effectiveMode = user.role === 'admin' ? 'exam' : query.mode;
  const [attempts, filters] = await Promise.all([
    repo.findAttemptsHistory({
      userId: user.id,
      role: user.role,
      batchId: query.batchId,
      studentId: query.studentId,
      mode: effectiveMode,
      monthStart: range?.monthStart || null,
      monthEnd: range?.monthEnd || null,
      search: query.search,
    }),
    repo.findAccessibleFilterOptions({ userId: user.id, role: user.role }),
  ]);

  return { attempts, filters };
}

export async function gradeSpeakingSubmission(user, attemptId, payload) {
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
  if (Number(payload.speakingScore) > Number(payload.speakingMax)) {
    throw new BadRequestError('Speaking score cannot exceed maximum score');
  }

  const updated = await repo.gradeAttemptSpeaking({
    attemptId,
    speakingScore: payload.speakingScore,
    speakingMax: payload.speakingMax,
    speakingFeedback: payload.speakingFeedback,
    gradedBy: user.id,
  });

  return { attempt: updated };
}

export async function getExamTrend(user, query = {}) {
  const results = await repo.findStudentExamTrend({
    userId: user.id,
    role: user.role,
    studentId: query.studentId ? Number(query.studentId) : null,
  });
  return { results };
}

export async function getAttemptsAnalysis(user, query) {
  const { month, monthStart, monthEnd } = resolveMonthRange(query.month);
  const [monthlyTests, batchSummary, studentSummary, attempts, filters] = await Promise.all([
    repo.findMonthlySessionsReport({
      userId: user.id,
      role: user.role,
      batchId: query.batchId,
      monthStart,
      monthEnd,
    }),
    repo.findBatchAnalysis({
      userId: user.id,
      role: user.role,
      batchId: query.batchId,
      monthStart,
      monthEnd,
    }),
    repo.findStudentAnalysis({
      userId: user.id,
      role: user.role,
      batchId: query.batchId,
      studentId: query.studentId,
      monthStart,
      monthEnd,
    }),
    repo.findAttemptsHistory({
      userId: user.id,
      role: user.role,
      batchId: query.batchId,
      studentId: query.studentId,
      mode: 'all',
      monthStart,
      monthEnd,
    }),
    repo.findAccessibleFilterOptions({ userId: user.id, role: user.role }),
  ]);

  const scored = attempts.filter((a) => Number(a.total_max) > 0);
  const avgPct =
    scored.length > 0
      ? Number(
          (
            scored.reduce((s, a) => s + (Number(a.total_score) * 100) / Number(a.total_max), 0) /
            scored.length
          ).toFixed(1)
        )
      : null;

  let topPerformer = null;
  for (const a of scored) {
    const pct = Number(((Number(a.total_score) * 100) / Number(a.total_max)).toFixed(1));
    if (!topPerformer || pct > topPerformer.pct || (pct === topPerformer.pct && Number(a.total_score) > topPerformer.total_score)) {
      topPerformer = {
        student_name: a.student_name,
        batch_name: a.batch_name,
        paper_name: a.paper_name,
        total_score: Number(a.total_score),
        total_max: Number(a.total_max),
        pct,
        submitted_at: a.submitted_at || a.started_at,
      };
    }
  }

  return {
    month,
    summary: {
      totalSessions: monthlyTests.length,
      totalAttempts: attempts.length,
      examAttempts: attempts.filter((a) => a.mode === 'exam').length,
      practiceAttempts: attempts.filter((a) => a.mode === 'practice').length,
      avgPct,
      topPerformer,
    },
    monthlyTests,
    batchSummary,
    studentSummary,
    recentAttempts: attempts.slice(0, 50),
    filters,
  };
}

async function loadOwnedFinalizedAttempt(user, attemptId) {
  const attempt = await repo.findAttemptById(attemptId);
  if (!attempt) {
    throw new NotFoundError('Attempt not found');
  }
  if (attempt.user_id !== user.id) {
    throw new ForbiddenError('Access denied');
  }
  if (attempt.status === 'in_progress') {
    throw new BadRequestError('Finish submitting your attempt before reviewing it.');
  }
  return attempt;
}

function buildInitialRevision(attempt) {
  return {
    attempt_id: attempt.id,
    user_id: attempt.user_id,
    revised_responses_json: attempt.responses_json || {},
    revealed_questions_json: {},
    revised_score: Number(attempt.objective_score ?? 0),
    revised_max: Number(attempt.objective_max ?? 0),
  };
}

export async function getAttemptRevision(user, attemptId) {
  const attempt = await loadOwnedFinalizedAttempt(user, attemptId);
  const existing = await repo.findRevisionByAttemptId(attemptId);
  return {
    attempt,
    revision: existing || buildInitialRevision(attempt),
  };
}

export async function revealRevisionQuestion(user, attemptId, { module, questionId }) {
  const attempt = await loadOwnedFinalizedAttempt(user, attemptId);
  const base = (await repo.findRevisionByAttemptId(attemptId)) || buildInitialRevision(attempt);

  const revealedMap = { ...(base.revealed_questions_json || {}) };
  const currentList = Array.isArray(revealedMap[module]) ? revealedMap[module] : [];
  if (!currentList.includes(questionId)) {
    revealedMap[module] = [...currentList, questionId];
  }

  const revision = await repo.upsertRevisionRecord({
    attemptId,
    userId: user.id,
    revisedResponsesJson: base.revised_responses_json || attempt.responses_json || {},
    revealedQuestionsJson: revealedMap,
    revisedScore: base.revised_score ?? attempt.objective_score ?? 0,
    revisedMax: base.revised_max ?? attempt.objective_max ?? 0,
  });

  return { revision };
}

export async function saveAttemptRevision(user, attemptId, { module, responses, revisedScore, revisedMax }) {
  const attempt = await loadOwnedFinalizedAttempt(user, attemptId);
  const base = (await repo.findRevisionByAttemptId(attemptId)) || buildInitialRevision(attempt);

  const revealedIds = new Set(
    Array.isArray(base.revealed_questions_json?.[module]) ? base.revealed_questions_json[module] : []
  );

  const prevModuleResponses = { ...(base.revised_responses_json?.[module] || attempt.responses_json?.[module] || {}) };
  const nextModuleResponses = { ...prevModuleResponses };

  for (const [qId, val] of Object.entries(responses || {})) {
    if (revealedIds.has(qId) && JSON.stringify(val) !== JSON.stringify(prevModuleResponses[qId])) {
      throw new BadRequestError(`Cannot revise question "${qId}" after revealing its answer.`);
    }
    if (!revealedIds.has(qId)) {
      nextModuleResponses[qId] = val;
    }
  }

  const nextResponsesJson = {
    ...(base.revised_responses_json || attempt.responses_json || {}),
    [module]: nextModuleResponses,
  };

  const revision = await repo.upsertRevisionRecord({
    attemptId,
    userId: user.id,
    revisedResponsesJson: nextResponsesJson,
    revealedQuestionsJson: base.revealed_questions_json || {},
    revisedScore: revisedScore ?? base.revised_score ?? attempt.objective_score ?? 0,
    revisedMax: revisedMax ?? base.revised_max ?? attempt.objective_max ?? 0,
  });

  return { revision };
}
