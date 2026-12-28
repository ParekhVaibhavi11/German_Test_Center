import React from 'react';
import { stripLeadingNumber } from '../../../../../utils/formatters.js';
import { FlagButton } from '../shared/FlagButton.jsx';

export function SourceChoiceQuestion({
  block,
  answers = {},
  setAnswer = () => {},
  example = false,
}) {
  const selected = example ? block.answer : answers[block.q] || '';
  return (
    <div
      className={`question-card source-question-card ${example ? 'example-card' : ''}`}
      id={example ? undefined : `q-${block.q}`}
    >
      <p>
        <strong>{example ? 'Beispiel 0' : `${block.q}.`}</strong> {stripLeadingNumber(block.prompt)}
        {!example && <FlagButton q={block.q} />}
      </p>
      <div className="source-choice-grid">
        {Object.entries(block.sources).map(([key, source]) => (
          <label
            key={key}
            className={selected === key ? 'source-option selected' : 'source-option'}
          >
            <input
              type="radio"
              name={`${example ? 'example-source' : 'q'}-${block.q ?? block.prompt}`}
              value={key}
              checked={selected === key}
              disabled={example}
              onChange={(event) => setAnswer(block.q, event.target.value)}
            />
            <div className="source-card">
              <div className="source-card-title">{source.title}</div>
              <div className="source-card-text">{source.text}</div>
            </div>
            <span className="source-letter">{key}</span>
          </label>
        ))}
      </div>
      {example && <span className="example-label">Beispiel</span>}
    </div>
  );
}
