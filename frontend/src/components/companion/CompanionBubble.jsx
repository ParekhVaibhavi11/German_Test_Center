import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cloudPath } from './companionDrawing.js';
import { headline } from './companionMood.js';

const OPEN_FOR = 12000;
const EDGE = 20; // Room for the puffs, which reach outside the box.
const GAP = 34; // Room for the two small puffs between him and the cloud.

function Bubble({ message, speakerRef, onAction, onClose }) {
  const ref = useRef(null);
  const cloudRef = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  // It waits while the pointer or the keyboard is on it, so nobody loses it mid-sentence.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const waiting = hovered || focused;
  const { title, text } = headline(message);

  useLayoutEffect(() => {
    // Above him, kept on screen, with the small puffs rising from him.
    const place = () => {
      const { style, offsetWidth, offsetHeight } = ref.current;
      cloudRef.current.setAttribute('d', cloudPath(offsetWidth, offsetHeight));
      const speaker = speakerRef.current.getBoundingClientRect();
      const middle = speaker.left + speaker.width / 2;
      const right = document.documentElement.clientWidth - offsetWidth - EDGE;
      const left = Math.max(EDGE, Math.min(middle - offsetWidth / 2, right));
      style.left = `${left}px`;
      style.bottom = `${window.innerHeight - speaker.top + GAP}px`;
      const tail = Math.max(20, Math.min(middle - left, offsetWidth - 20));
      style.setProperty('--tail', `${tail}px`);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [message, onAction, speakerRef]);

  useEffect(() => {
    if (waiting) return undefined;
    const timer = setTimeout(() => close.current(), OPEN_FOR);
    return () => clearTimeout(timer);
  }, [message, waiting]);

  return (
    <div
      ref={ref}
      className="companion-bubble"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <svg className="companion-bubble-cloud" aria-hidden="true" focusable="false">
        <path ref={cloudRef} />
      </svg>
      <span className="companion-bubble-puffs" aria-hidden="true" />
      <div className="companion-bubble-line">
        <p className="companion-bubble-title">{title}</p>
        <button
          type="button"
          className="companion-bubble-close"
          aria-label="Close Drizzle’s message"
          onClick={onClose}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {text && <p className="companion-bubble-text">{text}</p>}
      {onAction && (
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            onClose();
            onAction();
          }}
        >
          {message.label ?? 'Practise now'}
        </button>
      )}
    </div>
  );
}

// The status region is always there, so screen readers announce what appears inside it.
export default function CompanionBubble(props) {
  return <div role="status">{props.message && <Bubble {...props} />}</div>;
}
