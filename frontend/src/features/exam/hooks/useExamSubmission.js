import { useRef, useState } from 'react';
import { attemptService } from '../../../services/attemptService.js';
import { submitAttemptModule, fetchAttemptDetail } from '../../../pages/exam/api/attemptsApi.js';

function matchesAttempt(attempt, flow, user) {
  return Boolean(flow.attemptId && attempt?.id === flow.attemptId &&
    attempt.mode === flow.mode && attempt.user_id === user.id &&
    attempt.session_id === flow.sessionId && attempt.paper_id === flow.paperId);
}

// PostgreSQL JSONB may reorder object keys. Preserve array order and value types.
function answerSnapshot(value) {
  return JSON.stringify(value, (_, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
      : item);
}

export function useExamSubmission({
  currentTest, examFlow, authUser, activeAttempt, setActiveAttempt,
  setModuleStatuses, setExamFlow, setNextModule, setScreen,
}) {
  const [completedAttempt, setCompletedAttempt] = useState(null);
  const [submissionError, setSubmissionError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pending = useRef(null);

  const completeModule = async (moduleId, reason, directAnswers = null) => {
    if (!currentTest || pending.current) return { ok: false, error: 'Submission already in progress.' };
    if (!examFlow) return { ok: false };

    const seq = examFlow?.sequence || [];
    const currentIndex = seq.indexOf(moduleId);
    const nextIndex = seq.findIndex((key, index) => index > currentIndex &&
      !activeAttempt?.responses_json?.[key]?.submittedAt);
    const hasNext = currentIndex >= 0 && nextIndex >= 0;
    const isFinal = !hasNext;

    const answers =
      directAnswers ??
      (moduleId === 'writing'
        ? attemptService.getWritingResponses(currentTest.writing) || {}
        : attemptService.getModuleAnswers(currentTest[moduleId]) || {});

    let latestAttempt = activeAttempt;
    const request = {};
    pending.current = request;
    {
      setIsSubmitting(true);
      try {
        if (!latestAttempt?.id && examFlow.attemptId) {
          latestAttempt = (await fetchAttemptDetail(examFlow.attemptId))?.attempt;
          if (pending.current !== request) return { ok: false };
        }
        if (!matchesAttempt(latestAttempt, examFlow, authUser) ||
            currentIndex !== examFlow.index || currentIndex < 0) {
          throw new Error('Could not verify this exam attempt. Your answers have been retained.');
        }
        const subRes = await submitAttemptModule(latestAttempt.id, {
          module: moduleId,
          responses: answers,
        });
        if (pending.current !== request) return { ok: false };
        {
          const receipt = subRes?.attempt;
          const saved = receipt?.responses_json?.[moduleId];
          const expectedStatus = isFinal
            ? ['pending_review', 'submitted', 'graded'].includes(receipt?.status)
            : receipt?.status === 'in_progress';
          if (!matchesAttempt(receipt, examFlow, authUser) || !expectedStatus ||
              !saved?.submittedAt || answerSnapshot(saved.answers) !== answerSnapshot(answers)) {
            throw new Error('The server did not confirm these answers. Retry to verify the save.');
          }
        }
        if (subRes?.attempt) {
          latestAttempt = subRes.attempt;
          setActiveAttempt(subRes.attempt);
        }
        setSubmissionError(null);
      } catch (err) {
        if (pending.current !== request) return { ok: false };
        pending.current = null;
        setIsSubmitting(false);
        const message = err?.message || 'Could not save your module submission. Please check your connection and retry.';
        console.warn('Could not persist module submission:', message);
        setSubmissionError({ moduleId, reason, answers, message });
        return { ok: false, error: message };
      }
    }

    setModuleStatuses((previous) => {
      const next = {
        ...previous,
        [moduleId]: { reason, completedAt: new Date().toISOString() },
      };
      attemptService.saveModuleStatuses(currentTest, next);
      return next;
    });

    if (hasNext) {
      pending.current = null;
      setIsSubmitting(false);
      const upcoming = seq[nextIndex];
      setExamFlow((prev) => (prev ? { ...prev, index: nextIndex } : prev));
      setNextModule(upcoming);
      setScreen('transition');
      return { ok: true };
    }

    try {
      const detail = await fetchAttemptDetail(latestAttempt.id);
      if (pending.current !== request) return { ok: false };
      setCompletedAttempt(matchesAttempt(detail?.attempt, examFlow, authUser) ? detail.attempt : latestAttempt);
    } catch {
      if (pending.current !== request) return { ok: false };
      setCompletedAttempt(latestAttempt);
    }
    pending.current = null;
    setIsSubmitting(false);
    setScreen('result');
    return { ok: true };
  };

  const retrySubmission = () => {
    if (!submissionError) return Promise.resolve({ ok: false });
    const { moduleId, reason, answers } = submissionError;
    return completeModule(moduleId, reason, answers);
  };

  const clearSubmissionError = () => setSubmissionError(null);

  const resetSubmission = () => {
    pending.current = null;
    setCompletedAttempt(null);
    setSubmissionError(null);
    setIsSubmitting(false);
  };

  return {
    completedAttempt,
    submissionError,
    isSubmitting,
    completeModule,
    retrySubmission,
    clearSubmissionError,
    resetSubmission,
  };
}
