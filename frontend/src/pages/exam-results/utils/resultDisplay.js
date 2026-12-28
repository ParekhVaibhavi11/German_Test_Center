import { matchesGermanSearch } from '../../../utils/searchNormalize.js';

export const bandOrDash = (band) => {
  if (band === null || band === undefined || band === '') return '—';
  const num = Number(band);
  return Number.isFinite(num) ? num.toFixed(1) : String(band);
};

// What a student sees on their own session card. Staff get cohort counts instead.
export const OWN_STATUS = {
  submitted: { key: 'submitted', label: 'Completed' },
  in_progress: { key: 'progress', label: 'In progress' },
  absent: { key: 'absent', label: 'Not attempted' },
};

export const matches = (text, query) => matchesGermanSearch(text, query);
