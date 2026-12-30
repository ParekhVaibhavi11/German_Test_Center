import React from 'react';
import { BookOpen, GripVertical, ListChecks } from 'lucide-react';
import './reading.css';

const min = 32;
const max = 64;

export function ReadingDivider({
  width,
  onChange,
  controls = 'reading-passage',
  label = 'Passage width',
}) {
  const resize = (value) => onChange(Math.max(min, Math.min(max, Math.round(value))));
  const move = (event) => {
    const divider = event.currentTarget;
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const bounds = divider.parentElement.getBoundingClientRect();
    resize((100 * (event.clientX - bounds.left - divider.offsetWidth / 2)) / bounds.width);
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-controls={controls}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      aria-valuetext={width + '%'}
      className="reading-divider"
      title="Drag or use arrow keys to resize. Double-click to reset."
      onPointerDown={(event) => {
        if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={move}
      onDoubleClick={() => onChange(48)}
      onKeyDown={(event) => {
        const next = {
          ArrowLeft: width - 2,
          ArrowRight: width + 2,
          Home: min,
          End: max,
          Enter: 48,
        }[event.key];
        if (typeof next !== 'number') return;
        event.preventDefault();
        resize(next);
      }}
    >
      <GripVertical size={18} aria-hidden="true" />
    </div>
  );
}

export function ReadingLinks({ moduleName = 'Reading' }) {
  function jump(id) {
    const panel = document.getElementById(id);
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }
  return (
    <nav className="reading-links" aria-label={`${moduleName} navigation`}>
      <button type="button" onClick={() => jump('reading-passage')}>
        <BookOpen size={16} />
        Passage
      </button>
      <button type="button" onClick={() => jump('reading-questions')}>
        <ListChecks size={16} />
        Questions
      </button>
    </nav>
  );
}
