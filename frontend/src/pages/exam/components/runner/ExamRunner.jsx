import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Clock, RotateCcw, Send } from 'lucide-react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer.js';
import { formatTime } from '../../../../utils/time.js';
import { blockSlots } from '../../../../utils/paperSlots.js';
import { MODULE_META } from '../../../../config.js';
import { attemptService } from '../../services/attemptService.js';
import { useFullscreenWarning } from '../../hooks/useFullscreenEnforcement.js';
import { FullscreenLock } from '../dialogs/FullscreenLock.jsx';
import { BrandMark } from '../../../../components/common/BrandMark.jsx';
import { QuestionPalette } from '../dialogs/QuestionPalette.jsx';
import { AttemptConfirmDialog } from '../dialogs/AttemptConfirmDialog.jsx';
import ThemeToggle from '../../../../components/ThemeToggle.jsx';
import { SectionMeta, hasInputBlanks } from '../toolbar/SectionMeta.jsx';
import { PassagePanel } from './PassagePanel.jsx';
import { GuidanceBanner } from '../banners/GuidanceBanner.jsx';
import { QuestionBlock } from '../questions/QuestionBlock.jsx';
import { ExamFlagContext } from '../questions/shared/FlagButton.jsx';
import { ListeningStartOverlay } from '../audio/ListeningStartOverlay.jsx';
import { ReadingTimeBanner } from '../banners/ReadingTimeBanner.jsx';
import { RestrictedAudioPlayer } from '../audio/RestrictedAudioPlayer.jsx';
import { collectAudioSources, readingSecondsFor } from '../../utils/audioHelpers.js';

export function ObjectiveExam({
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
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState(() =>
    isPreview ? {} : attemptService.getModuleAnswers(test)
  );
  const flagsStorageKey = `german-cbt-flags-${test.id || test.type}`;
  const [flags, setFlags] = useState(() => {
    if (isPreview) return {};
    try {
      const saved = localStorage.getItem(flagsStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const toggleFlag = useCallback(
    (q) => {
      const key = String(q);
      setFlags((prev) => {
        const next = { ...prev };
        if (next[key]) delete next[key];
        else next[key] = true;
        if (!isPreview) {
          try {
            localStorage.setItem(flagsStorageKey, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
        }
        return next;
      });
    },
    [flagsStorageKey, isPreview]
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
    onComplete('submitted', answers);
  };

  const [startedListeningKeys, setStartedListeningKeys] = useState(() => new Set());
  const [playedAudioSrcs, setPlayedAudioSrcs] = useState(() => new Set());
  const [readingRemaining, setReadingRemaining] = useState({});
  const [readingDone, setReadingDone] = useState(() => new Set());

  const perTaskAudio = test.type === 'listening' && test.audioMode === 'perTask';
  const timerDurationMinutes = test.durationMinutes;
  const section = test.sections[active];
  const isLastSection = active === test.sections.length - 1;

  const activeSectionAudioSrcs = useMemo(
    () => (perTaskAudio ? collectAudioSources(section) : []),
    [perTaskAudio, section]
  );

  const activeHasUnplayedAudio = activeSectionAudioSrcs.some((src) => !playedAudioSrcs.has(src));
  const currentListeningKey = perTaskAudio ? String(active) : 'single';
  const partStarted = startedListeningKeys.has(currentListeningKey);
  const listeningNotStarted =
    test.type === 'listening' &&
    !partStarted &&
    (perTaskAudio ? activeSectionAudioSrcs.length > 0 && activeHasUnplayedAudio : Boolean(test.audio));

  const handleTimeExpired = () => {
    if (isPreview) return;
    window.dispatchEvent(
      new CustomEvent('german-exam-notice', {
        detail: 'Time is over. This module is being submitted.',
      })
    );
    onComplete('timeExpired', answers);
  };

  const [timeLeft, setTimeLeft] = useCountdownTimer(
    timerDurationMinutes,
    isPreview || listeningNotStarted,
    handleTimeExpired
  );
  const hasDocuments = Array.isArray(section?.documents) && section.documents.length > 0;
  const singleColumn = test.type === 'listening' || (test.type === 'grammar' && !hasDocuments);
  const questionNumbers = useMemo(
    () =>
      (test.questionIds ?? Object.keys(test.answerKey || {}))
        .map(Number)
        .sort((a, b) => a - b),
    [test.questionIds, test.answerKey]
  );
  const sectionQuestionNumbers = useMemo(() => {
    const ids = [];
    const seen = new Set();
    for (const block of section?.blocks || []) {
      for (const slot of blockSlots(block)) {
        const n = Number(slot.q);
        if (Number.isFinite(n) && !seen.has(n)) {
          seen.add(n);
          ids.push(n);
        }
      }
    }
    ids.sort((a, b) => a - b);
    return ids.length > 0 ? ids : questionNumbers;
  }, [section, questionNumbers]);

  const markAudioEnded = (src) => {
    if (!src) return;
    setPlayedAudioSrcs((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));
  };

  let readingKey = null;
  if (partStarted && perTaskAudio && activeHasUnplayedAudio) readingKey = String(active);
  else if (partStarted && test.type === 'listening' && !perTaskAudio && test.audio)
    readingKey = 'single';
  const readingActive = readingKey != null && !readingDone.has(readingKey);
  const readingInitial =
    readingKey == null ? 0 : readingSecondsFor(perTaskAudio ? section : null, test);
  const readingLeft = readingKey == null ? 0 : (readingRemaining[readingKey] ?? readingInitial);

  const finishReading = (key) => {
    setReadingDone((previous) => (previous.has(key) ? previous : new Set(previous).add(key)));
  };

  useEffect(() => {
    if (!readingActive) return undefined;
    if (readingLeft <= 0) {
      finishReading(readingKey);
      return undefined;
    }
    const timer = setTimeout(() => {
      setReadingRemaining((previous) => ({ ...previous, [readingKey]: readingLeft - 1 }));
    }, 1000);
    return () => clearTimeout(timer);
  }, [readingActive, readingKey, readingLeft]);

  const currentAudioSrc = useMemo(() => {
    if (!perTaskAudio || !partStarted || !readingDone.has(String(active))) return null;
    return activeSectionAudioSrcs.find((src) => !playedAudioSrcs.has(src)) ?? null;
  }, [
    perTaskAudio,
    partStarted,
    readingDone,
    active,
    activeSectionAudioSrcs,
    playedAudioSrcs,
  ]);

  useEffect(() => {
    if (!isPreview) attemptService.saveModuleAnswers(test, answers);
  }, [test, answers, isPreview]);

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

  const setAnswer = (q, value) => setAnswers((previous) => ({ ...previous, [q]: value }));
  const reset = () => {
    setResetOpen(false);
    attemptService.clearModuleAnswers(test);
    setAnswers({});
    setTimeLeft(timerDurationMinutes * 60);
    setActive(0);
  };

  return (
    <ExamFlagContext.Provider value={{ flags, toggleFlag }}>
      <div className="exam-shell">
      {(fullscreenExited || (leaveWarningOpen && warningReason !== 'leave_attempt')) && (
        <FullscreenLock
          isExamMode={isExamMode}
          isLeaveWarning={leaveWarningOpen}
          warningReason={warningReason}
          warningCount={warningCount}
          onDismiss={dismissLeaveWarning}
          onAutoSubmit={() => onComplete('autoSubmitted', answers)}
        />
      )}
      {listeningNotStarted && (
        <ListeningStartOverlay
          onStart={() =>
            setStartedListeningKeys((prev) =>
              prev.has(currentListeningKey) ? prev : new Set(prev).add(currentListeningKey)
            )
          }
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
            {MODULE_META[test.type]?.title || 'Practice Module'} •{' '}
            {profile?.studentName || 'Student'}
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

      <nav className="section-tabs">
        <BrandMark compact />
        {test.sections.map((item, index) => (
          <button
            key={item.title}
            className={index === active ? 'active' : ''}
            onClick={() => setActive(index)}
          >
            Part {index + 1}
            <span>
              {item.title} • {item.source}
            </span>
          </button>
        ))}
      </nav>

      {test.type === 'listening' && !perTaskAudio && readingActive && (
        <ReadingTimeBanner secondsLeft={readingLeft} onSkip={() => finishReading(readingKey)} />
      )}
      {test.type === 'listening' && !perTaskAudio && (
        <RestrictedAudioPlayer
          src={test.audio}
          started={partStarted && readingDone.has('single')}
        />
      )}

      <div className="paper-intro">
        {String(test.intro || '')
          .replace(/von Kapitel \d+/gi, 'des Tests')
          .replace(/Kapitel \d+/gi, 'diesem Test')}
      </div>

      <main
        className={`exam-content ${singleColumn ? 'single-column-layout' : ''} ${test.type === 'listening' ? 'listening-layout' : ''} ${perTaskAudio ? 'per-task-audio' : ''}`}
      >
        {singleColumn ? (
          <section className="question-panel">
            <div className="section-intro">
              <SectionMeta section={section} />
            </div>
            {perTaskAudio && readingActive && (
              <ReadingTimeBanner
                secondsLeft={readingLeft}
                onSkip={() => finishReading(readingKey)}
              />
            )}
            {perTaskAudio && section.audio && (
              <RestrictedAudioPlayer
                key={section.audio}
                src={section.audio}
                started={section.audio === currentAudioSrc}
                finished={playedAudioSrcs.has(section.audio)}
                onEnded={() => markAudioEnded(section.audio)}
              />
            )}
            {section.blocks.map((block, index) => (
              <QuestionBlock
                key={`${section.title}-${index}`}
                block={block}
                answers={answers}
                setAnswer={setAnswer}
                currentAudioSrc={currentAudioSrc}
                playedAudioSrcs={playedAudioSrcs}
                onAudioEnded={markAudioEnded}
                AudioPlayerComponent={RestrictedAudioPlayer}
                GuidanceBannerComponent={GuidanceBanner}
              />
            ))}
          </section>
        ) : (
          <>
            <PassagePanel section={section} />
            <section className="question-panel">
              {hasInputBlanks(section) &&
                !section.blocks?.some((b) => b.type === 'instructionBlock' && b.guidance) && (
                  <GuidanceBanner section={section} />
                )}
              {section.blocks.map((block, index) => (
                <QuestionBlock
                  key={`${section.title}-${index}`}
                  block={block}
                  answers={answers}
                  setAnswer={setAnswer}
                  AudioPlayerComponent={RestrictedAudioPlayer}
                  GuidanceBannerComponent={GuidanceBanner}
                />
              ))}
            </section>
          </>
        )}
      </main>

      <footer className="exam-footer">
        <QuestionPalette
          numbers={sectionQuestionNumbers}
          answers={answers}
          flags={flags}
          onToggleFlag={toggleFlag}
          sectionKey={active}
        />
        <div className="footer-actions">
          {!isPreview && (
            <button type="button" className="secondary-button" onClick={() => setResetOpen(true)}>
              <RotateCcw size={17} />
              <span>Reset</span>
            </button>
          )}
          {!isLastSection ? (
            <button
              key="next-btn"
              type="button"
              className="primary-button"
              onClick={() => setActive(active + 1)}
            >
              <span>Next</span>
              <ArrowRight size={17} />
            </button>
          ) : !isPreview ? (
            <button key="submit-btn" type="button" className="primary-button" onClick={submitExam}>
              <Send size={17} />
              <span>Submit</span>
            </button>
          ) : null}
        </div>
      </footer>

      <AttemptConfirmDialog
        open={resetOpen}
        title="Restart module?"
        message="All answers in this module will be cleared."
        confirmLabel="Restart"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setFlags({});
          try {
            localStorage.removeItem(flagsStorageKey);
          } catch {
            // ignore
          }
          reset();
        }}
      />
      <AttemptConfirmDialog
        open={!isPreview && confirmSubmitOpen}
        title="Submit module?"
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
          onComplete('submitted', answers);
        }}
      />
    </div>
    </ExamFlagContext.Provider>
  );
}
