import React, { useState } from 'react';
import { FlagButton } from '../shared/FlagButton.jsx';

export function DialogueWordBankQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const wordBank = block.wordBank || [];
  const lines = block.lines || [];
  const [picked, setPicked] = useState(null);
  const [dragTarget, setDragTarget] = useState(null);
  const valueFor = (q) => (wordBank.includes(answers[q]) ? answers[q] : '');
  const assignedTo = {};
  lines.forEach((line) => {
    if (line.q && valueFor(line.q)) assignedTo[valueFor(line.q)] = line.q;
  });

  const place = (q, word) => {
    setPicked(null);
    setDragTarget(null);
    if (!wordBank.includes(word)) return;
    const previousQ = assignedTo[word];
    if (previousQ && previousQ !== q) setAnswer(previousQ, '');
    setAnswer(q, word);
  };
  const unplace = (word) => {
    setDragTarget(null);
    if (assignedTo[word]) setAnswer(assignedTo[word], '');
  };
  const dropHandlers = (target, onDrop) => ({
    onDragOver: (event) => {
      event.preventDefault();
      setDragTarget(target);
    },
    onDragLeave: () => setDragTarget((current) => (current === target ? null : current)),
    onDrop: (event) => {
      event.preventDefault();
      onDrop(event.dataTransfer.getData('text/plain'));
    },
  });
  const startDrag = (word) => (event) => {
    event.dataTransfer.setData('text/plain', word);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="question-card dialogue-wordbank-card">
      <div className="dragdrop-notice">
        <strong>Drag and drop</strong>
        <span>
          You have to answer by dragging each word from the Wortschatz into the correct gap. (You
          can also click a word, then click a gap.)
        </span>
      </div>
      <div
        className={`wordbank-header ${dragTarget === 'bank' ? 'drag-over' : ''}`}
        {...dropHandlers('bank', unplace)}
      >
        <span className="wordbank-label">Wortschatz</span>
        <div className="wordbank-chips">
          {wordBank.map((word) => {
            const used = Boolean(assignedTo[word]);
            return (
              <span
                key={word}
                className={`wordbank-chip ${used ? 'used' : ''} ${picked === word ? 'picked' : ''}`}
                draggable={!used}
                onDragStart={used ? undefined : startDrag(word)}
                onClick={() => !used && setPicked((current) => (current === word ? null : word))}
              >
                {word}
              </span>
            );
          })}
        </div>
      </div>

      <div className="dialogue-fill-list">
        {lines.map((line, idx) => {
          if (!line.q) {
            return (
              <div className="dialogue-fill-row dialogue-fill-row-plain" key={`plain-${idx}`}>
                <span className="dialogue-fill-speaker">{line.speaker}:</span>
                <span className="dialogue-fill-sentence">{line.text}</span>
              </div>
            );
          }
          const value = valueFor(line.q);
          return (
            <div className="dialogue-fill-row" key={line.q} id={`q-${line.q}`}>
              <FlagButton q={line.q} />
              <span className="dialogue-fill-speaker">{line.speaker}:</span>
              <span className="dialogue-fill-sentence">
                {line.before}
                <span
                  className={`dialogue-fill-slot ${value ? 'filled' : ''} ${dragTarget === line.q ? 'drag-over' : ''} ${picked ? 'awaiting' : ''}`}
                  aria-label={`Frage ${line.q}`}
                  onClick={() => picked && place(line.q, picked)}
                  {...dropHandlers(line.q, (word) => place(line.q, word))}
                >
                  {value ? (
                    <>
                      <span className="dialogue-fill-word" draggable onDragStart={startDrag(value)}>
                        {value}
                      </span>
                      <button
                        type="button"
                        className="dialogue-fill-clear"
                        aria-label="Remove word"
                        onClick={(event) => {
                          event.stopPropagation();
                          setAnswer(line.q, '');
                        }}
                      >
                        ×
                      </button>
                    </>
                  ) : (
                    <span className="dialogue-fill-placeholder">______</span>
                  )}
                </span>
                {line.after}
              </span>
              <span className="dialogue-fill-qnum">({line.q})</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
