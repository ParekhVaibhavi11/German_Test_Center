import React from 'react';
import { stripLeadingNumber } from '../../../../../utils/formatters.js';
import { FlagButton } from '../shared/FlagButton.jsx';

export function ImageChoiceQuestion({
  block,
  answers = {},
  setAnswer = () => {},
  example = false,
}) {
  const selected = example ? block.answer : answers[block.q] || '';
  return (
    <div
      className={`question-card image-choice-card ${example ? 'example-card' : ''}`}
      id={example ? undefined : `q-${block.q}`}
    >
      <p>
        <strong>{example ? 'Beispiel 0' : `${block.q}.`}</strong> {stripLeadingNumber(block.prompt)}
        {!example && <FlagButton q={block.q} />}
      </p>
      <div className="image-choice-grid">
        {Object.entries(block.options).map(([key, option]) => (
          <label key={key} className={selected === key ? 'image-choice selected' : 'image-choice'}>
            <input
              type="radio"
              name={`${example ? 'example-image' : 'q'}-${block.q ?? block.prompt}`}
              value={key}
              checked={selected === key}
              disabled={example}
              onChange={(event) => setAnswer(block.q, event.target.value)}
            />
            <img src={option.image} alt={option.text} draggable="false" />
            <span className="image-choice-caption">
              <strong>{key}</strong> {option.text}
            </span>
          </label>
        ))}
      </div>
      {example && <span className="example-label">Beispiel</span>}
    </div>
  );
}
