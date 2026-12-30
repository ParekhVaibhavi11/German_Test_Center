import React from 'react';

export function WritingPart1({ task, answers, setAnswer, divider, readOnly = false }) {
  if (!task || !task.rows) return null;

  return (
    <section className="german-writing-task">
      <div id="writing-prompt" className="writing-prompt german-writing-prompt">
        <h2>{task.title}</h2>
        {task.instruction && <p>{task.instruction}</p>}
      </div>
      {divider}
      <div className="german-form-card" id="writing-response">
        <h3>{task.formTitle}</h3>
        {task.rows.map((row, index) => (
          <div
            className="german-form-row"
            key={`${row.label}-${index}`}
            id={row.q ? `q-${row.q}` : undefined}
          >
            <span className="german-form-label">{row.label}</span>
            <div className="german-form-control">
              {row.q && row.inputType === 'choice' ? (
                <div className="payment-options">
                  {(row.options || []).map((option) => (
                    <label key={option}>
                      <input
                        type="radio"
                        disabled={readOnly}
                        name={`writing-q-${row.q}`}
                        value={option}
                        checked={answers[row.q] === option}
                        onChange={(event) => setAnswer(row.q, event.target.value)}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              ) : row.q ? (
                <input
                  aria-label={row.label}
                  readOnly={readOnly}
                  value={answers[row.q] || ''}
                  onChange={(event) => setAnswer(row.q, event.target.value)}
                  autoComplete="off"
                  placeholder={row.placeholder || 'Hier eingeben...'}
                />
              ) : (
                <span className={row.label === 'Unterschrift' ? 'signature-value' : ''}>
                  {row.value}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
