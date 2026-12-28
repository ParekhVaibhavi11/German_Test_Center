import React from 'react';
import { stripLeadingNumber } from '../../../../../utils/formatters.js';
import { FlagButton } from '../shared/FlagButton.jsx';

export function MultiTextInputQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const fields = block.fields || [];
  const existing = answers[block.q];
  const values = Array.isArray(existing)
    ? existing
    : existing && typeof existing === 'object'
      ? fields.map((field) => existing[field.id] || '')
      : String(existing || '')
          .split('|')
          .map((value) => value.trim());

  const updateField = (index, value) => {
    const next = fields.map((_, fieldIndex) => values[fieldIndex] || '');
    next[index] = value;
    setAnswer(block.q, next.join(block.answerJoiner || ' | '));
  };

  return (
    <div className="question-card" id={`q-${block.q}`}>
      <p>
        <strong>{block.q}.</strong> {stripLeadingNumber(block.prompt)}
        <FlagButton q={block.q} />
      </p>
      <div className="multi-text-inputs">
        {fields.map((field, index) => (
          <div className="multi-text-field" key={field.id || index}>
            <span className="multi-text-field-label">
              {field.placeholder || `${index + 1}. Lücke`}
            </span>
            {Array.isArray(field.choices) && field.choices.length > 0 ? (
              <div className="choice-grid multi-text-choice-grid">
                {field.choices.map((choice) => (
                  <label
                    key={choice}
                    className={values[index] === choice ? 'choice selected' : 'choice'}
                  >
                    <input
                      type="radio"
                      name={`q-${block.q}-${field.id || index}`}
                      value={choice}
                      checked={values[index] === choice}
                      onChange={() => updateField(index, choice)}
                    />
                    <span>{choice}</span>
                  </label>
                ))}
              </div>
            ) : (
              <input
                type="text"
                className="text-input-answer"
                value={values[index] || ''}
                onChange={(event) => updateField(index, event.target.value)}
                placeholder={field.placeholder || ''}
                autoComplete="off"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
