import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Headphones,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark.jsx';
import { blockSlots } from '../../utils/paperSlots.js';
import { useFullscreenWarning } from './hooks/useFullscreenEnforcement.js';
import { FullscreenLock } from './components/dialogs/FullscreenLock.jsx';
import { AttemptConfirmDialog } from './components/dialogs/AttemptConfirmDialog.jsx';
import './components/exam-presentation.css';

const MODULE_LABELS = {
  listening: 'Listening',
  reading: 'Reading',
  grammar: 'Grammar',
  writing: 'Writing',
};

const MODULE_GERMAN_LABELS = {
  listening: 'Hören',
  reading: 'Lesen',
  grammar: 'Grammatik',
  writing: 'Schreiben',
};

function countSectionQuestions(section) {
  if (!section) return 0;
  if (Array.isArray(section.blocks)) {
    return section.blocks.reduce((sum, block) => sum + blockSlots(block).length, 0);
  }
  if (Array.isArray(section.questions)) return section.questions.length;
  if (Array.isArray(section.items)) return section.items.length;
  return 0;
}

function getModuleStats(modKey, modData) {
  if (!modData) return { itemCount: 0, maxMarks: null };

  let itemCount = 0;
  if (modKey === 'writing') {
    itemCount = Array.isArray(modData.tasks) ? modData.tasks.length : 0;
  } else if (Array.isArray(modData.sections) && modData.sections.length > 0) {
    itemCount = modData.sections.reduce((acc, s) => acc + countSectionQuestions(s), 0);
  } else if (Array.isArray(modData.questions)) {
    itemCount = modData.questions.length;
  } else if (modData.answerKey && typeof modData.answerKey === 'object') {
    itemCount = Object.keys(modData.answerKey).length;
  }

  let maxMarks = Number(modData.totalMarks ?? modData.maxMarks ?? modData.marks);
  if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
    if (modKey === 'writing' && Array.isArray(modData.tasks)) {
      const taskSum = modData.tasks.reduce(
        (sum, t) => sum + (Number(t?.marks ?? t?.maxMarks) || 0),
        0
      );
      maxMarks = taskSum > 0 ? taskSum : null;
    } else if (Array.isArray(modData.sections)) {
      const secSum = modData.sections.reduce((sum, s) => {
        const sMarks = Number(s?.totalMarks ?? s?.maxMarks ?? s?.marks);
        if (Number.isFinite(sMarks) && sMarks > 0) return sum + sMarks;
        return sum;
      }, 0);
      maxMarks = secSum > 0 ? secSum : itemCount > 0 ? itemCount : null;
    } else {
      maxMarks = itemCount > 0 ? itemCount : null;
    }
  }

  return { itemCount, maxMarks };
}

export default function ModuleTransitionPage({
  moduleName,
  testBundle,
  durationMinutes = 25,
  mode = 'exam',
  sequence = [],
  backLabel = 'Back to Practice',
  sessionTitle = null,
  batchName = null,
  isAttemptActive = false,
  warningCount = 0,
  onWarning,
  onAutoSubmit,
  onSubmitAndLeave,
  onBack,
  onStart,
  isStarting = false,
  startError = null,
}) {
  const label = MODULE_LABELS[moduleName] || moduleName || 'Module';
  const germanLabel = MODULE_GERMAN_LABELS[moduleName];
  const modData = testBundle?.[moduleName] || null;
  const isListening = moduleName === 'listening';
  const isExamMode = mode === 'exam';
  const [leavePracticeOpen, setLeavePracticeOpen] = useState(false);

  const {
    isExited: fullscreenExited,
    leaveWarningOpen,
    warningReason,
    dismissLeaveWarning,
  } = useFullscreenWarning({
    isExamMode,
    disabled: !isAttemptActive,
    exitOnUnmount: false,
    onWarning,
  });

  const { itemCount, maxMarks } = useMemo(
    () => getModuleStats(moduleName, modData),
    [moduleName, modData]
  );

  const [isPlayingSample, setIsPlayingSample] = useState(false);
  const [audioStatusMsg, setAudioStatusMsg] = useState('');
  const audioCtxRef = useRef(null);
  const audioTimerRef = useRef(null);

  const stopSampleSound = () => {
    if (audioTimerRef.current) {
      clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // ignore close errors
      }
      audioCtxRef.current = null;
    }
    setIsPlayingSample(false);
  };

  useEffect(() => {
    return () => stopSampleSound();
  }, []);

  const handleToggleSampleSound = () => {
    if (isPlayingSample) {
      stopSampleSound();
      return;
    }

    setAudioStatusMsg('');
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      setAudioStatusMsg('Audio playback is not supported in this browser.');
      return;
    }

    try {
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 pleasant check chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.22);
        gain.gain.setValueAtTime(0.001, now + idx * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.22 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.22);
        osc.stop(now + idx * 0.22 + 0.36);
      });

      setIsPlayingSample(true);
      audioTimerRef.current = setTimeout(() => {
        stopSampleSound();
      }, 1100);
    } catch {
      stopSampleSound();
      setAudioStatusMsg('Could not play sample sound. Check your browser audio settings.');
    }
  };

  const handleStartClick = () => {
    stopSampleSound();
    onStart?.();
  };

  const displayTitle =
    sessionTitle || testBundle?.name || testBundle?.title || testBundle?.id || 'German CBT';
  const moduleList = sequence.length > 0 ? sequence : [moduleName];
  const level = testBundle?.level;
  const showBackButton = Boolean(onBack) && (!isExamMode || !isAttemptActive);

  const handleBackClick = () => {
    stopSampleSound();
    if (!isExamMode && isAttemptActive) {
      setLeavePracticeOpen(true);
      return;
    }
    onBack?.();
  };

  return (
    <div className="ready-shell">
      {isAttemptActive &&
        (fullscreenExited || (leaveWarningOpen && warningReason !== 'leave_attempt')) && (
          <FullscreenLock
            isExamMode={isExamMode}
            isLeaveWarning={leaveWarningOpen}
            warningReason={warningReason}
            warningCount={warningCount}
            onDismiss={dismissLeaveWarning}
            onAutoSubmit={() => {
              stopSampleSound();
              onAutoSubmit?.();
            }}
          />
        )}
      <header className="ready-topbar">
        <div className="ready-topbar-left">
          {showBackButton && (
            <button type="button" className="ready-back-btn" onClick={handleBackClick}>
              <ArrowLeft size={14} />
              {backLabel}
            </button>
          )}
          <nav className="ready-module-pills" aria-label="Test modules">
            {moduleList.map((mod) => {
              const isCurrent = mod === moduleName;
              return (
                <span
                  key={mod}
                  className={`ready-module-pill${isCurrent ? ' is-current' : ''}`}
                >
                  {mod}
                </span>
              );
            })}
          </nav>
        </div>

        <div className="ready-topbar-right">
          {level && <span className="ready-meta-chip">{level}</span>}
          {batchName && <span className="ready-meta-chip">{batchName}</span>}
          <span className="ready-saved-chip">
            <CheckCircle2 size={14} />
            {mode === 'exam' ? 'Exam mode' : 'Practice mode'}
          </span>
        </div>
      </header>

      <main className="ready-main">
        <section className="ready-card" aria-label="Exam ready to begin">
          <div className="ready-brand">
            <BrandMark compact />
          </div>

          <h1 className="ready-title">Exam Ready to Begin</h1>
          <p className="ready-subtitle">
            <strong>{displayTitle}</strong> · {label}
            {germanLabel ? ` (${germanLabel})` : ''}
            <br />
            All questions, diagrams, and media files are buffered in browser memory.
          </p>

          <div className="ready-progress-bar" aria-hidden="true" />

          <div className="ready-checklist">
            <div className="ready-check-row">
              <span className="ready-check-label">
                <CheckCircle2 size={16} className="ready-check-icon" />
                {moduleName === 'writing' ? 'Writing Tasks' : 'Questions & Passages'}
              </span>
              <span className="ready-check-value is-ready">
                {itemCount > 0 ? `${itemCount} ${moduleName === 'writing' ? 'tasks' : 'items'} · Ready` : 'Ready'}
              </span>
            </div>

            <div className="ready-check-row">
              <span className="ready-check-label">
                <Clock size={16} className="ready-check-icon is-neutral" />
                Module Duration
              </span>
              <span className="ready-check-value">{durationMinutes} minutes</span>
            </div>

            <div className="ready-check-row">
              <span className="ready-check-label">
                <Award size={16} className="ready-check-icon is-neutral" />
                Maximum Marks
              </span>
              <span className="ready-check-value">
                {maxMarks != null
                  ? `${maxMarks} marks`
                  : moduleName === 'writing'
                    ? 'Manual review'
                    : '—'}
              </span>
            </div>

            {isListening && (
              <div className="ready-check-row">
                <span className="ready-check-label">
                  <Headphones size={16} className="ready-check-icon" />
                  Listening Audio Buffer
                </span>
                <span className="ready-check-value is-ready">Ready</span>
              </div>
            )}
          </div>

          {isListening && (
            <div className="ready-sound-box">
              <div className="ready-sound-title">
                <Volume2 size={16} />
                Headphone Sound Check
              </div>
              <p className="ready-sound-desc">
                Put on your headphones now. Click the button below to play a sample tone and
                adjust your computer volume.
              </p>
              <div className="ready-sound-actions">
                <button
                  type="button"
                  className="ready-sound-btn"
                  onClick={handleToggleSampleSound}
                >
                  {isPlayingSample ? <Square size={13} /> : <Play size={13} />}
                  {isPlayingSample ? 'Stop Sample Sound' : 'Play Sample Sound'}
                </button>
                {audioStatusMsg && (
                  <span className="ready-sound-msg" role="status">
                    {audioStatusMsg}
                  </span>
                )}
              </div>
            </div>
          )}

          {startError && (
            <div className="ready-error-box" role="alert">
              <span>{startError.message}</span>
            </div>
          )}

          <button
            type="button"
            className="ready-start-btn"
            disabled={isStarting}
            onClick={handleStartClick}
          >
            <span>
              {isStarting
                ? `Starting ${label}…`
                : startError?.retryable
                  ? `Retry ${label}`
                  : `Start ${label}`}
            </span>
            <ArrowRight size={16} />
          </button>

          <p className="ready-footer-note">
            {mode === 'exam'
              ? 'Your exam timer will start when you begin.'
              : 'Your practice timer will start when you begin.'}
          </p>
        </section>
      </main>

      <AttemptConfirmDialog
        open={!isExamMode && isAttemptActive && leavePracticeOpen}
        title="Leave practice?"
        message="Discard this practice and return to the list? Any answers from this attempt will be lost."
        confirmLabel="Discard and go back"
        confirmTone="danger"
        onCancel={() => setLeavePracticeOpen(false)}
        onConfirm={() => {
          setLeavePracticeOpen(false);
          onBack?.();
        }}
      />
      <AttemptConfirmDialog
        open={isExamMode && isAttemptActive && leaveWarningOpen && warningReason === 'leave_attempt'}
        title="Submit & leave exam?"
        message="Leaving an active exam requires submitting your current answers. Once submitted, you cannot resume this attempt."
        cancelLabel="Stay in exam"
        confirmLabel="Submit & leave"
        confirmTone="danger"
        onCancel={dismissLeaveWarning}
        onConfirm={() => {
          dismissLeaveWarning();
          onSubmitAndLeave?.();
        }}
      />
    </div>
  );
}
