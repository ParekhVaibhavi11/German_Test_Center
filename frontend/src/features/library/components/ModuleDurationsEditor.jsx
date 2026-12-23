import React from 'react';
import { Clock } from 'lucide-react';

export const MODULE_TIMING_FIELDS = [
  { key: 'listening', label: 'Listening (min)' },
  { key: 'reading', label: 'Reading (min)' },
  { key: 'grammar', label: 'Grammar (min)' },
  { key: 'writing', label: 'Writing (min)' },
];

/**
 * Parse config.json and module JSONs from browser-selected folder files
 * to prefill detected module timings (listening, reading, grammar, writing).
 */
export async function extractDurationsFromFiles(files = []) {
  const durations = {};
  const detectedModules = new Set();

  const readJson = async (file) => {
    try {
      const text = await file.text();
      return JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      return null;
    }
  };

  for (const file of files) {
    const rel = String(file.webkitRelativePath || file.name || '').replace(/\\/g, '/');
    const parts = rel.split('/').filter(Boolean);
    const subPath = parts.length > 1 ? parts.slice(1).join('/').toLowerCase() : rel.toLowerCase();

    if (subPath === 'config.json') {
      const cfg = await readJson(file);
      if (cfg?.durations && typeof cfg.durations === 'object') {
        for (const { key } of MODULE_TIMING_FIELDS) {
          const val = Number(cfg.durations[key]);
          if (Number.isFinite(val) && val > 0) {
            durations[key] = Math.round(val);
            detectedModules.add(key);
          }
        }
      }
      if (Array.isArray(cfg?.sections)) {
        cfg.sections.forEach((s) => {
          if (MODULE_TIMING_FIELDS.some((m) => m.key === s)) detectedModules.add(s);
        });
      }
    } else if (subPath === 'listening/questions.json') {
      detectedModules.add('listening');
      const data = await readJson(file);
      const val = Number(data?.durationMinutes);
      if (!durations.listening && Number.isFinite(val) && val > 0) {
        durations.listening = Math.round(val);
      }
    } else if (subPath === 'reading/questions.json') {
      detectedModules.add('reading');
      const data = await readJson(file);
      const val = Number(data?.durationMinutes);
      if (!durations.reading && Number.isFinite(val) && val > 0) {
        durations.reading = Math.round(val);
      }
    } else if (subPath === 'grammar/questions.json') {
      detectedModules.add('grammar');
      const data = await readJson(file);
      const val = Number(data?.durationMinutes);
      if (!durations.grammar && Number.isFinite(val) && val > 0) {
        durations.grammar = Math.round(val);
      }
    } else if (subPath === 'writing/tasks.json') {
      detectedModules.add('writing');
      const data = await readJson(file);
      const val = Number(data?.durationMinutes);
      if (!durations.writing && Number.isFinite(val) && val > 0) {
        durations.writing = Math.round(val);
      }
    }
  }

  return {
    durations,
    modules: Array.from(detectedModules),
  };
}

export function sumDurations(durations = {}, activeModules = null) {
  const keys = Array.isArray(activeModules) && activeModules.length > 0
    ? activeModules
    : MODULE_TIMING_FIELDS.map((m) => m.key);
  return keys.reduce((sum, k) => {
    const v = Number(durations[k]);
    return Number.isFinite(v) && v > 0 ? sum + v : sum;
  }, 0);
}

export default function ModuleDurationsEditor({
  durations = {},
  modules = null,
  onChange,
  title = 'Part timings (saved to paper JSON)',
  disabled = false,
}) {
  const visibleFields =
    Array.isArray(modules) && modules.length > 0
      ? MODULE_TIMING_FIELDS.filter((f) => modules.includes(f.key))
      : MODULE_TIMING_FIELDS;

  const totalMinutes = sumDurations(
    durations,
    visibleFields.map((f) => f.key)
  );

  const handleFieldChange = (key, rawVal) => {
    const next = { ...durations };
    if (rawVal === '') {
      delete next[key];
    } else {
      const num = Math.max(1, Math.min(240, Math.round(Number(rawVal) || 0)));
      next[key] = num;
    }
    onChange(next);
  };

  return (
    <div
      style={{
        padding: '10px 12px',
        borderRadius: 10,
        border: '1px solid var(--border-subtle)',
        background: 'var(--bg-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          fontSize: '0.8rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Clock size={14} />
          {title}
        </span>
        {totalMinutes > 0 && (
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            Total: {totalMinutes} min
          </span>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.min(visibleFields.length, 4)}, minmax(0, 1fr))`,
          gap: 8,
        }}
      >
        {visibleFields.map(({ key, label }) => (
          <label
            key={key}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              fontSize: '0.76rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              minWidth: 0,
            }}
          >
            {label}
            <input
              type="number"
              min={1}
              max={240}
              disabled={disabled}
              className="portal-input"
              style={{ width: '100%', boxSizing: 'border-box', padding: '6px 8px' }}
              placeholder="—"
              value={durations[key] ?? ''}
              onChange={(e) => handleFieldChange(key, e.target.value)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
