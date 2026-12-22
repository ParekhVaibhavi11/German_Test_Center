import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, Headphones, PenLine, Play } from 'lucide-react';

const MODULE_META = {
  listening: {
    label: 'Listening',
    icon: Headphones,
    description: 'Audio clips play in sequence. Listen carefully and answer all questions before submitting.',
  },
  reading: {
    label: 'Reading',
    icon: BookOpen,
    description: 'Read each passage carefully and complete all objective questions within the time limit.',
  },
  writing: {
    label: 'Writing',
    icon: PenLine,
    description: 'Complete the structured writing tasks. Your response will be sent to your batch teacher for review.',
  },
};

export default function ModuleTransitionPage({
  moduleName,
  durationMinutes = 25,
  mode = 'exam', // 'exam' | 'practice'
  countdownSeconds = 15,
  onStart,
}) {
  const meta = MODULE_META[moduleName] || MODULE_META.reading;
  const Icon = meta.icon;
  const [secondsLeft, setSecondsLeft] = useState(mode === 'exam' ? countdownSeconds : null);

  useEffect(() => {
    if (mode !== 'exam') return;
    if (secondsLeft <= 0) {
      onStart?.();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [mode, secondsLeft, onStart]);

  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div className="portal-panel" style={{ maxWidth: 520, width: '100%', textAlign: 'center', padding: 36 }}>
        <div
          className="portal-paper-icon"
          style={{ width: 56, height: 56, borderRadius: 14, margin: '0 auto 16px auto', background: 'var(--accent-blue-soft)', color: '#4f46e5' }}
        >
          <Icon size={26} />
        </div>

        <div className="portal-user-sub" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>
          Next module
        </div>
        <h1 className="portal-page-title" style={{ marginTop: 6, fontSize: '1.75rem' }}>
          {meta.label}
        </h1>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 12,
            padding: '6px 14px',
            borderRadius: 999,
            background: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <Clock size={14} />
          {durationMinutes} minutes
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6, margin: '18px 0 24px 0' }}>
          {meta.description}
        </p>

        {mode === 'exam' && (
          <p style={{ color: '#4f46e5', fontWeight: 600, fontSize: '0.9rem', marginBottom: 16 }}>
            Starting automatically in {secondsLeft}s...
          </p>
        )}

        <button type="button" className="portal-btn-primary" style={{ padding: '10px 22px' }} onClick={onStart}>
          <Play size={15} />
          {mode === 'exam' ? `Start ${meta.label} now` : `Start ${meta.label}`}
        </button>
      </div>
    </div>
  );
}
