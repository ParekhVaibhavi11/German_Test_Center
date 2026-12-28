import React from 'react';
import { FlagButton } from '../shared/FlagButton.jsx';

export function NoticeChoiceQuestion({
  block,
  answers = {},
  setAnswer = () => {},
  example = false,
}) {
  const selected = example ? block.answer : answers[block.q] || '';
  return (
    <div
      className={`question-card notice-question-card ${example ? 'example-card' : ''}`}
      id={example ? undefined : `q-${block.q}`}
    >
      <p className="notice-location">
        <strong>{example ? 'Beispiel 0' : `${block.q}.`}</strong> {block.location}
        {!example && <FlagButton q={block.q} />}
      </p>
      <div className="notice-card-german">
        <strong>{block.noticeTitle}</strong>
        <div>{block.notice}</div>
      </div>
      <p className="notice-statement">{block.prompt}</p>
      <div className="choice-grid german-choice-grid compact-choice-grid">
        {['richtig', 'falsch'].map((key) => (
          <label key={key} className={selected === key ? 'choice selected' : 'choice'}>
            <input
              type="radio"
              name={`${example ? 'example-notice' : 'q'}-${block.q ?? block.prompt}`}
              value={key}
              checked={selected === key}
              disabled={example}
              onChange={(event) => setAnswer(block.q, event.target.value)}
            />
            <span>{key}</span>
          </label>
        ))}
      </div>
      {example && <span className="example-label">Beispiel</span>}
    </div>
  );
}
