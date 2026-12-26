import React from 'react';
import { ArrowRight, BookOpen, Headphones, Layers, PenLine, SpellCheck } from 'lucide-react';

const MODULES = [
  { key: 'listening', label: 'Listening', meta: 'Hören', Icon: Headphones },
  { key: 'reading', label: 'Reading', meta: 'Lesen', Icon: BookOpen },
  { key: 'grammar', label: 'Grammar', meta: 'Grammatik', Icon: SpellCheck },
  { key: 'writing', label: 'Writing', meta: 'Schreiben', Icon: PenLine },
];

export function ModulePicker({ paper, busy, onStart }) {
  const available = Array.isArray(paper.modules) ? paper.modules : paper.validation?.modules || [];
  return (
    <>
      <div className="practice-tile-modules" aria-label="Practice sections">
        {MODULES.map(({ key, label, meta, Icon }) => (
          <button
            key={key}
            type="button"
            className={`practice-module practice-module-${key}`}
            disabled={busy || !available.includes(key)}
            title={
              available.includes(key) ? `Start ${label}` : `${label} not included in this test`
            }
            onClick={() => onStart(paper.id, key)}
          >
            <span className="practice-module-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <span className="practice-module-label">{label}</span>
            <span className="practice-module-meta">
              {available.includes(key) ? meta : 'Not included'}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="primary-button practice-tile-full"
        disabled={busy}
        onClick={() => onStart(paper.id)}
      >
        <Layers size={16} aria-hidden="true" />
        <span>{busy ? 'Loading…' : 'Start full practice'}</span>
        <ArrowRight size={16} aria-hidden="true" className="practice-tile-full-arrow" />
      </button>
    </>
  );
}
