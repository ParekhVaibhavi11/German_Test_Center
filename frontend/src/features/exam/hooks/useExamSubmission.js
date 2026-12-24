import { useState } from 'react';
import { attemptService } from '../../../services/attemptService.js';
import { submitAttemptModule, fetchAttemptDetail } from '../../../shared/api/attempts.api.js';
import { objectiveRows } from '../../../utils/report.js';

export function useExamSubmission({
  currentTest, examFlow, studentProfile, authUser, activeAttempt, setActiveAttempt,
  setModuleStatuses, setExamFlow, setNextModule, setScreen,
}) {
  const [submittedResponses, setSubmittedResponses] = useState({});
  const [completedAttempt, setCompletedAttempt] = useState(null);
  const [submissionError, setSubmissionError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const completeModule = async (moduleId, reason, directAnswers = null) => {
    if (!currentTest || isSubmitting) return { ok: false, error: 'Submission already in progress.' };

    const seq = examFlow?.sequence || [];
    const currentIndex = seq.indexOf(moduleId);
    const hasNext = currentIndex >= 0 && currentIndex + 1 < seq.length;
    const isFinal = !hasNext;

    const answers =
      directAnswers ??
      (moduleId === 'writing'
        ? attemptService.getWritingResponses(currentTest.writing) || {}
        : attemptService.getModuleAnswers(currentTest[moduleId]) || {});

    let score;
    let maxScore;
    if (moduleId !== 'writing' && currentTest[moduleId]) {
      const rows = objectiveRows(currentTest[moduleId], answers);
      score = rows.reduce((sum, r) => sum + Number(r.marksObtained || 0), 0);
      maxScore = rows.reduce((sum, r) => sum + Number(r.maxMarks || 0), 0);
    }

    let latestAttempt = activeAttempt;
    if (activeAttempt?.id) {
      setIsSubmitting(true);
      try {
        const subRes = await submitAttemptModule(activeAttempt.id, {
          module: moduleId,
          responses: answers,
          score,
          maxScore,
          isFinal,
        });
        if (subRes?.attempt) {
          latestAttempt = subRes.attempt;
          setActiveAttempt(subRes.attempt);
        }
        setSubmissionError(null);
      } catch (err) {
        const message = err?.message || 'Could not save your module submission. Please check your connection and retry.';
        console.warn('Could not persist module submission:', message);
        setSubmissionError({ moduleId, reason, answers, message });
        return { ok: false, error: message };
      } finally {
        setIsSubmitting(false);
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

    const nextSubmittedMap = {
      ...submittedResponses,
      [moduleId]: {
        answers,
        score: score ?? null,
        maxScore: maxScore ?? null,
        submittedAt: new Date().toISOString(),
      },
    };
    setSubmittedResponses(nextSubmittedMap);

    if (hasNext) {
      const upcoming = seq[currentIndex + 1];
      setExamFlow((prev) => (prev ? { ...prev, index: currentIndex + 1 } : prev));
      setNextModule(upcoming);
      setScreen('transition');
      return { ok: true };
    }

    if (latestAttempt?.id) {
      try {
        const detail = await fetchAttemptDetail(latestAttempt.id);
        const fetched = detail?.attempt || latestAttempt;
        setCompletedAttempt({
          ...fetched,
          responses_json: {
            ...nextSubmittedMap,
            ...(fetched.responses_json || {}),
          },
        });
      } catch {
        setCompletedAttempt({
          ...latestAttempt,
          responses_json: {
            ...nextSubmittedMap,
            ...(latestAttempt.responses_json || {}),
          },
        });
      }
    } else {
      const totalObjScore = Object.entries(nextSubmittedMap)
        .filter(([k]) => k !== 'writing')
        .reduce((s, [, v]) => s + Number(v?.score || 0), 0);
      const totalObjMax = Object.entries(nextSubmittedMap)
        .filter(([k]) => k !== 'writing')
        .reduce((s, [, v]) => s + Number(v?.maxScore || 0), 0);

      setCompletedAttempt({
        paper_id: currentTest.id,
        paper_name: currentTest.name || currentTest.title || currentTest.id,
        paper_level: currentTest.level || '',
        student_name: studentProfile?.name || authUser?.name || '',
        mode: examFlow?.mode || 'practice',
        status: 'pending_review',
        objective_score: totalObjScore,
        objective_max: totalObjMax,
        writing_score: null,
        writing_max: null,
        writing_feedback: null,
        responses_json: nextSubmittedMap,
        started_at: new Date().toISOString(),
        submitted_at: new Date().toISOString(),
      });
    }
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
    setSubmittedResponses({});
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
