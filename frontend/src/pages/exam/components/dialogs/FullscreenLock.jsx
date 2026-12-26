import React from 'react';
import { enterFullscreen } from '../../../../utils/fullscreen.js';

export function FullscreenLock({
  isLeaveWarning = false,
  warningReason = 'fullscreen_exit',
  warningCount = 0,
  onDismiss,
}) {
  const title = isLeaveWarning ? 'Leaving Exam Is Not Allowed' : 'Full-Screen Required';
  const message =
    warningReason === 'tab_switch'
      ? 'Switching tabs or leaving the exam window is not allowed during an active exam. A warning has been recorded.'
      : warningReason === 'leave_attempt'
        ? 'You are not allowed to leave an active exam before submitting. A warning has been recorded.'
        : 'You have exited full-screen mode. Leaving or exiting full-screen is not allowed during an active exam.';

  const handleAction = () => {
    enterFullscreen();
    onDismiss?.();
  };

  return (
    <div className="fullscreen-lock-overlay" style={{ zIndex: 9999 }}>
      <div className="fullscreen-lock-card">
        <h2 style={{ color: '#991b1b' }}>{title}</h2>
        <p>{message}</p>
        {warningCount > 0 && (
          <p style={{ fontWeight: 700, color: '#991b1b', marginTop: 8 }}>
            Warnings recorded: {warningCount}
          </p>
        )}
        <button type="button" className="primary-button" onClick={handleAction}>
          Return to Exam (Full-Screen)
        </button>
      </div>
    </div>
  );
}
