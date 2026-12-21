import React, { useState } from 'react';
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
} from 'lucide-react';
import '../../styles/portal.css';

const MODULE_INFO = {
  listening: { label: 'Listening (Hören)', icon: Headphones, cls: 'listening' },
  reading: { label: 'Reading (Lesen)', icon: BookOpen, cls: 'reading' },
  grammar: { label: 'Grammar (Grammatik)', icon: SpellCheck, cls: 'grammar' },
  writing: { label: 'Writing (Schreiben)', icon: PenLine, cls: 'writing' },
};

export default function TestInstructionsPage({
  testBundle,
  targetModule = null,
  onBack,
  onProceed,
}) {
  const [accepted, setAccepted] = useState(false);

  const isSingle = Boolean(targetModule && testBundle?.[targetModule]);
  const includedModules = isSingle
    ? [targetModule]
    : (testBundle?.modules || []).filter((m) => MODULE_INFO[m]);

  const getDuration = (modKey) =>
    testBundle?.[modKey]?.durationMinutes ??
    testBundle?.config?.durations?.[modKey] ??
    testBundle?.durations?.[modKey] ??
    null;

  const totalMinutes = includedModules.reduce((sum, key) => {
    const mins = Number(getDuration(key));
    return sum + (Number.isFinite(mins) ? mins : 0);
  }, 0);

  const title = testBundle?.title || testBundle?.name || testBundle?.id || 'German CBT Test';
  const targetLabel = isSingle ? MODULE_INFO[targetModule]?.label || targetModule : 'Full Test';

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '28px 20px' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <button type="button" className="portal-back-btn" onClick={onBack}>
          <ArrowLeft size={14} />
          Back to Practice Area
        </button>

        <div className="portal-section-card" style={{ padding: '28px 30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="portal-pill">{testBundle?.level || 'German CBT'}</span>
            <span className="portal-version">{targetLabel}</span>
          </div>

          <h1 style={{ margin: '0 0 6px 0', fontSize: '1.5rem', fontWeight: 800, color: '#111827' }}>
            {title}
          </h1>
          <p style={{ margin: '0 0 22px 0', fontSize: '0.9rem', color: '#6b7280' }}>
            Please review the test details and rules carefully before you begin.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
              marginBottom: 22,
            }}
          >
            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Clock size={14} />
                Duration
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827' }}>
                {totalMinutes > 0 ? `${totalMinutes} minutes` : 'Timed by module'}
              </div>
            </div>

            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Maximize2 size={14} />
                Display Mode
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827' }}>
                Fullscreen required
              </div>
            </div>

            <div className="portal-kpi-card" style={{ padding: '14px 16px' }}>
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <ShieldAlert size={14} />
                Modules Included
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827' }}>
                {includedModules.length} {includedModules.length === 1 ? 'module' : 'modules'}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <h2 className="portal-section-title" style={{ marginBottom: 10 }}>
              {isSingle ? 'Selected Module' : 'Modules in this test'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              {includedModules.map((modKey) => {
                const info = MODULE_INFO[modKey];
                const Icon = info.icon;
                const mins = getDuration(modKey);
                return (
                  <div
                    key={modKey}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: 10,
                      background: '#fcfcfd',
                    }}
                  >
                    <span className={`practice-mini-icon ${info.cls}`}>
                      <Icon size={15} />
                    </span>
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#111827' }}>
                        {info.label}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        {mins ? `${mins} min` : 'Standard timing'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              background: '#f9fafb',
              border: '1px solid #e5e7eb',
              borderRadius: 12,
              padding: '16px 18px',
              marginBottom: 20,
            }}
          >
            <h2 className="portal-section-title" style={{ fontSize: '0.95rem', marginBottom: 8 }}>
              Important Instructions
            </h2>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.875rem', color: '#374151', lineHeight: 1.7 }}>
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
              color: '#111827',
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

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="portal-btn-outline" onClick={onBack}>
              Cancel
            </button>
            <button
              type="button"
              className="portal-btn-primary"
              disabled={!accepted}
              style={{ padding: '11px 22px', opacity: accepted ? 1 : 0.55 }}
              onClick={onProceed}
            >
              <span>{isSingle ? `Start ${MODULE_INFO[targetModule]?.label.split(' ')[0]}` : 'Continue to Modules'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
