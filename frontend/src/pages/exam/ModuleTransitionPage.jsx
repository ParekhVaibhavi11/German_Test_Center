import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, Headphones, PenLine, Play, SpellCheck } from 'lucide-react';
import './components/exam-presentation.css';

const MODULE_META = {
  listening: {
    label: 'Listening',
    Icon: Headphones,
    description: 'Listen carefully and answer all questions before submitting.',
  },
  reading: {
    label: 'Reading',
    Icon: BookOpen,
    description: 'Read each passage and complete the questions within the time limit.',
  },
  grammar: {
    label: 'Grammar',
    Icon: SpellCheck,
    description: 'Complete the German grammar tasks within the time limit.',
  },
  writing: {
    label: 'Writing',
    Icon: PenLine,
    description:
      'Complete the writing tasks. Your response will be sent to your batch teacher for review.',
  },
};

export default function ModuleTransitionPage({
  moduleName,
  durationMinutes = 25,
  mode = 'exam',
  countdownSeconds = 15,
  onStart,
}) {
  const { label, Icon, description } = MODULE_META[moduleName] || MODULE_META.reading;
  const [secondsLeft, setSecondsLeft] = useState(mode === 'exam' ? countdownSeconds : null);
  useEffect(() => {
    if (mode !== 'exam') return undefined;
    if (secondsLeft <= 0) {
      onStart?.();
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [mode, secondsLeft, onStart]);
  return (
    <main className="module-transition">
      <section className="module-transition-card">
        <div className="module-transition-icon">
          <Icon size={26} aria-hidden="true" />
        </div>
        <p className="eyebrow">Next module</p>
        <h1>{label}</h1>
        <span className="module-transition-duration">
          <Clock size={14} />
          {durationMinutes} minutes
        </span>
        <p>{description}</p>
        {mode === 'exam' && <p role="status">Starting automatically in {secondsLeft}s…</p>}
        <button type="button" className="primary-button" onClick={onStart}>
          <Play size={15} />
          Start {label}
          {mode === 'exam' ? ' now' : ''}
        </button>
      </section>
    </main>
  );
}
