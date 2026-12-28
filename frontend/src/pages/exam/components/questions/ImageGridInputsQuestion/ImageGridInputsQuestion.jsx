import React from 'react';
import { FlagButton } from '../shared/FlagButton.jsx';

export function ImageGridInputsQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const items = block.items || [];
  return (
    <div className="image-grid-inputs-container">
      <div
        className="image-grid-inputs-row"
        style={block.columns ? { gridTemplateColumns: `repeat(${block.columns}, 1fr)` } : undefined}
      >
        {block.example && (
          <div className="image-grid-input-card example-card">
            {block.example.badge && (
              <span className="image-grid-badge-top">{block.example.badge}</span>
            )}
            {block.example.image && (
              <div className="image-grid-thumb-box">
                <img
                  src={block.example.image}
                  alt={block.example.prompt || 'Beispiel'}
                  draggable="false"
                />
              </div>
            )}
            <div className="image-grid-input-control">
              <span
                className="example-lock-tag"
                style={{
                  display: 'inline-block',
                  padding: '2px 8px',
                  fontSize: '13px',
                  background: 'var(--color-bg-secondary, #e2e8f0)',
                  borderRadius: '4px',
                  fontWeight: 600,
                }}
              >
                {block.example.answer || block.example.prompt}
              </span>
            </div>
          </div>
        )}
        {items.map((item) => {
          const promptParts = (item.prompt || '').split('______');
          const prefix = promptParts[0] || '';
          const suffix = promptParts[1] || '';
          return (
            <div className="image-grid-input-card" key={item.q} id={`q-${item.q}`}>
              <FlagButton q={item.q} />
              {item.badge && <span className="image-grid-badge-top">{item.badge}</span>}
              {item.image && (
                <div className="image-grid-thumb-box">
                  <img
                    src={item.image}
                    alt={item.prompt || `Bild ${item.badge || item.q}`}
                    draggable="false"
                  />
                </div>
              )}
              <div className="image-grid-input-control">
                {prefix && <span className="image-grid-prefix">{prefix}</span>}
                <input
                  type="text"
                  className="text-input-answer image-grid-input"
                  value={answers[item.q] || ''}
                  onChange={(e) => setAnswer(item.q, e.target.value)}
                  placeholder="..."
                  autoComplete="off"
                />
                {suffix && <span className="image-grid-suffix">{suffix}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
