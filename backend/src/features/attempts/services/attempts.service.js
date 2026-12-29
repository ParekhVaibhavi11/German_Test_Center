import { isDeepStrictEqual } from 'node:util';
import { withTransaction } from '../../../core/config/db.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { matchesAnyGermanSearch } from '../../../core/utils/searchNormalize.js';
import * as repo from '../repositories/attempts.repository.js';

import { readPaperBundle } from '../../library/services/library.package.js';
import { accessiblePaper } from '../../library/services/library.service.js';
import { candidatePaper, gradeModule, preparePaper, reviewRows } from '../../scoring/paper.js';

async function snapshot(client, attempt, targetModule) {
  const saved = await repo.attemptPaper(attempt.id, client);
  if (saved) return saved;
  // Existing active attempts without a snapshot are bound once on first resume.
  const { rows: [paper] } = await client.query(
    'SELECT id, name, level, status FROM test_papers WHERE id=$1 FOR SHARE', [attempt.paper_id]);
  if (!paper) throw new NotFoundError('Paper unavailable.');
  const raw = await readPaperBundle(paper).catch(() => null);
  if (!raw) throw new ConflictError('Paper content is unavailable.');
  raw.corrections = await repo.correctionRows(client, paper.id);
  const frozen = preparePaper(raw, targetModule);
  frozen.targetModule = targetModule ?? null;
  await repo.storePaper(client, attempt.id, frozen);
  return frozen;
}

export async function startOrResumeAttempt(user, { paperId, sessionId, mode, targetModule }) {
  if (user.role !== 'student') throw new ForbiddenError('Only students may start attempts.');
  if (mode === 'exam') {
    if (!sessionId) throw new BadRequestError('Select an exam session.');
    return withTransaction(async client => {
      const session = await repo.lockAdmission(client, user.id, sessionId);
      if (!session || session.paper_id !== paperId) {
        throw new ForbiddenError('This paper is not assigned to you for this session.');
      }
      if (!session.is_active || session.status === 'cancelled' || !session.is_open) {
        throw new ConflictError('This exam session is not open.');
      }
      const attempts = await repo.lockSessionAttempts(client, user.id, sessionId);
      const [existing] = attempts;
      if (attempts.length > 1 || (existing && existing.paper_id !== paperId)) {
        throw new ConflictError('Conflicting exam records. Please contact your teacher.');
      }
      if (existing) {
        if (existing.status !== 'in_progress') {
          throw new ConflictError('You have already completed this exam session.');
        }
        await snapshot(client, existing);
        return { attempt: existing, resumed: true };
      }
      const attempt = await repo.insertAttempt({ userId: user.id, paperId, sessionId, mode }, client);
      await snapshot(client, attempt);
      return { attempt, resumed: false };
    });
  }

  await accessiblePaper(user, paperId, true);
  return withTransaction(async client => {
    const previous = await repo.findPractice(client, user.id, paperId, targetModule);
    const attempt = previous || await repo.insertAttempt({ userId: user.id, paperId, mode }, client);
    await snapshot(client, attempt, targetModule);
    return { attempt, resumed: Boolean(previous) };
  });
}

export async function submitModuleForAttempt(user, attemptId, payload) {
  return withTransaction(client => saveModule(client, user, attemptId, payload));
}

async function saveModule(client, user, attemptId, payload) {
  const existing = await repo.lockAttempt(client, attemptId);
  if (!existing) {
    throw new NotFoundError('Attempt not found');
  }
  if (user.role !== 'student' || existing.user_id !== user.id) {
    throw new ForbiddenError('Only the owner may submit this attempt.');
  }
  // A lost response can be retried after the final transaction committed.
  const saved = existing.responses_json?.[payload.module];
  if (saved?.submittedAt &&
      isDeepStrictEqual(saved.answers, payload.responses)) {
    return { attempt: existing };
  }
  if (existing.status !== 'in_progress') {
    throw new ConflictError('This attempt has already been submitted.');
  }

  const prevResponses = existing.responses_json || {};
  if (prevResponses[payload.module]?.submittedAt) {
    throw new ConflictError(`The ${payload.module} module has already been submitted.`);
  }
  const frozen = await repo.attemptPaper(attemptId, client);
  if (!frozen) throw new ConflictError('Resume this attempt before submitting.');
  const expected = frozen.modules.find(key => !prevResponses[key]?.submittedAt);
  if (expected !== payload.module) throw new ConflictError('Submit the next assigned module.');
  const nextResponses = {
    ...prevResponses,
    [expected]: { answers: payload.responses, submittedAt: new Date().toISOString() },
  };
  // Recompute prior modules too, including responses from pre-migration starts.
  let objectiveScore = 0;
  let objectiveMax = 0;
  for (const key of frozen.modules) {
    const response = nextResponses[key];
    if (!response?.submittedAt || key === 'writing') continue;
    const marks = gradeModule(frozen[key], response.answers);
    Object.assign(response, marks);
    objectiveScore += marks.score;
    objectiveMax += marks.maxScore;
  }
  const markSubmitted = frozen.modules.every(key => nextResponses[key]?.submittedAt);
  const nextStatus = markSubmitted ? 'pending_review' : 'in_progress';

  const updated = await repo.updateAttemptModule({
    attemptId,
    responsesJson: nextResponses,
    objectiveScore,
    objectiveMax,
    nextStatus,
    markSubmitted,
  }, client);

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

export async function getWritingReviewQueue(user, query = {}) {
  const allQueue = await repo.findWritingReviewQueue({ userId: user.id, role: user.role });
  const { search, page, limit, isPaged } = parseListParams(query);
  const status = query.status && query.status !== 'all' ? String(query.status) : '';
  const batchName = query.batch ? String(query.batch) : '';

  const counts = {
    all: allQueue.length,
    pending_review: allQueue.filter((i) => i.status === 'pending_review').length,
    graded: allQueue.filter((i) => i.status === 'graded').length,
  };

  const filtered = allQueue.filter((item) => {
    if (status && item.status !== status) return false;
    if (batchName && (item.batch_name || '') !== batchName) return false;
    return matchesAnyGermanSearch(
      [item.student_name, item.student_email, item.paper_name || item.paper_id],
      search
    );
  });

  if (isPaged) {
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const safeOffset = (safePage - 1) * limit;
    const pagedRows = filtered.slice(safeOffset, safeOffset + limit);
    return buildPaginatedResponse('queue', pagedRows, {
      page: safePage,
      limit,
      total,
      extra: { counts },
    });
  }

  return { data: filtered, queue: filtered, counts };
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

  if (attempt.status === 'in_progress') throw new ConflictError('Attempt is not complete.');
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

export async function getAttemptsHistory(user, query = {}) {
  const range = query.month ? resolveMonthRange(query.month) : null;
  const effectiveMode = user.role === 'admin' ? 'exam' : query.mode;
  const { search, page, limit, isPaged } = parseListParams(query);
  const [attempts, filters] = await Promise.all([
    repo.findAttemptsHistory({
      userId: user.id,
      role: user.role,
      batchId: query.batchId,
      studentId: query.studentId,
      mode: effectiveMode,
      monthStart: range?.monthStart || null,
      monthEnd: range?.monthEnd || null,
      search,
    }),
    repo.findAccessibleFilterOptions({ userId: user.id, role: user.role }),
  ]);

  if (isPaged) {
    const total = attempts.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const safeOffset = (safePage - 1) * limit;
    const pagedRows = attempts.slice(safeOffset, safeOffset + limit);
    return buildPaginatedResponse('attempts', pagedRows, {
      page: safePage,
      limit,
      total,
      extra: { filters },
    });
  }

  return { data: attempts, attempts, filters };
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

export async function getAttemptPaper(user, attemptId) {
  const { attempt } = await getAttemptDetail(user, attemptId);
  let frozen = await repo.attemptPaper(attemptId);
  if (!frozen) {
    const paper = await repo.findPaperById(attempt.paper_id);
    if (!paper) throw new NotFoundError('No historical paper snapshot available.');
    const raw = await readPaperBundle(paper).catch(() => null);
    if (!raw) throw new NotFoundError('No historical paper snapshot available.');
    try {
      frozen = preparePaper(raw, null);
    } catch {
      const sequence = Array.isArray(raw.config?.sections)
        ? raw.config.sections.filter((key) => raw.modules.includes(key) && raw[key]?.data)
        : raw.modules.filter((key) => raw[key]?.data);
      frozen = { paper: raw.paper, config: raw.config || {}, modules: sequence };
      for (const mod of sequence) {
        frozen[mod] = raw[mod];
      }
    }
  }
  const result = candidatePaper(frozen);
  if (attempt.status === 'in_progress') return result;
  const staff = user.role !== 'student';
  const released = staff || (attempt.mode === 'exam' && attempt.session_end_time &&
    new Date(attempt.session_end_time) < new Date() && !(await repo.pendingExam(user.id, attempt.paper_id)));
  const revision = !staff && attempt.mode === 'practice' && !(await repo.pendingExam(user.id, attempt.paper_id))
    ? await repo.findRevisionByAttemptId(attemptId) : null;
  for (const key of frozen.modules) {
    const answers = attempt.responses_json[key]?.answers || {};
    const visible = released ? true : revision?.revealed_questions_json?.[key] || [];
    result[key].reviewRows = reviewRows(frozen[key], key === 'writing' ? answers.part1 || {} : answers, visible);
    if (staff) result[key].answers = frozen[key].answers;
  }
  return result;
}

function requirePractice(user, attempt) {
  if (!attempt || user.id !== attempt.user_id) throw new ForbiddenError('Access denied');
  if (attempt.mode !== 'practice' || attempt.status === 'in_progress') {
    throw new BadRequestError('Only completed practice attempts can be revised.');
  }
}

function buildInitialRevision(attempt) {
  return {
    attempt_id: attempt.id,
    user_id: attempt.user_id,
    revised_responses_json: structuredClone(attempt.responses_json || {}),
    revealed_questions_json: {},
    revised_score: Number(attempt.objective_score ?? 0),
    revised_max: Number(attempt.objective_max ?? 0),
  };
}

function revisionResult(attempt, revision, frozen, pending) {
  const rows = {};
  for (const key of frozen.modules) {
    if (key === 'writing') continue;
    rows[key] = reviewRows(frozen[key], revision.revised_responses_json[key]?.answers || {},
      pending ? [] : revision.revealed_questions_json[key] || []);
  }
  return { attempt, revision, rows };
}

export async function getAttemptRevision(user, attemptId) {
  const attempt = await repo.findAttemptById(attemptId);
  requirePractice(user, attempt);
  const frozen = await repo.attemptPaper(attemptId);
  if (!frozen) throw new NotFoundError('No historical paper snapshot available.');
  const revision = await repo.findRevisionByAttemptId(attemptId) || buildInitialRevision(attempt);
  return revisionResult(attempt, revision, frozen, await repo.pendingExam(user.id, attempt.paper_id));
}

async function revise(user, attemptId, { module, questionId, responses }) {
  return withTransaction(async client => {
    const attempt = await repo.lockAttempt(client, attemptId);
    requirePractice(user, attempt);
    const frozen = await repo.attemptPaper(attemptId, client);
    if (!frozen?.modules.includes(module)) throw new BadRequestError('Module unavailable.');
    const base = await repo.findRevisionByAttemptId(attemptId, client) || buildInitialRevision(attempt);
    const revealed = base.revealed_questions_json;
    const locked = new Set(revealed[module] || []);
    const revised = base.revised_responses_json;
    const answers = revised[module].answers;
    const original = reviewRows(frozen[module], attempt.responses_json[module].answers, false);
    const pending = await repo.pendingExam(user.id, attempt.paper_id, client);
    if (questionId) {
      if (!original.some(row => row.q === questionId)) throw new BadRequestError('Unknown question.');
      if (pending) {
        throw new ConflictError('Answers are unavailable while this paper is assigned for an exam.');
      }
      locked.add(questionId);
      revealed[module] = [...locked];
    } else {
      const changes = responses.answers ?? responses;
      if (!changes || Array.isArray(changes) || typeof changes !== 'object') {
        throw new BadRequestError('Expected an answer map.');
      }
      for (const [key, value] of Object.entries(changes)) {
        const row = original.find(item => item.q === key);
        if (!row) throw new BadRequestError('Unknown question.');
        if ((row.ok || locked.has(key)) && !isDeepStrictEqual(value, answers[key])) {
          throw new ConflictError('This question is locked.');
        }
        answers[key] = value;
      }
    }
    let revisedScore = 0;
    let revisedMax = 0;
    for (const key of frozen.modules) {
      if (key === 'writing') continue;
      const marks = gradeModule(frozen[key], revised[key].answers);
      Object.assign(revised[key], marks);
      revisedScore += marks.score;
      revisedMax += marks.maxScore;
    }
    const revision = await repo.upsertRevisionRecord({
      attemptId, userId: user.id, revisedResponsesJson: revised, revealedQuestionsJson: revealed,
      revisedScore, revisedMax,
    }, client);
    return revisionResult(attempt, revision, frozen, pending);
  });
}

export const revealRevisionQuestion = revise;
export const saveAttemptRevision = revise;
