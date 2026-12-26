import React, { useRef, useState, useEffect } from 'react';
import { formatTime } from '../../../../utils/time.js';
import { Headphones } from 'lucide-react';

export function RestrictedAudioPlayer({
  src,
  started = false,
  onDuration = () => {},
  onEnded = () => {},
  finished = false,
}) {
  const audioRef = useRef(null);
  const maxAllowedTime = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!started) return;
    const audio = audioRef.current;
    audio?.play().catch(() => {});
  }, [started]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.currentTime > maxAllowedTime.current + 1.2) {
      audio.currentTime = maxAllowedTime.current;
      return;
    }
    maxAllowedTime.current = Math.max(maxAllowedTime.current, audio.currentTime);
    setElapsed(audio.currentTime);
  };

  const preventPause = () => {
    const audio = audioRef.current;
    if (!audio || !started || audio.ended) return;
    audio.play().catch(() => {});
  };

  return (
    <div className="audio-bar restricted-audio">
      <span className="audio-icon" aria-hidden="true">
        <Headphones size={22} />
      </span>
      <div className="audio-info">
        <strong>Listening audio</strong>
        <p>The audio plays automatically and cannot be paused, rewound or downloaded.</p>
      </div>
      <div className="audio-controls">
        <span className="audio-status">
          {finished ? 'Already played' : started ? '🔊 Playing' : 'Waiting to start'} ·{' '}
          {formatTime(elapsed)} / {duration ? formatTime(duration) : '--:--'}
        </span>
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          controls={false}
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          onEnded={() => onEnded()}
          onLoadedMetadata={(event) => {
            const loadedDuration = event.currentTarget.duration || 0;
            setDuration(loadedDuration);
            if (loadedDuration > 0) onDuration(loadedDuration);
          }}
          onTimeUpdate={handleTimeUpdate}
          onSeeking={() => {
            const audio = audioRef.current;
            if (audio) audio.currentTime = maxAllowedTime.current;
          }}
          onPause={preventPause}
          onContextMenu={(event) => event.preventDefault()}
        />
      </div>
    </div>
  );
}
