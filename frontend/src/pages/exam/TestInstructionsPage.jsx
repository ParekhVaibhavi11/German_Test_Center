import React, { useState } from 'react';
import { blockSlots } from '../../utils/paperSlots.js';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Headphones,
  BookOpen,
  PenLine,
  SpellCheck,
  Maximize2,
  ShieldAlert,
  ListChecks,
} from 'lucide-react';
import '../../shared/styles/portal.css';

const MODULE_INFO = {
  listening: { label: 'Listening (Hören)', icon: Headphones, cls: 'listening' },
  reading: { label: 'Reading (Lesen)', icon: BookOpen, cls: 'reading' },
  writing: { label: 'Writing (Schreiben)', icon: PenLine, cls: 'writing' },
  grammar: { label: 'Grammar (Grammatik)', icon: SpellCheck, cls: 'grammar' },
};

const MODULE_ORDER = ['listening', 'reading', 'writing', 'grammar'];

function countSectionQuestions(section) {
  if (!section) return 0;
  if (Array.isArray(section.blocks)) {
    return section.blocks.reduce((sum, block) => sum + blockSlots(block).length, 0);
  }
  if (Array.isArray(section.questions)) return section.questions.length;
  if (Array.isArray(section.items)) return section.items.length;
  return 0;
}

function getModuleQuestionCount(modKey, modData) {
  if (!modData) return 0;
  if (modKey === 'writing') {
    if (Array.isArray(modData.tasks)) return modData.tasks.length;
    return 0;
  }
  if (Array.isArray(modData.sections) && modData.sections.length > 0) {
    const sum = modData.sections.reduce((acc, s) => acc + countSectionQuestions(s), 0);
    if (sum > 0) return sum;
  }
  if (Array.isArray(modData.questions)) return modData.questions.length;
  if (modData.answerKey && typeof modData.answerKey === 'object') {
    return Object.keys(modData.answerKey).length;
  }
  return 0;
}

export default function TestInstructionsPage({
  testBundle,
  targetModule = null,
  sessionInfo = null,
  backLabel = 'Back to Assigned Exams',
  onBack,
  onProceed,
  isStarting = false,
  startError = null,
  sequence,
}) {
  const [accepted, setAccepted] = useState(false);

  const isSingle = Boolean(targetModule && testBundle?.[targetModule]);
  const rawModules = isSingle
    ? [targetModule]
    : (testBundle?.modules || []).filter((m) => MODULE_INFO[m] && testBundle?.[m]);

  const includedModules = sequence ?? [
    ...MODULE_ORDER.filter((m) => rawModules.includes(m)),
    ...rawModules.filter((m) => !MODULE_ORDER.includes(m)),
  ];

  const getDuration = (modKey) =>
    testBundle?.[modKey]?.durationMinutes ??
    testBundle?.config?.durations?.[modKey] ??
    testBundle?.durations?.[modKey] ??
    null;

  const moduleMinutesSum = includedModules.reduce((sum, key) => {
    const mins = Number(getDuration(key));
    return sum + (Number.isFinite(mins) ? mins : 0);
  }, 0);

  const totalMinutes = moduleMinutesSum > 0 ? moduleMinutesSum : Number(sessionInfo?.durationMinutes || 0);

  const totalItems = includedModules.reduce(
    (sum, key) => sum + getModuleQuestionCount(key, testBundle?.[key]),
    0
  );

  const title =
    sessionInfo?.title || testBundle?.title || testBundle?.name || testBundle?.id || 'German CBT Test';
  const paperName = testBundle?.name || testBundle?.title || testBundle?.id;
  const targetLabel = isSingle ? MODULE_INFO[targetModule]?.label || targetModule : 'Full Exam';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)', padding: '28px 20px' }}>
      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        <button type="button" className="portal-back-btn" onClick={onBack}>
          <ArrowLeft size={14} />
          {backLabel}
        </button>

        <div className="portal-section-card" style={{ padding: '28px 30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="portal-pill">{testBundle?.level || 'German CBT'}</span>
            <span className="portal-version">{targetLabel}</span>
            {sessionInfo?.batchName && (
              <span className="portal-version">{sessionInfo.batchName}</span>
            )}
          </div>

          <h1 style={{ margin: '0 0 6px 0', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {title}
          </h1>
          {paperName && paperName !== title && (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
              Assigned Paper: <strong>{paperName}</strong>
            </div>
          )}
          <p style={{ margin: '0 0 22px 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Please review the complete test structure, module details, and exam rules carefully before you begin.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
              gap: 12,
              marginBottom: 24,
            }}
          >
            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Clock size={14} />
                Total Duration
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {totalMinutes > 0 ? `${totalMinutes} minutes` : 'Timed by module'}
              </div>
            </div>

            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <ShieldAlert size={14} />
                Modules Included
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {includedModules.length} {includedModules.length === 1 ? 'module' : 'modules'}
              </div>
            </div>

            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <ListChecks size={14} />
                Questions &amp; Tasks
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {totalItems > 0 ? `${totalItems} items` : 'See modules'}
              </div>
            </div>

            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Maximize2 size={14} />
                Display Mode
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Fullscreen required
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 22 }}>
            <h2 className="portal-section-title" style={{ marginBottom: 12 }}>
              {isSingle ? 'Selected Module Details' : 'Complete Test Structure & Module Details'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {includedModules.map((modKey, idx) => {
                const info = MODULE_INFO[modKey];
                const Icon = info.icon;
                const modData = testBundle?.[modKey] || {};
                const mins = getDuration(modKey);
                const itemCount = getModuleQuestionCount(modKey, modData);
                const sections = Array.isArray(modData.sections) ? modData.sections : [];
                const tasks = Array.isArray(modData.tasks) ? modData.tasks : [];

                return (
                  <div
                    key={modKey}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 12,
                      padding: '14px 16px',
                        background: 'var(--color-surface-sunken)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                        marginBottom: modData.intro || sections.length > 0 || tasks.length > 0 ? 10 : 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className={`practice-mini-icon ${info.cls}`}>
                          <Icon size={16} />
                        </span>
                        <div>
                          <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {idx + 1}. {modData.title || info.label}
                          </div>
                          {modData.subtitle && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {modData.subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {itemCount > 0 && (
                          <span className="portal-version">
                            {itemCount} {modKey === 'writing' ? (itemCount === 1 ? 'task' : 'tasks') : (itemCount === 1 ? 'question' : 'questions')}
                          </span>
                        )}
                        <span className="portal-pill">
                          {mins ? `${mins} min` : 'Standard timing'}
                        </span>
                      </div>
                    </div>

                    {modData.intro && (
                      <p style={{ margin: '0 0 10px 0', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                        {modData.intro}
                      </p>
                    )}

                    {modKey === 'listening' && (modData.audioMode || modData.readingTimeSeconds) && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: sections.length > 0 ? 8 : 0 }}>
                        Audio mode: <strong>{modData.audioMode === 'perTask' ? 'Per-part audio' : 'Single audio track'}</strong>
                        {modData.readingTimeSeconds ? ` • Reading time: ${modData.readingTimeSeconds}s` : ''}
                      </div>
                    )}

                    {sections.length > 0 && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                          gap: 8,
                        }}
                      >
                        {sections.map((sec, sIdx) => {
                          const qCount = countSectionQuestions(sec);
                          return (
                            <div
                              key={`${modKey}-sec-${sIdx}`}
                              style={{
                                padding: '8px 10px',
                                background: 'var(--bg-surface)',
                                border: '1px solid var(--border-color)',
                                borderRadius: 8,
                                fontSize: '0.8rem',
                              }}
                            >
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                {sec.title || sec.passageTitle || `Part ${sIdx + 1}`}
                              </div>
                              <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                                {[sec.source, qCount > 0 ? `${qCount} Qs` : null].filter(Boolean).join(' • ') || 'Objective section'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {tasks.length > 0 && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                          gap: 8,
                        }}
                      >
                        {tasks.map((task, tIdx) => (
                          <div
                            key={`${modKey}-task-${task.id || tIdx}`}
                            style={{
                              padding: '8px 10px',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-color)',
                              borderRadius: 8,
                              fontSize: '0.8rem',
                            }}
                          >
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {task.title || `Task ${tIdx + 1}`}
                            </div>
                            <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                              {task.formTitle || (task.type ? `Type: ${task.type}` : 'Writing task')}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: 12,
              padding: '16px 18px',
              marginBottom: 20,
            }}
          >
            <h2 className="portal-section-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
              Important Instructions
            </h2>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <li>The exam runs in <strong>fullscreen mode</strong>. Exiting fullscreen may trigger a warning lock.</li>
              <li>Once you start a module, the countdown timer begins and auto-submits when time expires.</li>
              <li>For <strong>Listening</strong>, audio playback is restricted according to exam rules.</li>
              <li>Ensure a stable internet connection before starting, and do not refresh the page during an active module.</li>
            </ul>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.875rem',
              color: 'var(--text-primary)',
              fontWeight: 600,
              marginBottom: 20,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#4f46e5' }}
            />
            I have read and understood the instructions.
          </label>

          {startError && <p role="alert">{startError.message}</p>}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="portal-btn-outline" onClick={onBack}>
              {startError ? backLabel : 'Cancel'}
            </button>
            <button
              type="button"
              className="portal-btn-primary"
              disabled={!accepted || isStarting || startError?.retryable === false}
              aria-busy={isStarting}
              style={{ padding: '11px 22px', opacity: accepted ? 1 : 0.55 }}
              onClick={onProceed}
            >
              <span>{isStarting ? 'Starting...' : startError?.retryable ? 'Retry' :
                isSingle ? `Start ${MODULE_INFO[targetModule]?.label.split(' ')[0]}` : 'Start Exam'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
