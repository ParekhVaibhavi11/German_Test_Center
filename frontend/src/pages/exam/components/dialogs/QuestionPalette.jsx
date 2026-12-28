import React, { useContext, useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import { ExamFlagContext } from '../questions/shared/FlagButton.jsx';

export function QuestionPalette({
  numbers,
  answers,
  flags: propFlags,
  onToggleFlag,
  sectionKey,
}) {
  const [current, setCurrent] = useState(null);
  const flagCtx = useContext(ExamFlagContext);
  const flags = propFlags || flagCtx.flags || {};
  const toggleFlag = onToggleFlag || flagCtx.toggleFlag;

  useEffect(() => {
    setCurrent(null);
  }, [sectionKey]);

  return (
    <div className="palette">
      {numbers.map((num) => {
        const val = answers[num];
        const hasAnswer = Array.isArray(val)
          ? val.some((w) => String(w).trim().length > 0)
          : typeof val === 'object' && val !== null
            ? Object.values(val).some((w) => String(w).trim().length > 0)
            : Boolean(val);
        const isFlagged = Boolean(flags[String(num)]);
        return (
          <button
            key={num}
            type="button"
            aria-label={`Question ${num}${hasAnswer ? ', answered' : ', unanswered'}${isFlagged ? ', flagged' : ''}`}
            aria-current={current === num ? 'step' : undefined}
            title={`Question ${num}${isFlagged ? ' (Flagged for review)' : ''}${hasAnswer ? ' (Answered)' : ''}. Right-click to flag.`}
            className={`${hasAnswer ? 'answered' : ''} ${isFlagged ? 'flagged' : ''}`.trim()}
            onContextMenu={(event) => {
              event.preventDefault();
              toggleFlag?.(String(num));
            }}
            onClick={() => {
              setCurrent(num);
              document.getElementById(`q-${num}`)?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'auto'
                  : 'smooth',
                block: 'center',
              });
            }}
          >
            <span>{num}</span>
            {isFlagged && (
              <span className="palette-flag-indicator" aria-label="Flagged for review">
                <Flag
                  size={10}
                  color="var(--color-danger, #dc2626)"
                  fill="var(--color-danger, #dc2626)"
                />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
