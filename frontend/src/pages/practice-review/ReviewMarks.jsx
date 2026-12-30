import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { formatMarks, markChange, reviewMarks } from './reviewMarks.js';

export default function ReviewMarks({ attempt, assessment, bundle, modules, active, version }) {
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const rows = modules.map(({ key, label }) => ({
    key,
    label,
    ...reviewMarks(attempt, assessment, bundle, key),
  }));
  const current = rows.find((row) => row.key === active);
  const saved = assessment?.revision?.id != null;
  const writing = active === 'writing';
  const original = (row) =>
    row.key === 'writing' && attempt.writing_score == null ? 'Pending' : formatMarks(row.original);
  const objective = rows.filter((row) => row.key !== 'writing');
  if (objective.length > 1) {
    rows.push({
      key: 'objective',
      label: 'Objective total',
      ...reviewMarks(attempt, assessment, bundle, 'objective'),
    });
  }

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!current) return null;
  return (
    <div className="review-marks" ref={container}>
      <button
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-controls={open ? 'review-marks-panel' : undefined}
        className="review-marks-toggle"
        onClick={() => setOpen(!open)}
        title="View marks by module"
      >
        <span data-selected={writing || version === 'original'}>
          {writing ? 'Writing' : 'Original'} <strong>{original(current)}</strong>
        </span>
        {!writing && (
          <span data-selected={version === 'revision'}>
            Revised <strong>{formatMarks(current.revised)}</strong>
          </span>
        )}
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && (
        <section
          className="review-marks-panel"
          id="review-marks-panel"
          aria-label="Marks by module"
        >
          <h2>Marks by module</h2>
          <table>
            <thead>
              <tr>
                <th>Module</th>
                <th>Original</th>
                <th>Revised</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} aria-current={row.key === active ? 'true' : undefined}>
                  <th scope="row">{row.label}</th>
                  <td>{original(row)}</td>
                  <td>{formatMarks(row.revised)}</td>
                  <td>{markChange(row) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {objective.length > 0 && (
            <p>
              {saved
                ? 'Revised marks reflect the last saved answers. Your official marks stay unchanged.'
                : 'Save or check a revision to see revised marks. Your official marks stay unchanged.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
