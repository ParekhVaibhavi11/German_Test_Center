import React, { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, RotateCcw, Send } from 'lucide-react';
import { BRAND_LOGO, MODULE_META } from '../../../../config.js';
import ThemeToggle from '../../../../components/ThemeToggle.jsx';
import { formatTime } from '../../../../utils/time.js';
import { hasResponse, questionRange } from '../../utils/partProgress.js';
import './exam-chrome.css';

// Keep the selected item visible without moving the question or answer panel.
export function useActiveTab(active) {
  const ref = useRef(null);
  useEffect(() => {
    const reveal = () => {
      const item = ref.current;
      if (!item) return;
      const strip = item.parentElement;
      const bounds = strip.getBoundingClientRect();
      const tab = item.getBoundingClientRect();
      if (tab.left < bounds.left) strip.scrollLeft += tab.left - bounds.left - 3;
      else if (tab.right > bounds.right) strip.scrollLeft += tab.right - bounds.right + 3;
    };
    reveal();
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, [active]);
  return ref;
}

function clock(value) {
  if (!value || Number.isNaN(Date.parse(value))) return '';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ExamHeader({
  test,
  bundle,
  moduleId,
  profile,
  attempt,
  sequence,
  isExamMode,
  isPreview,
  saved,
  onBack,
  timeLeft,
}) {
  const modules = sequence?.length
    ? sequence
    : bundle?.modules?.length
      ? bundle.modules
      : [moduleId];
  const current = modules.indexOf(moduleId);
  const title = test.title || bundle?.name || MODULE_META[moduleId]?.title || 'German Assessment';
  const level = bundle?.level || test.level;
  const paper = bundle?.name && !title.includes(bundle.name) ? bundle.name : '';
  const details = [
    paper || (level && !title.includes(level) ? level : ''),
    MODULE_META[moduleId]?.title,
    profile?.studentName && `Candidate: ${profile.studentName}`,
    attempt?.session_id && `Session ID: ${attempt.session_id}`,
  ].filter(Boolean);
  const start = !isPreview && clock(attempt?.started_at);
  const end = clock(attempt?.expires_at);
  const activeModule = useActiveTab(moduleId);

  return (
    <header className="cbt-header cbt-attempt">
      <div className="cbt-brand">
        <img src={BRAND_LOGO} alt="BFF" />
        <ThemeToggle />
        {!isExamMode && (
          <button
            type="button"
            onClick={onBack}
            aria-label={isPreview ? 'Back to Library' : 'Back to Practice'}
          >
            <ArrowLeft size={17} />
            <span>{isPreview ? 'Back to Library' : 'Back to Practice'}</span>
          </button>
        )}
      </div>
      <nav aria-label="Module sequence">
        {modules.map((id, i) => (
          <span
            key={id}
            ref={id === moduleId ? activeModule : null}
            aria-current={id === moduleId ? 'step' : undefined}
          >
            {i < current && !isPreview && <Check size={16} aria-label="Completed" />}
            {id === 'grammar' ? 'Grammar' : MODULE_META[id]?.title || id}
          </span>
        ))}
      </nav>
      <div className="cbt-title">
        <h1>{title}</h1>
        <span>{details.join(' · ')}</span>
      </div>
      <div className="cbt-attempt-info">
        <span role="status" className="cbt-save" data-failed={saved === false}>
          {!isPreview && saved && <Check size={16} />}
          {isPreview
            ? 'Preview · answers are not saved'
            : saved === false
              ? 'Draft not saved'
              : saved
                ? 'Saved in this browser'
                : 'Saving…'}
        </span>
        {start && (
          <span>
            Started {start}
            {end && ` · Ends ${end}`}
          </span>
        )}
      </div>
      <div
        className="timer"
        role="timer"
        aria-label={isPreview ? 'Preview' : 'Time remaining'}
        data-urgent={!isPreview && timeLeft <= 300}
      >
        <Clock size={18} /> {isPreview ? 'Preview' : formatTime(timeLeft)}
      </div>
    </header>
  );
}

export function PartNavigator({ sections, numbers, answers, active, onSelect }) {
  const selected = useActiveTab(active);
  return (
    <nav className="cbt-parts" aria-label="Parts">
      {sections.map((section, i) => {
        const ids = numbers[i];
        const count = ids.filter((q) => hasResponse(answers[q])).length;
        return (
          <button
            key={i}
            type="button"
            title={section.title}
            ref={active === i ? selected : null}
            aria-current={active === i ? 'step' : undefined}
            onClick={() => onSelect(i)}
          >
            <strong>
              Part {i + 1}{' '}
              {ids.length > 0 && (
                <small>
                  {count}/{ids.length}
                </small>
              )}
            </strong>
            <span>{ids.length ? `Questions ${questionRange(ids)}` : section.title}</span>
            <i aria-hidden="true">
              <b style={{ width: `${ids.length ? (count / ids.length) * 100 : 0}%` }} />
            </i>
          </button>
        );
      })}
    </nav>
  );
}

export function PaperIntro({ test }) {
  return test.intro || (test.subtitle && test.subtitle !== test.title) ? (
    <div className="cbt-instructions">
      {test.subtitle && test.subtitle !== test.title && (
        <strong className="cbt-subtitle">{test.subtitle}</strong>
      )}
      {test.intro}
    </div>
  ) : null;
}

export function ExamFooter({ children, isPreview, onReset, onNext, onSubmit, writing }) {
  return (
    <footer className="exam-footer">
      {children}
      <div className="footer-actions">
        {!isPreview && (
          <button type="button" className="secondary-button" onClick={onReset}>
            <RotateCcw size={16} /> Reset
          </button>
        )}
        {onNext ? (
          <button type="button" key="next" className="primary-button" onClick={onNext}>
            Next part <ArrowRight size={18} />
          </button>
        ) : (
          !isPreview && (
            <button type="button" key="submit" className="primary-button" onClick={onSubmit}>
              <Send size={17} /> {writing ? 'Submit writing' : 'Submit'}
            </button>
          )
        )}
      </div>
    </footer>
  );
}
