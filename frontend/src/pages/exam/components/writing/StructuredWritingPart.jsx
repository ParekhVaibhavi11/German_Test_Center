import React from 'react';
import { stripLeadingNumber } from '../../../../utils/formatters.js';

function formatExample(example) {
  if (!example) return null;
  if (typeof example === 'string') return example;
  if (typeof example === 'object') {
    const parts = [example.prompt, example.answer].filter(Boolean);
    return parts.length ? parts.join(' → ') : null;
  }
  return String(example);
}

export function StructuredWritingPart({ task, answers, setAnswer, divider, readOnly = false }) {
  const rawItems = Array.isArray(task?.items)
    ? task.items
    : Array.isArray(task?.questions)
      ? task.questions
      : null;
  if (!task || !rawItems) return null;

  const exampleText = formatExample(task.example);

  return (
    <section className="german-writing-task">
      <div id="writing-prompt" className="writing-prompt german-writing-prompt">
        <h2>{task.title}</h2>
        {task.instruction && <p>{task.instruction}</p>}
        {exampleText && (
          <p
            className="instruction-example"
            style={{ marginTop: '8px', color: 'var(--text-secondary)' }}
          >
            <strong>Beispiel:</strong> {exampleText}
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
        {task.closingInstruction && <p>{task.closingInstruction}</p>}
      </div>
      {divider}
      <div className="german-form-card structured-responses" id="writing-response">
        {rawItems.map((item, index) => {
          const itemKey = item.q ?? item.id ?? index + 1;
          const displayNum = item.q ?? index + 1;
          return (
          <div className="german-form-row" key={itemKey} id={`q-${itemKey}`}>
            <span className="german-form-label">
              {displayNum}. {stripLeadingNumber(item.prompt)}
              {item.wordCues?.length > 0 && (
                <small className="interaction-note" style={{ display: 'block', fontWeight: 400 }}>
                  ({item.wordCues.join(' / ')})
                </small>
              )}
            </span>
            <div className="german-form-control">
              <textarea
                readOnly={readOnly}
                rows={2}
                aria-label={`${displayNum}. ${item.prompt}`}
                value={answers[itemKey] || ''}
                onChange={(event) => setAnswer(itemKey, event.target.value)}
                autoComplete="off"
                placeholder={item.placeholder ?? task.placeholder ?? ''}
              />
            </div>
          </div>
          );
        })}
      </div>
    </section>
  );
}
