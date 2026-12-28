import React, { useState } from 'react';
import { FlagButton } from '../shared/FlagButton.jsx';

export function MatchingQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const [picked, setPicked] = useState(null);
  const [dragTarget, setDragTarget] = useState(null);
  const exampleAnswer = block.example?.answerId;
  const rightById = Object.fromEntries(block.rightItems.map((item) => [item.id, item]));
  const valueFor = (q) =>
    typeof answers[q] === 'string' && rightById[answers[q]] ? answers[q] : '';
  const assignedTo = {};
  block.leftItems.forEach((item) => {
    if (valueFor(item.q)) assignedTo[valueFor(item.q)] = item.q;
  });

  const place = (q, rightId) => {
    setPicked(null);
    setDragTarget(null);
    if (!rightById[rightId] || rightId === exampleAnswer) return;
    const previousQ = assignedTo[rightId];
    if (previousQ && previousQ !== q) setAnswer(previousQ, '');
    setAnswer(q, rightId);
  };
  const unplace = (rightId) => {
    setDragTarget(null);
    if (assignedTo[rightId]) setAnswer(assignedTo[rightId], '');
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
  const startDrag = (rightId) => (event) => {
    event.dataTransfer.setData('text/plain', rightId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const renderCard = (rightId, { draggable = false, locked = false } = {}) => (
    <div
      className={`matching-answer ${locked ? 'locked' : ''} ${picked === rightId ? 'picked' : ''}`}
      draggable={draggable}
      onDragStart={draggable ? startDrag(rightId) : undefined}
    >
      <span className="choice-key">{rightId}</span>
      <span>{rightById[rightId]?.text}</span>
    </div>
  );

  return (
    <div className="question-card matching-card">
      <p>
        <strong>{block.title}</strong>
      </p>
      <p className="matching-hint">
        Drag an answer onto a question, or click an answer and then click a question.
      </p>
      <div className="matching-layout">
        <div className="matching-questions">
          {block.example && (
            <div className="matching-row example-row">
              <p>
                <strong>Beispiel</strong> {block.example.text}
              </p>
              <div className="matching-slot filled">
                {renderCard(block.example.answerId, { locked: true })}
              </div>
            </div>
          )}
          {block.leftItems.map((item) => {
            const value = valueFor(item.q);
            return (
              <div className="matching-row" id={`q-${item.q}`} key={item.id}>
                <p>
                  <strong>{item.q}.</strong> {item.text}
                  <FlagButton q={item.q} />
                </p>
                <div
                  className={`matching-slot ${value ? 'filled' : ''} ${dragTarget === item.q ? 'drag-over' : ''} ${picked ? 'awaiting' : ''}`}
                  onClick={() => picked && place(item.q, picked)}
                  {...dropHandlers(item.q, (rightId) => place(item.q, rightId))}
                >
                  {value ? (
                    <>
                      {renderCard(value, { draggable: true })}
                      <button
                        type="button"
                        className="matching-clear"
                        aria-label="Remove answer"
                        onClick={(event) => {
                          event.stopPropagation();
                          setAnswer(item.q, '');
                        }}
                      >
                        ×
                      </button>
                    </>
                  ) : (
                    <span className="matching-placeholder">Drop answer here</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div
          className={`matching-pool ${dragTarget === 'pool' ? 'drag-over' : ''}`}
          {...dropHandlers('pool', unplace)}
        >
          {block.rightItems.map((item) => {
            const isExample = item.id === exampleAnswer;
            const used = isExample || Boolean(assignedTo[item.id]);
            return (
              <div
                key={item.id}
                className={`matching-pool-item ${used ? 'used' : ''}`}
                onClick={() =>
                  !used && setPicked((current) => (current === item.id ? null : item.id))
                }
              >
                {renderCard(item.id, { draggable: !used, locked: used })}
                {isExample && <span className="matching-tag">Beispiel</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
