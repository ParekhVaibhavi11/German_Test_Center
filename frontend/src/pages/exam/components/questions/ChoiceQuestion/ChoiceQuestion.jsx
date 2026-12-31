import React from 'react';
import { stripLeadingNumber } from '../../../../../utils/formatters.js';
import { FlagButton } from '../shared/FlagButton.jsx';

function formatChoiceLabel(key, text) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (trimmed) return text;
  const k = String(key || '').trim();
  if (['richtig', 'falsch', 'ja', 'nein'].includes(k.toLowerCase())) {
    return k.charAt(0).toUpperCase() + k.slice(1).toLowerCase();
  }
  return k;
}

export function ChoiceQuestion({ block, answers = {}, setAnswer = () => {}, example = false }) {
  const selected = example ? block.answer : answers[block.q] || '';
  return (
    <div
      className={`question-card ${example ? 'example-card' : ''}`}
      id={example ? undefined : `q-${block.q}`}
    >
      <p>
        <strong>{example ? 'Beispiel 0' : `${block.q}.`}</strong> {stripLeadingNumber(block.prompt)}
        {!example && <FlagButton q={block.q} />}
      </p>
      <div className="choice-grid german-choice-grid">
        {Object.entries(block.options).map(([key, text]) => {
          const label = formatChoiceLabel(key, text);
          return (
            <label key={key} className={selected === key ? 'choice selected' : 'choice'}>
              <input
                type="radio"
                name={`${example ? 'example' : 'q'}-${block.q ?? block.prompt}`}
                value={key}
                checked={selected === key}
                disabled={example}
                onChange={(event) => setAnswer(block.q, event.target.value)}
              />
              {key !== label && !['richtig', 'falsch', 'ja', 'nein'].includes(key.toLowerCase()) && (
                <span className="choice-key">{key}</span>
              )}
              <span>{label}</span>
            </label>
          );
        })}
      </div>
      {example && <span className="example-label">Beispiel</span>}
    </div>
  );
}
