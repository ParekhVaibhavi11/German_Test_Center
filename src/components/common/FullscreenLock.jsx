import React from 'react';
import { enterFullscreen } from '../../utils/fullscreen';

export function FullscreenLock() {
  return (
    <div className="fullscreen-lock-overlay">
      <div className="fullscreen-lock-card">
        <h2>Full-Screen Required</h2>
        <p>You have exited full-screen mode. The test is locked until you return to full-screen.</p>
        <button className="primary-button" onClick={enterFullscreen}>Return to Full-Screen</button>
      </div>
    </div>
  );
}
