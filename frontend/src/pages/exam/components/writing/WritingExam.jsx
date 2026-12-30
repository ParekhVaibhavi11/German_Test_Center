import React, { useState, useEffect } from 'react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer.js';
import { ExamHeader, ExamFooter } from '../toolbar/ExamChrome.jsx';
import { attemptService } from '../../services/attemptService.js';
import { useFullscreenWarning } from '../../hooks/useFullscreenEnforcement.js';
import { FullscreenLock } from '../dialogs/FullscreenLock.jsx';
import { AttemptConfirmDialog } from '../dialogs/AttemptConfirmDialog.jsx';
import { WritingWorkspace, WritingNavigation } from './WritingWorkspace.jsx';

export function WritingExam({
  test,
  testBundle,
  attempt,
  sequence,
  profile,
  isExamMode = false,
  isPreview = false,
  warningCount = 0,
  onWarning,
  onBack,
  onComplete,
}) {
  const [responses, setResponses] = useState(() =>
    isPreview ? { part1: {}, part2: '', letters: {} } : attemptService.getWritingResponses(test)
  );
  const [saved, setSaved] = useState(null);
  const [active, setActive] = useState(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [leavePracticeOpen, setLeavePracticeOpen] = useState(false);

  const submitExam = () => {
    if (isPreview) return;
    setConfirmSubmitOpen(true);
  };

  const handleConfirmSubmit = () => {
    if (isPreview) return;
    setConfirmSubmitOpen(false);
    onComplete('submitted', responses);
  };

  const handleTimeExpired = () => {
    if (isPreview) return;
    window.dispatchEvent(
      new CustomEvent('german-exam-notice', {
        detail: 'Time is over. This module is being submitted.',
      })
    );
    onComplete('timeExpired', responses);
  };

  const [timeLeft, setTimeLeft] = useCountdownTimer(
    test.durationMinutes,
    isPreview,
    handleTimeExpired
  );

  useEffect(() => {
    if (!isPreview) setSaved(attemptService.saveWritingResponses(test, responses));
  }, [test, responses, isPreview]);

  const {
    isExited: fullscreenExited,
    leaveWarningOpen,
    warningReason,
    triggerLeaveAttempt,
    dismissLeaveWarning,
  } = useFullscreenWarning({
    isExamMode,
    disabled: isPreview,
    exitOnUnmount: isPreview,
    onWarning,
  });

  const handleBackClick = () => {
    if (isPreview) {
      onBack();
      return;
    }
    if (isExamMode) {
      triggerLeaveAttempt();
      return;
    }
    setLeavePracticeOpen(true);
  };

  const updatePart1 = (q, value) =>
    setResponses((previous) => ({ ...previous, part1: { ...(previous.part1 || {}), [q]: value } }));
  const updateLetter = (taskId, text) => {
    setResponses((previous) => {
      const letters =
        typeof previous.letters === 'object' && previous.letters ? { ...previous.letters } : {};
      const first = test.tasks[0];
      if (!Object.keys(letters).length && !first.rows && !first.items && previous.part2) {
        letters[first.id || 'task_0'] = previous.part2;
      }
      letters[taskId] = text;
      const firstKey = test.tasks.find((task) => !task.rows && !task.items)?.id || taskId;
      return {
        ...previous,
        letters,
        part2: letters[firstKey] ?? '',
      };
    });
  };

  const reset = () => {
    setResetOpen(false);
    setActive(0);
    attemptService.clearWritingResponses(test);
    setResponses({ part1: {}, part2: '', letters: {} });
    setTimeLeft(test.durationMinutes * 60);
  };

  return (
    <div className="exam-shell cbt-exam writing-shell german-writing-shell">
      {(fullscreenExited || (leaveWarningOpen && warningReason !== 'leave_attempt')) && (
        <FullscreenLock
          isExamMode={isExamMode}
          isLeaveWarning={leaveWarningOpen}
          warningReason={warningReason}
          warningCount={warningCount}
          onDismiss={dismissLeaveWarning}
          onAutoSubmit={() => onComplete('autoSubmitted', responses)}
        />
      )}
      <ExamHeader
        test={test}
        bundle={testBundle}
        moduleId={'writing'}
        profile={profile}
        attempt={attempt}
        sequence={sequence}
        isExamMode={isExamMode}
        isPreview={isPreview}
        saved={saved}
        onBack={handleBackClick}
        timeLeft={timeLeft}
      />
      <WritingWorkspace
        test={test}
        active={active}
        setActive={setActive}
        responses={responses}
        updatePart1={updatePart1}
        updateLetter={updateLetter}
      />

      <ExamFooter
        writing
        isPreview={isPreview}
        onReset={() => setResetOpen(true)}
        onSubmit={submitExam}
      >
        <WritingNavigation test={test} active={active} setActive={setActive} />
      </ExamFooter>

      <AttemptConfirmDialog
        open={!isPreview && resetOpen}
        title="Restart module?"
        message="All writing answers in this module will be cleared."
        confirmLabel="Restart"
        onCancel={() => setResetOpen(false)}
        onConfirm={reset}
      />
      <AttemptConfirmDialog
        open={!isPreview && confirmSubmitOpen}
        title="Submit writing?"
        message="Are you sure you want to submit this module? You will not be able to change your answers afterwards."
        confirmLabel="Submit"
        onCancel={() => setConfirmSubmitOpen(false)}
        onConfirm={handleConfirmSubmit}
      />
      <AttemptConfirmDialog
        open={!isExamMode && !isPreview && leavePracticeOpen}
        title="Leave practice?"
        message="Discard this practice and return to the list? Any answers from this attempt will be lost."
        confirmLabel="Discard and go back"
        confirmTone="danger"
        onCancel={() => setLeavePracticeOpen(false)}
        onConfirm={() => {
          setLeavePracticeOpen(false);
          onBack();
        }}
      />
      <AttemptConfirmDialog
        open={isExamMode && !isPreview && leaveWarningOpen && warningReason === 'leave_attempt'}
        title="Submit & leave exam?"
        message="Leaving an active exam requires submitting your current answers. Once submitted, you cannot resume this attempt."
        cancelLabel="Stay in exam"
        confirmLabel="Submit & leave"
        confirmTone="danger"
        onCancel={dismissLeaveWarning}
        onConfirm={() => {
          dismissLeaveWarning();
          onComplete('submitted', responses);
        }}
      />
    </div>
  );
}
