import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer.js';
import { ExamHeader, ExamFooter, PaperIntro, PartNavigator } from '../toolbar/ExamChrome.jsx';
import { partNumbers } from '../../utils/partProgress.js';
import { attemptService } from '../../services/attemptService.js';
import { useFullscreenWarning } from '../../hooks/useFullscreenEnforcement.js';
import { FullscreenLock } from '../dialogs/FullscreenLock.jsx';
import { QuestionPalette } from '../dialogs/QuestionPalette.jsx';
import { AttemptConfirmDialog } from '../dialogs/AttemptConfirmDialog.jsx';
import { SectionMeta, hasInputBlanks } from '../toolbar/SectionMeta.jsx';
import { PassagePanel } from './PassagePanel.jsx';
import { ReadingDivider, ReadingLinks } from './ReadingControls.jsx';
import './grammar.css';
import { GuidanceBanner } from '../banners/GuidanceBanner.jsx';
import { QuestionBlock } from '../questions/QuestionBlock.jsx';
import { ExamFlagContext } from '../questions/shared/FlagButton.jsx';
import { ListeningStartOverlay } from '../audio/ListeningStartOverlay.jsx';
import '../audio/listening.css';
import { ReadingTimeBanner } from '../banners/ReadingTimeBanner.jsx';
import { RestrictedAudioPlayer } from '../audio/RestrictedAudioPlayer.jsx';
import { collectAudioSources, readingSecondsFor } from '../../utils/audioHelpers.js';

export function ObjectiveExam({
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
  const [active, setActive] = useState(0);
  const [passageWidth, setPassageWidth] = useState(48);
  const reading = test.type === 'reading';
  const grammar = test.type === 'grammar';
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
  const [saved, setSaved] = useState(null);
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
    (perTaskAudio
      ? activeSectionAudioSrcs.length > 0 && activeHasUnplayedAudio
      : Boolean(test.audio));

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
  const embeddedReading =
    reading &&
    !hasDocuments &&
    section.blocks.some((block) => block.type === 'noticeChoice' || block.type === 'sourceChoice');
  const singleColumn =
    test.type === 'listening' || embeddedReading || (test.type === 'grammar' && !hasDocuments);
  const split = !singleColumn && (reading || grammar);
  const numbers = useMemo(() => test.sections.map(partNumbers), [test.sections]);
  const sectionQuestionNumbers = numbers[active];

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
  }, [perTaskAudio, partStarted, readingDone, active, activeSectionAudioSrcs, playedAudioSrcs]);

  useEffect(() => {
    if (!isPreview) setSaved(attemptService.saveModuleAnswers(test, answers));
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
      <div className="exam-shell cbt-exam">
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
            title={perTaskAudio ? section.title || test.title : test.title}
            readingSeconds={readingSecondsFor(perTaskAudio ? section : null, test)}
            onStart={() =>
              setStartedListeningKeys((prev) =>
                prev.has(currentListeningKey) ? prev : new Set(prev).add(currentListeningKey)
              )
            }
          />
        )}

        <ExamHeader
          test={test}
          bundle={testBundle}
          moduleId={test.type}
          profile={profile}
          attempt={attempt}
          sequence={sequence}
          isExamMode={isExamMode}
          isPreview={isPreview}
          saved={saved}
          onBack={handleBackClick}
          timeLeft={timeLeft}
        />
        <div className="cbt-part-bar">
          {test.type === 'listening' && (!perTaskAudio ? test.audio : section.audio) && (
            <RestrictedAudioPlayer
              key={perTaskAudio ? section.audio : 'single'}
              src={perTaskAudio ? section.audio : test.audio}
              started={
                perTaskAudio
                  ? section.audio === currentAudioSrc
                  : partStarted && readingDone.has('single')
              }
              finished={perTaskAudio && playedAudioSrcs.has(section.audio)}
              onEnded={perTaskAudio ? () => markAudioEnded(section.audio) : undefined}
            />
          )}
          <PartNavigator
            sections={test.sections}
            numbers={numbers}
            answers={answers}
            active={active}
            onSelect={setActive}
          />
          {readingActive && (
            <ReadingTimeBanner secondsLeft={readingLeft} onSkip={() => finishReading(readingKey)} />
          )}
        </div>

        <main
          key={active}
          data-reading={reading || split || undefined}
          data-grammar={grammar || undefined}
          style={split ? { '--passage-width': `${passageWidth}%` } : undefined}
          className={`exam-content ${singleColumn ? 'single-column-layout' : ''} ${test.type === 'listening' ? 'listening-layout' : ''} ${perTaskAudio ? 'per-task-audio' : ''}`}
        >
          {singleColumn ? (
            <section className="question-panel">
              <div className="section-intro">
                <PaperIntro test={test} />
                <SectionMeta section={section} />
              </div>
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
              {split && <ReadingLinks moduleName={grammar ? 'Grammar' : 'Reading'} />}
              <PassagePanel section={section} test={test} />
              {split && <ReadingDivider width={passageWidth} onChange={setPassageWidth} />}
              <section
                className="question-panel"
                id={split ? 'reading-questions' : undefined}
                tabIndex={split ? -1 : undefined}
                aria-label={split ? 'Questions' : undefined}
              >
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

        <ExamFooter
          isPreview={isPreview}
          onReset={() => setResetOpen(true)}
          onNext={isLastSection ? null : () => setActive(active + 1)}
          onSubmit={submitExam}
        >
          <QuestionPalette
            numbers={sectionQuestionNumbers}
            answers={answers}
            flags={flags}
            onToggleFlag={toggleFlag}
            sectionKey={active}
          />
        </ExamFooter>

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
