import React, { useEffect, useRef, useState } from 'react';
import { AlertOctagon, Clock } from 'lucide-react';
import { enterFullscreen } from '../../utils/fullscreen.js';

const MAX_WARNINGS = 3;
const AUTO_SUBMIT_SECONDS = 10;

export function FullscreenLock({
  isExamMode = false,
  isLeaveWarning = false,
  warningReason = 'fullscreen_exit',
  warningCount = 0,
  onDismiss,
  onAutoSubmit,
}) {
  const [secondsLeft, setSecondsLeft] = useState(AUTO_SUBMIT_SECONDS);
  const submittedRef = useRef(false);
  const onAutoSubmitRef = useRef(onAutoSubmit);

  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit;
  }, [onAutoSubmit]);

  useEffect(() => {
    setSecondsLeft(AUTO_SUBMIT_SECONDS);
    submittedRef.current = false;
  }, [warningCount, warningReason, isLeaveWarning]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (!submittedRef.current) {
        submittedRef.current = true;
        onAutoSubmitRef.current?.();
      }
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleResume = () => {
    enterFullscreen();
    onDismiss?.();
  };

  const displayWarningCount = Math.min(MAX_WARNINGS, Math.max(1, Number(warningCount || 1)));

  return (
    <div
      className="fullscreen-lock-overlay"
      style={{ zIndex: 9999 }}
      role="dialog"
      aria-modal="true"
      aria-label="Warning: Cheating Attempt Detected"
    >
      <div className="fullscreen-lock-card">
        <div className="fullscreen-lock-icon" aria-hidden="true">
          <AlertOctagon size={44} strokeWidth={1.9} />
        </div>

        <h2>Warning: Cheating Attempt Detected</h2>

        <div className="fullscreen-lock-timer" role="status">
          <Clock size={16} />
          <span>
            Auto-submitting in <strong>{secondsLeft}s</strong>
          </span>
        </div>

        <p className="fullscreen-lock-desc">
          You have exited full-screen mode, switched tabs, or minimized the window. This is a strict
          violation of the {isExamMode ? 'exam' : 'test'} rules.
        </p>

        <div className="fullscreen-lock-badge">
          Warning {displayWarningCount} of {MAX_WARNINGS}
        </div>
        <p className="fullscreen-lock-note">
          If you repeat this action, your {isExamMode ? 'exam' : 'test'} will be{' '}
          <strong>automatically submitted and terminated.</strong>
        </p>

        <button type="button" className="fullscreen-lock-btn" onClick={handleResume}>
          {isExamMode ? 'I Understand, Resume Exam' : 'I Understand, Resume Practice'}
        </button>
      </div>
    </div>
  );
}
