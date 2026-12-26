import React from 'react';
import { stripLeadingNumber } from '../../../../utils/formatters.js';

export function StructuredWritingPart({ task, answers, setAnswer }) {
  if (!task || !Array.isArray(task.items)) return null;

  return (
    <section className="german-writing-task">
      <div className="writing-prompt german-writing-prompt">
        <p className="panel-kicker">{task.title}</p>
        <h2>{task.title}</h2>
        {task.instruction && <p>{task.instruction}</p>}
        {task.example && (
          <p
            className="instruction-example"
            style={{ marginTop: '8px', color: 'var(--text-secondary)' }}
          >
            <strong>Beispiel:</strong> {task.example}
          </p>
        )}
        {task.exampleNote && (
          <p
            className="instruction-example-note"
            style={{ fontSize: '13px', color: 'var(--text-muted)' }}
          >
            <em>{task.exampleNote}</em>
          </p>
        )}
      </div>
      <div className="german-form-card">
        {task.items.map((item) => (
          <div className="german-form-row" key={item.q} id={`q-${item.q}`}>
            <span className="german-form-label">
              {item.q}. {stripLeadingNumber(item.prompt)}
              {item.wordCues?.length > 0 && (
                <small className="interaction-note" style={{ display: 'block', fontWeight: 400 }}>
                  ({item.wordCues.join(' / ')})
                </small>
              )}
            </span>
            <div className="german-form-control">
              <input
                value={answers[item.q] || ''}
                onChange={(event) => setAnswer(item.q, event.target.value)}
                autoComplete="off"
                placeholder={item.placeholder ?? task.placeholder ?? ''}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
