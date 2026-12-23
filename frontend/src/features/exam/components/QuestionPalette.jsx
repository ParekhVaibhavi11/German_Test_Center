import React from 'react';

export function QuestionPalette({ numbers, answers }) {
  return (
    <div className="palette">
      {numbers.map((num) => {
        const val = answers[num];
        const hasAnswer = Array.isArray(val)
          ? val.some((w) => String(w).trim().length > 0)
          : typeof val === 'object' && val !== null
            ? Object.values(val).some((w) => String(w).trim().length > 0)
            : Boolean(val);
        return (
          <button key={num} type="button" className={hasAnswer ? 'answered' : ''} onClick={() => document.getElementById(`q-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
            <span>{num}</span>
          </button>
        );
      })}
    </div>
  );
}
