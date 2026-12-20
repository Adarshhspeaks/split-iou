export function formatINR(value) {
  const num = Number(value) || 0;
  const fixed = Number(num.toFixed(2));
  return `₹${fixed}`;
}

export function isOlderThan7Days(ts) {
  if (!ts) return false;
  const ms = ts.toMillis ? ts.toMillis() : new Date(ts).getTime();
  return Date.now() - ms > 7 * 24 * 60 * 60 * 1000;
}

export function formatDate(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
