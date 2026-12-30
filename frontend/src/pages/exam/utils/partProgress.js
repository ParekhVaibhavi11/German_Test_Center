import { blockSlots } from '../../../utils/paperSlots.js';

export function hasResponse(value) {
  if (value && typeof value === 'object') return Object.values(value).some(hasResponse);
  return String(value ?? '').trim().length > 0;
}

export function partNumbers(section) {
  const ids = (section.blocks || []).flatMap(blockSlots).map((slot) => Number(slot.q));
  return [...new Set(ids.filter(Number.isFinite))].sort((a, b) => a - b);
}

export function questionRange(numbers) {
  const ranges = [];
  for (const n of numbers) {
    const last = ranges.at(-1);
    if (last && last.end + 1 === n) last.end = n;
    else ranges.push({ start: n, end: n });
  }
  return ranges.map(({ start, end }) => (start === end ? start : `${start}–${end}`)).join(', ');
}
