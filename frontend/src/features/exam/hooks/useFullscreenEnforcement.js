import { useCallback, useEffect, useRef, useState } from 'react';
import { enterFullscreen, exitFullscreen, isDocumentFullscreen } from '../../../utils/fullscreen';

export function useFullscreenWarning({ isExamMode = false, disabled = false, onWarning } = {}) {
  const [isExited, setIsExited] = useState(false);
  const [leaveWarningOpen, setLeaveWarningOpen] = useState(false);
  const [warningReason, setWarningReason] = useState('fullscreen_exit');
  const lastWarnAtRef = useRef(0);
  const onWarningRef = useRef(onWarning);

  useEffect(() => {
    onWarningRef.current = onWarning;
  }, [onWarning]);

  const emitWarning = useCallback((reason) => {
    if (!isExamMode || disabled) return;
    const now = Date.now();
    if (now - lastWarnAtRef.current < 1500) return;
    lastWarnAtRef.current = now;
    setWarningReason(reason);
    onWarningRef.current?.(reason);
  }, [isExamMode, disabled]);

  useEffect(() => {
    if (disabled) return undefined;

    const handleFullscreenChange = () => {
      if (isDocumentFullscreen()) {
        setIsExited(false);
      } else {
        setIsExited(true);
        emitWarning('fullscreen_exit');
        enterFullscreen();
      }
    };

    const handleVisibilityChange = () => {
      if (isExamMode && document.hidden) {
        setLeaveWarningOpen(true);
        emitWarning('tab_switch');
      }
    };

    const handleBeforeUnload = (e) => {
      if (!isExamMode) return;
      e.preventDefault();
      e.returnValue = '';
    };

    enterFullscreen();
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      exitFullscreen();
    };
  }, [isExamMode, disabled, emitWarning]);

  const triggerLeaveAttempt = useCallback(() => {
    setLeaveWarningOpen(true);
    emitWarning('leave_attempt');
  }, [emitWarning]);

  const dismissLeaveWarning = useCallback(() => {
    setLeaveWarningOpen(false);
    enterFullscreen();
  }, []);

  return {
    isExited,
    leaveWarningOpen,
    warningReason,
    triggerLeaveAttempt,
    dismissLeaveWarning,
  };
}
