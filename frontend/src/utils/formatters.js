export function stripLeadingNumber(text) {
  return String(text || '').replace(/^\d+[\.\)]\s*/, '').trim();
}

export function formatRelativeActivity(value) {
  if (!value) return 'No activity yet';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return 'No activity yet';
  const days = Math.floor((Date.now() - parsed) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(value).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
