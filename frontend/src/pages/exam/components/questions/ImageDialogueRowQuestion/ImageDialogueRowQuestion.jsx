import React from 'react';
import { FlagButton } from '../shared/FlagButton.jsx';

export function ImageDialogueRowQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const rows = block.rows || [];
  return (
    <div className="image-dialogue-rows-container">
      {rows.map((row) => (
        <div className="image-dialogue-row-card" key={row.id || row.label}>
          <div className="image-dialogue-badge-col">
            {row.image && (
              <img
                src={row.image}
                alt={row.label ? `Bild ${row.label}` : 'Illustration'}
                className="image-dialogue-thumb"
                draggable="false"
              />
            )}
            {row.label && <span className="image-dialogue-badge-num">{row.label}</span>}
          </div>
          <div className="image-dialogue-content-col">
            {(row.lines || []).map((line, lIdx) => {
              if (line.q == null) {
                return (
                  <div className="image-dialogue-plain-line" key={lIdx}>
                    {line.text}
                  </div>
                );
              }
              const parts = (line.text || '').split('______');
              const before = parts[0] || '';
              const after = parts[1] || '';
              return (
                <div className="image-dialogue-input-line" key={line.q} id={`q-${line.q}`}>
                  <span className="image-dialogue-qnum">{line.q}.</span>
                  <FlagButton q={line.q} />
                  {before && <span className="image-dialogue-text-before">{before}</span>}
                  <input
                    type="text"
                    className="text-input-answer inline-gap-input"
                    value={answers[line.q] || ''}
                    onChange={(e) => setAnswer(line.q, e.target.value)}
                    placeholder="..."
                    autoComplete="off"
                  />
                  {after && <span className="image-dialogue-text-after">{after}</span>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
