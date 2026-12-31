export const LIBRARY_PAGE_SIZE = 25;

export function pageOfTests(rows, requestedPage) {
  const pages = Math.max(1, Math.ceil(rows.length / LIBRARY_PAGE_SIZE));
  const page = Math.max(1, Math.min(requestedPage, pages));
  const start = (page - 1) * LIBRARY_PAGE_SIZE;
  return {
    page,
    pages,
    total: rows.length,
    from: rows.length ? start + 1 : 0,
    to: Math.min(start + LIBRARY_PAGE_SIZE, rows.length),
    rows: rows.slice(start, start + LIBRARY_PAGE_SIZE),
  };
}

export function checksOf(validation) {
  const errors = Array.isArray(validation?.errors) ? validation.errors : [];
  const warnings = Array.isArray(validation?.warnings) ? validation.warnings : [];
  if (errors.length || validation?.passed === false)
    return { key: 'error', label: 'Issues', errors, warnings };
  if (validation?.passed !== true)
    return { key: 'unchecked', label: 'Unchecked', errors, warnings };
  return {
    key: warnings.length ? 'warning' : 'passed',
    label: warnings.length ? 'Warnings' : 'Passed',
    errors,
    warnings,
  };
}

export function dateLabel(value, full = false) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return 'Unavailable';
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(full ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}

export function hasListeningModule(paper) {
  if (typeof paper?.has_listening === 'boolean') return paper.has_listening;
  const mods = paper?.validation?.modules;
  if (Array.isArray(mods)) return mods.includes('listening');
  if (mods && typeof mods === 'object' && Object.keys(mods).length > 0) {
    return Object.prototype.hasOwnProperty.call(mods, 'listening');
  }
  return true;
}

export function audioLabel(seconds, hasListening = true) {
  if (hasListening === false) return 'Not applicable';
  // Legacy packages can contain an unmeasured zero; configured listening time is different.
  if (!Number.isFinite(Number(seconds)) || Number(seconds) <= 0) return 'Unavailable';
  const value = Math.round(Number(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

export const moduleLabel = (name) =>
  ({ listening: 'Listening', reading: 'Reading', writing: 'Writing', grammar: 'Grammar' })[name] ||
  name;
