import React from 'react';
import { ModulePicker } from './ModulePicker.jsx';

export function PaperCard({ paper, busy, onStart }) {
  return (
    <article className="practice-tile">
      <div className="practice-tile-header">
        <div className="practice-tile-titles">
          <p className="practice-tile-eyebrow">
            {paper.level} · {paper.category_name || 'Worksheet'}
          </p>
          <h3>{paper.name || paper.id}</h3>
        </div>
      </div>
      <ModulePicker paper={paper} busy={busy} onStart={onStart} />
    </article>
  );
}
