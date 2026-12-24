import { useState } from 'react';
import { startOrResumeAttempt, recordAttemptWarning } from '../../../services/api/attempts.api.js';

export function useExamAttempt() {
  const [activeAttempt, setActiveAttempt] = useState(null);

  const startAttempt = async (paperId, sessionId, mode) => {
    try {
      const res = await startOrResumeAttempt({ paperId, sessionId, mode });
      setActiveAttempt(res?.attempt || null);
    } catch (error) {
      console.warn('Could not persist attempt start:', error?.message || error);
      if (mode !== 'exam') setActiveAttempt(null);
    }
  };

  const handleExamWarning = async (reason) => {
    setActiveAttempt((prev) =>
      prev ? { ...prev, warning_count: Number(prev.warning_count || 0) + 1 } : prev
    );
    if (activeAttempt?.id) {
      try {
        const res = await recordAttemptWarning(activeAttempt.id, reason);
        if (res?.attempt) {
          setActiveAttempt((prev) =>
            prev
              ? {
                  ...prev,
                  warning_count: res.attempt.warning_count,
                  warning_events: res.attempt.warning_events,
                }
              : prev
          );
        }
      } catch (err) {
        console.warn('Could not persist warning:', err?.message || err);
      }
    }
  };

  return { activeAttempt, setActiveAttempt, startAttempt, handleExamWarning };
}
