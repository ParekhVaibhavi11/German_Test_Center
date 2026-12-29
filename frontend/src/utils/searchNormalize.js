/**
 * German-language search normalization utility for frontend filtering.
 * Intentionally separate from exam answer evaluation (utils/answerText.js).
 */
export function normalizeGermanSearch(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .normalize('NFC')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '')
    .trim();
}

export function matchesGermanSearch(value, query) {
  const q = normalizeGermanSearch(query);
  if (!q) return true;
  return normalizeGermanSearch(value).includes(q);
}

export function matchesAnyGermanSearch(values, query) {
  const q = normalizeGermanSearch(query);
  if (!q) return true;
  return values.some((val) => normalizeGermanSearch(val).includes(q));
}
