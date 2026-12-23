import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, ArrowRight, Clock, RotateCcw, Send } from 'lucide-react';
import { useCountdownTimer } from '../../hooks/useCountdownTimer';
import { formatTime } from '../../utils/time';
import { MODULE_META } from '../../app/config';
import { attemptService } from '../../services/attemptService';
import { useFullscreenWarning } from '../../features/exam/hooks/useFullscreenEnforcement';
import { FullscreenLock } from '../../features/exam/components/FullscreenLock';
import { BrandMark } from '../../components/common/BrandMark';
import { QuestionPalette } from '../../features/exam/components/QuestionPalette';
import Modal from '../../components/common/Modal';
import { SectionMeta, hasInputBlanks } from '../../features/exam/components/SectionMeta';
import { PassagePanel } from '../../features/exam/components/PassagePanel';
import { GuidanceBanner } from '../../features/exam/components/GuidanceBanner';
import { QuestionBlock } from '../../features/questions/QuestionBlock';
import { ListeningStartOverlay } from '../../features/exam/listening/ListeningStartOverlay';
import { ReadingTimeBanner } from '../../features/exam/listening/ReadingTimeBanner';
import { RestrictedAudioPlayer } from '../../features/exam/listening/RestrictedAudioPlayer';
import { collectAudioSources, readingSecondsFor } from '../../features/exam/listening/audioHelpers';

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
  const [answers, setAnswers] = useState(() => attemptService.getModuleAnswers(test));
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const submitExam = () => {
    setConfirmSubmitOpen(true);
  };

  const handleConfirmSubmit = () => {
    setConfirmSubmitOpen(false);
    onComplete('submitted', answers);
  };

  const [listeningStarted, setListeningStarted] = useState(false);
  const [playedAudioSrcs, setPlayedAudioSrcs] = useState(() => new Set());
  const [readingRemaining, setReadingRemaining] = useState({});
  const [readingDone, setReadingDone] = useState(() => new Set());

  const listeningNotStarted = test.type === 'listening' && !listeningStarted;
  const perTaskAudio = test.type === 'listening' && test.audioMode === 'perTask';
  const timerDurationMinutes = test.durationMinutes;

  const handleTimeExpired = () => {
    alert('Time is over. This module has been submitted and locked.');
    onComplete('timeExpired', answers);
  };

  const [timeLeft, setTimeLeft] = useCountdownTimer(timerDurationMinutes, listeningNotStarted, handleTimeExpired);
  const section = test.sections[active];
  const isLastSection = active === test.sections.length - 1;
  const hasDocuments = Array.isArray(section?.documents) && section.documents.length > 0;
  const singleColumn = test.type === 'listening' || (test.type === 'grammar' && !hasDocuments);
  const questionNumbers = useMemo(() => Object.keys(test.answerKey || {}).map(Number).sort((a, b) => a - b), [test.answerKey]);

  const markAudioEnded = (src) => {
    if (!src) return;
    setPlayedAudioSrcs((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));
  };

  const activeSectionAudioSrcs = useMemo(
    () => (perTaskAudio ? collectAudioSources(section) : []),
    [perTaskAudio, section]
  );

  const activeHasUnplayedAudio = activeSectionAudioSrcs.some((src) => !playedAudioSrcs.has(src));
  let readingKey = null;
  if (listeningStarted && perTaskAudio && activeHasUnplayedAudio) readingKey = String(active);
  else if (listeningStarted && test.type === 'listening' && !perTaskAudio && test.audio) readingKey = 'single';
  const readingActive = readingKey != null && !readingDone.has(readingKey);
  const readingInitial = readingKey == null ? 0 : readingSecondsFor(perTaskAudio ? section : null, test);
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
    if (!perTaskAudio || !listeningStarted || !readingDone.has(String(active))) return null;
    return activeSectionAudioSrcs.find((src) => !playedAudioSrcs.has(src)) ?? null;
  }, [perTaskAudio, listeningStarted, readingDone, active, activeSectionAudioSrcs, playedAudioSrcs]);

  useEffect(() => {
    attemptService.saveModuleAnswers(test, answers);
  }, [test, answers]);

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

  const setAnswer = (q, value) => setAnswers((previous) => ({ ...previous, [q]: value }));
  const reset = () => {
    if (!window.confirm('Clear all answers and restart this module?')) return;
    attemptService.clearModuleAnswers(test);
    setAnswers({});
    setTimeLeft(timerDurationMinutes * 60);
    setActive(0);
  };

  return (
    <div className="exam-shell">
      {(fullscreenExited || leaveWarningOpen) && (
        <FullscreenLock
          isLeaveWarning={leaveWarningOpen}
          warningReason={warningReason}
          warningCount={warningCount}
          onDismiss={dismissLeaveWarning}
        />
      )}
      {listeningNotStarted && <ListeningStartOverlay onStart={() => setListeningStarted(true)} />}

      <header className="exam-header branded-header">
        <button className="link-button" onClick={handleBackClick}><ArrowLeft size={18} /> Home</button>
        <div className="exam-title">
          <h1>German Assessment - Level {testBundle?.level || test.level || 'A1'}</h1>
          <span>{MODULE_META[test.type]?.title || 'Practice Module'} • {profile?.studentName || 'Student'}</span>
        </div>
        <div className="timer"><Clock size={18} /> {formatTime(timeLeft)}</div>
      </header>

      <nav className="section-tabs">
        <BrandMark compact />
        {test.sections.map((item, index) => (
          <button key={item.title} className={index === active ? 'active' : ''} onClick={() => setActive(index)}>
            Part {index + 1}<span>{item.title} • {item.source}</span>
          </button>
        ))}
      </nav>

      {test.type === 'listening' && !perTaskAudio && readingActive && (
        <ReadingTimeBanner secondsLeft={readingLeft} onSkip={() => finishReading(readingKey)} />
      )}
      {test.type === 'listening' && !perTaskAudio && (
        <RestrictedAudioPlayer src={test.audio} started={listeningStarted && readingDone.has('single')} />
      )}

      <div className="paper-intro">{String(test.intro || '').replace(/von Kapitel \d+/gi, 'des Tests').replace(/Kapitel \d+/gi, 'diesem Test')}</div>

      <main className={`exam-content ${singleColumn ? 'single-column-layout' : ''} ${test.type === 'listening' ? 'listening-layout' : ''} ${perTaskAudio ? 'per-task-audio' : ''}`}>
        {singleColumn ? (
          <section className="question-panel">
            <div className="section-intro">
              <SectionMeta section={section} />
            </div>
            {perTaskAudio && readingActive && (
              <ReadingTimeBanner secondsLeft={readingLeft} onSkip={() => finishReading(readingKey)} />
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
              {hasInputBlanks(section) && !section.blocks?.some((b) => b.type === 'instructionBlock' && b.guidance) && (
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
        <QuestionPalette numbers={questionNumbers} answers={answers} />
        <div className="footer-actions">
          <button type="button" className="secondary-button" onClick={reset}>
            <RotateCcw size={17} />
            <span>Reset</span>
          </button>
          {isLastSection ? (
            <button key="submit-btn" type="button" className="primary-button" onClick={submitExam}>
              <Send size={17} />
              <span>Submit</span>
            </button>
          ) : (
            <button key="next-btn" type="button" className="primary-button" onClick={() => setActive(active + 1)}>
              <span>Next</span>
              <ArrowRight size={17} />
            </button>
          )}
        </div>
      </footer>

      {confirmSubmitOpen && (
        <Modal
          open
          title="Submit module?"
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
