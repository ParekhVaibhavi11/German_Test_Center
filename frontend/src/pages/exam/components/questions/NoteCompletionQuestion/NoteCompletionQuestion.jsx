import React from 'react';
import { stripLeadingNumber } from '../../../../../utils/formatters.js';
import { NO_INFORMATION_VALUE } from '../../../../../constants/constants.js';
import { FlagButton } from '../shared/FlagButton.jsx';

export function NoteCompletionQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const raw = answers[block.q];
  const noInfo = raw === NO_INFORMATION_VALUE;
  const value = noInfo ? '' : raw || '';

  return (
    <div className="question-card" id={`q-${block.q}`}>
      <p>
        <strong>{block.q}.</strong> {stripLeadingNumber(block.prompt)}
        <FlagButton q={block.q} />
      </p>
      <input
        type="text"
        className="text-input-answer"
        value={value}
        onChange={(event) => setAnswer(block.q, event.target.value)}
        placeholder={block.field || ''}
        autoComplete="off"
        disabled={noInfo}
      />
      {block.allowNoInformation && (
        <label className="note-completion-no-info">
          <input
            type="checkbox"
            checked={noInfo}
            onChange={(event) =>
              setAnswer(block.q, event.target.checked ? NO_INFORMATION_VALUE : '')
            }
          />
          <span>Keine Information</span>
        </label>
      )}
    </div>
  );
}
