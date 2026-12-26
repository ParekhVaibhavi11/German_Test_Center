import React, { useState } from 'react';

export function QuestionPalette({ numbers, answers }) {
  const [current, setCurrent] = useState(null);
  const [flagged, setFlagged] = useState(new Set());
  return (
    <div className="palette">
      {current !== null && (
        <button
          type="button"
          aria-pressed={flagged.has(current)}
          onClick={() =>
            setFlagged((previous) => {
              const next = new Set(previous);
              if (next.has(current)) next.delete(current);
              else next.add(current);
              return next;
            })
          }
        >
          Flag {current}
        </button>
      )}
      {numbers.map((num) => {
        const val = answers[num];
        const hasAnswer = Array.isArray(val)
          ? val.some((w) => String(w).trim().length > 0)
          : typeof val === 'object' && val !== null
            ? Object.values(val).some((w) => String(w).trim().length > 0)
            : Boolean(val);
        return (
          <button
            key={num}
            type="button"
            aria-label={`Question ${num}${hasAnswer ? ', answered' : ', unanswered'}${flagged.has(num) ? ', flagged' : ''}`}
            aria-current={current === num ? 'step' : undefined}
            title="Click to navigate. Right-click to flag for review."
            className={`${hasAnswer ? 'answered' : ''} ${flagged.has(num) ? 'flagged' : ''}`}
            onContextMenu={(event) => {
              event.preventDefault();
              setFlagged((previous) => {
                const next = new Set(previous);
                if (next.has(num)) next.delete(num);
                else next.add(num);
                return next;
              });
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
          </button>
        );
      })}
    </div>
  );
}
