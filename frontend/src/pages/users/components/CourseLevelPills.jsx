import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';

export const COURSE_LEVEL_OPTIONS = ['A1', 'A2', 'B1'];

export function normalizeCourseLevels(levels) {
  if (!Array.isArray(levels)) return [];
  const upper = levels.map((l) => String(l || '').trim().toUpperCase()).filter(Boolean);
  return COURSE_LEVEL_OPTIONS.filter((lvl) => upper.includes(lvl));
}

export function extractUserCourseLevels(user) {
  if (Array.isArray(user?.course_levels) && user.course_levels.length > 0) {
    return normalizeCourseLevels(user.course_levels);
  }
  if (user?.course_level) {
    return normalizeCourseLevels([user.course_level]);
  }
  return [];
}

export function formatCourseLevelsLabel(levels) {
  const normalized = normalizeCourseLevels(levels);
  return normalized.length > 0 ? normalized.join(', ') : 'Use Batch Level';
}

export function extractBatchCourseLevels(batches = []) {
  const collected = [];
  for (const b of batches) {
    if (!b) continue;
    if (Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0) {
      collected.push(...b.enabled_levels);
    } else if (b.level) {
      collected.push(b.level);
    }
  }
  return normalizeCourseLevels(collected);
}

export function detectCoursePriorityConflict(studentLevels, batches = []) {
  const normalizedStudent = normalizeCourseLevels(studentLevels);
  const normalizedBatch = extractBatchCourseLevels(batches);
  const hasConflict =
    normalizedStudent.length > 0 &&
    normalizedBatch.length > 0 &&
    JSON.stringify(normalizedStudent) !== JSON.stringify(normalizedBatch);
  return {
    hasConflict,
    studentLevels: normalizedStudent,
    batchLevels: normalizedBatch,
  };
}

export function CoursePriorityConflictCard({
  studentLevels = [],
  batchLevels = [],
  priority,
  onChange,
  subjectLabel = 'this student',
}) {
  return (
    <div
      style={{
        marginTop: 12,
        padding: 12,
        borderRadius: 10,
        border: '1px solid #f59e0b',
        background: 'rgba(245, 158, 11, 0.08)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontWeight: 600,
          fontSize: '0.84rem',
          color: 'var(--text-primary, #0f172a)',
          marginBottom: 6,
        }}
      >
        <AlertTriangle size={15} color="#d97706" />
        Course Level Conflict Detected
      </div>
      <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: 'var(--text-muted, #475569)' }}>
        {subjectLabel} has individual course(s) <strong>{studentLevels.join(', ')}</strong>, while
        assigned batch(es) cover <strong>{batchLevels.join(', ')}</strong>. Choose which priority
        to apply:
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          <input
            type="radio"
            name="course-priority-choice"
            checked={priority === 'student'}
            onChange={() => onChange('student')}
            style={{ marginTop: 3 }}
          />
          <span>
            <strong>Student Priority</strong> — Keep <strong>{studentLevels.join(', ')}</strong>{' '}
            (student sees material for {studentLevels.join(', ')}).
          </span>
        </label>
        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          <input
            type="radio"
            name="course-priority-choice"
            checked={priority === 'batch'}
            onChange={() => onChange('batch')}
            style={{ marginTop: 3 }}
          />
          <span>
            <strong>Batch Priority</strong> — Clear student override and use batch levels (
            <strong>{batchLevels.join(', ')}</strong>).
          </span>
        </label>
      </div>
    </div>
  );
}

export default function CourseLevelPills({
  value = [],
  onChange,
  levels = COURSE_LEVEL_OPTIONS,
  showBatchFallbackHint = true,
}) {
  const selected = normalizeCourseLevels(value);

  const toggleLevel = (lvl) => {
    const exists = selected.includes(lvl);
    const next = exists
      ? selected.filter((item) => item !== lvl)
      : normalizeCourseLevels([...selected, lvl]);
    onChange?.(next);
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
        {levels.map((lvl) => {
          const active = selected.includes(lvl);
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => toggleLevel(lvl)}
              className={`portal-chip ${active ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              aria-pressed={active}
            >
              {active && <Check size={13} />}
              {lvl}
            </button>
          );
        })}
      </div>
      {showBatchFallbackHint && (
        <div
          style={{
            marginTop: 6,
            fontSize: '0.75rem',
            color: 'var(--text-muted, #64748b)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>
            {selected.length === 0
              ? 'Using assigned batch levels'
              : `Selected: ${selected.join(', ')} (priority over batch)`}
          </span>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange?.([])}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--accent-blue, #4f46e5)',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Use Batch Level
            </button>
          )}
        </div>
      )}
    </div>
  );
}
