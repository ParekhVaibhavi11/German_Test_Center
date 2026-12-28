import React from 'react';
import { stripLeadingNumber } from '../../../../../utils/formatters.js';
import { FlagButton } from '../shared/FlagButton.jsx';

export function TextInputQuestion({ block, answers = {}, setAnswer = () => {}, example = false }) {
  const value = example ? block.answer : answers[block.q] || '';
  return (
    <div
      className={`question-card ${example ? 'example-card' : ''}`}
      id={example ? undefined : `q-${block.q}`}
    >
      {block.image && (
        <div className="question-block-image" style={{ marginBottom: '12px' }}>
          <img
            src={block.image}
            alt={block.prompt || `Frage ${block.q}`}
            style={{
              maxHeight: '140px',
              maxWidth: '100%',
              objectFit: 'contain',
              borderRadius: '8px',
            }}
            draggable="false"
          />
        </div>
      )}
      <p>
        <strong>{example ? 'Beispiel 0' : `${block.q}.`}</strong> {stripLeadingNumber(block.prompt)}
        {!example && <FlagButton q={block.q} />}
      </p>
      <input
        type="text"
        className="text-input-answer"
        value={value}
        onChange={(event) => setAnswer(block.q, event.target.value)}
        placeholder={block.placeholder || ''}
        autoComplete="off"
        disabled={example}
      />
      {example && <span className="example-label">Beispiel</span>}
    </div>
  );
}
