export function stripLeadingNumber(text) {
  return String(text || '').replace(/^\d+[\.\)]\s*/, '').trim();
}
