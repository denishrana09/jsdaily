/** Fills a calendar leaf from a '2026-12-15' key. */
export function leafHtml(key) {
  const date = new Date(`${key}T12:00`);
  return `<b>${date.toLocaleDateString('en', { month: 'short' })}</b><span>${date.getDate()}</span>`;
}

export const longDate = (key) =>
  new Date(`${key}T12:00`).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
