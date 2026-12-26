import React from 'react';
import { Play } from 'lucide-react';
import { formatTime } from '../../../../utils/time.js';

export function ReadingTimeBanner({ secondsLeft, onSkip }) {
  return (
    <div className="audio-bar reading-time-bar">
      <div>
        <strong>Reading time · {formatTime(secondsLeft)}</strong>
        <p>Read the questions now. The audio starts automatically when the countdown ends.</p>
      </div>
      <button className="secondary-button" onClick={onSkip}>
        <Play size={17} /> Start audio now
      </button>
    </div>
  );
}
