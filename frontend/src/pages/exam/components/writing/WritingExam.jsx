import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock, RotateCcw, Save, Send } from 'lucide-react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer.js';
import { formatTime } from '../../../../utils/time.js';
import { MODULE_META } from '../../../../config.js';
import { attemptService } from '../../services/attemptService.js';
import { useFullscreenWarning } from '../../hooks/useFullscreenEnforcement.js';
import { FullscreenLock } from '../dialogs/FullscreenLock.jsx';
import { BrandMark } from '../../../../components/common/BrandMark.jsx';
import { AttemptConfirmDialog } from '../dialogs/AttemptConfirmDialog.jsx';
import ThemeToggle from '../../../../components/ThemeToggle.jsx';
import { WritingPart1 } from './WritingPart1.jsx';
import { StructuredWritingPart } from './StructuredWritingPart.jsx';
import { WritingPart2 } from './WritingPart2.jsx';

export function WritingExam({
  test,
  testBundle,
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
    if (!isPreview) attemptService.saveWritingResponses(test, responses);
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
      letters[taskId] = text;
      const firstKey = Object.keys(letters)[0];
      return {
        ...previous,
        letters,
        part2: letters[firstKey] || text,
      };
    });
  };

  const reset = () => {
    setResetOpen(false);
    attemptService.clearWritingResponses(test);
    setResponses({ part1: {}, part2: '', letters: {} });
    setTimeLeft(test.durationMinutes * 60);
  };

  return (
    <div className="exam-shell writing-shell german-writing-shell">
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
      <header className="exam-header branded-header">
        <div className="exam-header-navigation">
          <img src="/assets/bff-logo.png" alt="BFF Logo" style={{ height: 32 }} />
          <ThemeToggle />
          {!isExamMode && (
            <button className="link-button" onClick={handleBackClick}>
              <ArrowLeft size={18} /> Home
            </button>
          )}
        </div>
        <div className="exam-title">
          <h1>German Assessment - Level {testBundle?.level || test.level || 'A1'}</h1>
          <span>
            {MODULE_META.writing?.title || 'Writing'} • {profile?.studentName || 'Student'}
          </span>
        </div>
        <div
          className="timer"
          role="timer"
          aria-label={isPreview ? 'Preview mode' : 'Time remaining'}
          data-urgent={!isPreview && timeLeft <= 300}
        >
          <Clock size={18} /> {isPreview ? 'Preview' : formatTime(timeLeft)}
        </div>
      </header>

      <div className="paper-intro">
        {String(test.intro || '')
          .replace(/von Kapitel \d+/gi, 'des Tests')
          .replace(/Kapitel \d+/gi, 'diesem Test')}
      </div>
      <main className="german-writing-grid">
        <div className="save-status">
          <Save size={17} />{' '}
          {isPreview ? 'Preview · answers are not saved' : 'Draft auto-saved in this browser'}
        </div>
        {(test.tasks || []).map((task, index) => {
          if (task.type === 'form' || task.rows) {
            return (
              <WritingPart1
                key={task.id || index}
                task={task}
                answers={responses.part1 || {}}
                setAnswer={updatePart1}
              />
            );
          }
          if (task.type === 'structuredWriting' || task.items) {
            return (
              <StructuredWritingPart
                key={task.id || index}
                task={task}
                answers={responses.part1 || {}}
                setAnswer={updatePart1}
              />
            );
          }
          if (task.type === 'letter' || task.type === 'email' || task.points || task.sourceEmail) {
            const taskId = task.id || `task_${index}`;
            const taskValue =
              responses.letters && typeof responses.letters[taskId] === 'string'
                ? responses.letters[taskId]
                : index === 0
                  ? typeof responses.part2 === 'string'
                    ? responses.part2
                    : typeof responses.part1 === 'string'
                      ? responses.part1
                      : ''
                  : '';
            return (
              <WritingPart2
                key={taskId}
                task={task}
                value={taskValue}
                setValue={(val) => updateLetter(taskId, val)}
              />
            );
          }
          return null;
        })}
      </main>

      <footer className="exam-footer writing-footer">
        <BrandMark compact />
        <div className="footer-actions">
          {!isPreview && (
            <>
              <button type="button" className="secondary-button" onClick={() => setResetOpen(true)}>
                <RotateCcw size={17} />
                <span>Reset</span>
              </button>
              <button type="button" className="primary-button" onClick={submitExam}>
                <Send size={17} />
                <span>Submit writing</span>
              </button>
            </>
          )}
        </div>
      </footer>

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
