import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock, RotateCcw, Save, Send } from 'lucide-react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer';
import { formatTime } from '../../utils/time';
import { MODULE_META } from '../../app/config';
import { attemptService } from '../../services/attemptService';
import { useFullscreenWarning } from '../../features/exam/hooks/useFullscreenEnforcement';
import { FullscreenLock } from '../../features/exam/components/FullscreenLock';
import { BrandMark } from '../../components/common/BrandMark';
import Modal from '../../components/common/Modal';
import { WritingPart1 } from '../../features/exam/writing/WritingPart1';
import { StructuredWritingPart } from '../../features/exam/writing/StructuredWritingPart';
import { WritingPart2 } from '../../features/exam/writing/WritingPart2';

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
  const [responses, setResponses] = useState(() => attemptService.getWritingResponses(test));
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const submitExam = () => {
    setConfirmSubmitOpen(true);
  };

  const handleConfirmSubmit = () => {
    setConfirmSubmitOpen(false);
    onComplete('submitted', responses);
  };

  const handleTimeExpired = () => {
    alert('Time is over. This module has been submitted and locked.');
    onComplete('timeExpired', responses);
  };

  const [timeLeft, setTimeLeft] = useCountdownTimer(test.durationMinutes, false, handleTimeExpired);

  useEffect(() => {
    attemptService.saveWritingResponses(test, responses);
  }, [test, responses]);

  const {
    isExited: fullscreenExited,
    leaveWarningOpen,
    warningReason,
    triggerLeaveAttempt,
    dismissLeaveWarning,
  } = useFullscreenWarning({ isExamMode, disabled: isPreview, onWarning });

  const handleBackClick = () => {
    if (isExamMode) {
      triggerLeaveAttempt();
      return;
    }
    onBack();
  };

  const updatePart1 = (q, value) => setResponses((previous) => ({ ...previous, part1: { ...(previous.part1 || {}), [q]: value } }));
  const updateLetter = (taskId, text) => {
    setResponses((previous) => {
      const letters = typeof previous.letters === 'object' && previous.letters ? { ...previous.letters } : {};
      letters[taskId] = text;
      const firstKey = Object.keys(letters)[0];
      return {
        ...previous,
        letters,
        part2: letters[firstKey] || text
      };
    });
  };

  const reset = () => {
    if (!window.confirm('Clear all writing answers and restart this module?')) return;
    attemptService.clearWritingResponses(test);
    setResponses({ part1: {}, part2: '', letters: {} });
    setTimeLeft(test.durationMinutes * 60);
  };

  return (
    <div className="exam-shell writing-shell german-writing-shell">
      {(fullscreenExited || leaveWarningOpen) && (
        <FullscreenLock
          isLeaveWarning={leaveWarningOpen}
          warningReason={warningReason}
          warningCount={warningCount}
          onDismiss={dismissLeaveWarning}
        />
      )}
      <header className="exam-header branded-header">
        <button className="link-button" onClick={handleBackClick}><ArrowLeft size={18} /> Home</button>
        <div className="exam-title">
          <h1>German Assessment - Level {testBundle?.level || test.level || 'A1'}</h1>
          <span>{MODULE_META.writing?.title || 'Writing'} • {profile?.studentName || 'Student'}</span>
        </div>
        <div className="timer"><Clock size={18} /> {formatTime(timeLeft)}</div>
      </header>

      <div className="paper-intro">{String(test.intro || '').replace(/von Kapitel \d+/gi, 'des Tests').replace(/Kapitel \d+/gi, 'diesem Test')}</div>
      <main className="german-writing-grid">
        <div className="save-status"><Save size={17} /> Draft auto-saved in this browser</div>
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
              (responses.letters && typeof responses.letters[taskId] === 'string')
                ? responses.letters[taskId]
                : (index === 0 ? (typeof responses.part2 === 'string' ? responses.part2 : (typeof responses.part1 === 'string' ? responses.part1 : '')) : '');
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
          <button type="button" className="secondary-button" onClick={reset}>
            <RotateCcw size={17} />
            <span>Reset</span>
          </button>
          <button type="button" className="primary-button" onClick={submitExam}>
            <Send size={17} />
            <span>Submit writing</span>
          </button>
        </div>
      </footer>

      {confirmSubmitOpen && (
        <Modal
          open
          title="Submit writing module?"
          onClose={() => setConfirmSubmitOpen(false)}
        >
          <p style={{ margin: '0 0 20px 0', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Are you sure you want to submit this module? You will not be able to change your answers afterwards.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="portal-btn-outline"
              onClick={() => setConfirmSubmitOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="portal-btn-primary"
              onClick={handleConfirmSubmit}
            >
              Submit
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
