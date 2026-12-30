import React from 'react';
import { Headphones, PlayCircle } from 'lucide-react';

export function ListeningStartOverlay({ title, readingSeconds, onStart }) {
  return (
    <div
      className="listening-start-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Listening audio notice"
    >
      <div className="listening-start-card">
        <span className="listening-start-icon" aria-hidden="true">
          <Headphones size={46} strokeWidth={1.9} />
        </span>
        <h2>{title || 'Listening'}</h2>
        <p className="listening-start-copy">
          You will be listening to an audio clip during this test. You will not be permitted to
          pause or rewind the audio while answering the questions.
        </p>
        <p className="listening-start-prompt">
          {readingSeconds
            ? `Press Play to read the questions. Audio starts automatically after ${readingSeconds} seconds.`
            : 'To continue, click Play.'}
        </p>
        <button autoFocus type="button" className="listening-start-play-btn" onClick={onStart}>
          <PlayCircle size={17} />
          Play
        </button>
      </div>
    </div>
  );
}
