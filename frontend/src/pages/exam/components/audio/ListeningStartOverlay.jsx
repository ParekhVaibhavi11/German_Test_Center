import React from 'react';
import { Headphones, Play } from 'lucide-react';

export function ListeningStartOverlay({ onStart }) {
  return (
    <div className="listening-start-overlay">
      <div className="listening-start-card">
        <span className="listening-start-icon">
          <Headphones size={26} />
        </span>
        <h2>Listening Test</h2>
        <p>Click play to start your listening.</p>
        <button className="primary-button" onClick={onStart}>
          <Play size={18} /> Play
        </button>
        <small>
          You will get reading time before each audio. Once an audio starts it cannot be paused.
        </small>
      </div>
    </div>
  );
}
