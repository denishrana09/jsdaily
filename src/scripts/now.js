// The current time. On localhost, ?date=2027-01-03 (or ?date=2027-01-03T23:59:50)
// pretends it is another day, for trying puzzles before they come out.

const asked = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? new URLSearchParams(location.search).get('date')
  : null;
const start = asked ? new Date(asked.includes('T') ? asked : `${asked}T12:00`) : null;
const shift = start && !Number.isNaN(start.getTime()) ? start - Date.now() : 0;

export const now = () => new Date(Date.now() + shift);

/** Keeps ?date= on links while it is in use. */
export const link = (href) =>
  shift ? `${href}${href.includes('?') ? '&' : '?'}date=${encodeURIComponent(asked)}` : href;
