import React, { createContext, useContext } from 'react';
import { Flag } from 'lucide-react';

export const ExamFlagContext = createContext({
  flags: {},
  toggleFlag: () => {},
});

export function FlagButton({ q, flags: propFlags, toggleFlag: propToggleFlag }) {
  const context = useContext(ExamFlagContext);
  const flags = propFlags || context.flags || {};
  const toggleFlag = propToggleFlag || context.toggleFlag;

  if (!toggleFlag || q == null || q === '') return null;
  const key = String(q);
  const isFlagged = Boolean(flags[key]);

  return (
    <button
      type="button"
      className={`question-flag-btn${isFlagged ? ' active' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        toggleFlag(key);
      }}
      title={
        isFlagged
          ? `Question ${key} flagged for review (click to unflag)`
          : `Flag Question ${key} for review`
      }
      aria-label={`Flag Question ${key} for review`}
      aria-pressed={isFlagged}
    >
      <Flag
        size={14}
        color={isFlagged ? 'var(--color-danger, #dc2626)' : 'currentColor'}
        fill={isFlagged ? 'var(--color-danger, #dc2626)' : 'none'}
      />
    </button>
  );
}
