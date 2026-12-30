import React, { useState, useEffect } from 'react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer.js';
import { ExamHeader, ExamFooter, PaperIntro, useActiveTab } from '../toolbar/ExamChrome.jsx';
import { attemptService } from '../../services/attemptService.js';
import { useFullscreenWarning } from '../../hooks/useFullscreenEnforcement.js';
import { FullscreenLock } from '../dialogs/FullscreenLock.jsx';
import { AttemptConfirmDialog } from '../dialogs/AttemptConfirmDialog.jsx';
import { WritingPart1 } from './WritingPart1.jsx';
import { StructuredWritingPart } from './StructuredWritingPart.jsx';
import { WritingPart2 } from './WritingPart2.jsx';
import { ReadingDivider } from '../runner/ReadingControls.jsx';
import './writing-layout.css';

function letterValue(responses, taskId, index) {
  if (typeof responses.letters?.[taskId] === 'string') return responses.letters[taskId];
  if (index !== 0 || Object.keys(responses.letters || {}).length) return '';
  return typeof responses.part2 === 'string'
    ? responses.part2
    : typeof responses.part1 === 'string'
      ? responses.part1
      : '';
}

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
  const activeTab = useActiveTab(active);
  const [width, setWidth] = useState(48);
  const divider = (
    <ReadingDivider
      width={width}
      onChange={setWidth}
      controls="writing-prompt"
      label="Prompt width"
    />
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
      {test.tasks.length > 1 && (
        <nav className="writing-tabs cbt-parts" aria-label="Writing tasks">
          {test.tasks.map((task, index) => {
            const fields = (task.rows || task.items)?.filter((item) => item.q != null);
            const answered = fields
              ? fields.filter((item) => String(responses.part1?.[item.q] ?? '').trim()).length
              : Number(!!letterValue(responses, task.id || `task_${index}`, index).trim());
            return (
              <button
                type="button"
                key={task.id || index}
                title={task.title}
                aria-current={index === active ? 'step' : undefined}
                ref={active === index ? activeTab : null}
                onClick={() => setActive(index)}
              >
                <strong>
                  Task {index + 1}{' '}
                  <small>
                    {answered}/{fields?.length ?? 1}
                  </small>
                </strong>
              </button>
            );
          })}
        </nav>
      )}
      <main key={active} className="german-writing-grid" style={{ '--prompt-width': `${width}%` }}>
        <PaperIntro test={test} />
        {(test.tasks || []).map((task, index) => {
          if (index !== active) return null;
          if (task.type === 'form' || task.rows) {
            return (
              <WritingPart1
                divider={divider}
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
                divider={divider}
                key={task.id || index}
                task={task}
                answers={responses.part1 || {}}
                setAnswer={updatePart1}
              />
            );
          }
          if (
            task.type === 'letter' ||
            task.type === 'email' ||
            task.type === 'writingText' ||
            task.points ||
            task.sourceEmail
          ) {
            const taskId = task.id || `task_${index}`;
            const taskValue = letterValue(responses, taskId, index);
            return (
              <WritingPart2
                divider={divider}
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

      <ExamFooter
        writing
        isPreview={isPreview}
        onReset={() => setResetOpen(true)}
        onSubmit={submitExam}
      >
        <span className="cbt-task-count">
          Task {active + 1} of {test.tasks.length}
          <button
            className="writing-jump"
            type="button"
            onClick={() =>
              document.getElementById('writing-prompt')?.scrollIntoView({ block: 'start' })
            }
          >
            Prompt
          </button>
          <button
            className="writing-jump"
            type="button"
            onClick={() =>
              document.getElementById('writing-response')?.scrollIntoView({ block: 'start' })
            }
          >
            Answer
          </button>
          {active > 0 && (
            <button type="button" onClick={() => setActive(active - 1)}>
              Previous task
            </button>
          )}
          {active + 1 < test.tasks.length && (
            <button type="button" onClick={() => setActive(active + 1)}>
              Next task
            </button>
          )}
        </span>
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
