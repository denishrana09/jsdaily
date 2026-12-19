// Which puzzle is today's. Days are calendar days on the player's own clock.
//
// A day is handled as a whole number ("serial"): days since 1970-01-01, read
// from the local year, month and date. Subtracting two timestamps and dividing
// by 24 hours would be wrong twice a year, when a local day has 23 or 25 hours.

const MS_PER_DAY = 86_400_000;

/** The date of bug #1. Change this once, before launch, and never after it. */
export const FIRST_DAY = '2026-12-15';

/** Local calendar day of a Date, as a whole number. */
export const serialOf = (date) =>
  Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY);

/** '2026-12-15' -> serial. Read as a calendar date, so no time zone is involved. */
export function serialFromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

/** serial -> '2026-12-15' */
export const keyFromSerial = (serial) => new Date(serial * MS_PER_DAY).toISOString().slice(0, 10);

/** Bug number for a date: 1 on FIRST_DAY, 2 the day after. Never below 1. */
export const numberFor = (date, firstDay = FIRST_DAY) =>
  Math.max(1, serialOf(date) - serialFromKey(firstDay) + 1);

/** The calendar day a bug number belongs to. */
export const keyForNumber = (n, firstDay = FIRST_DAY) => keyFromSerial(serialFromKey(firstDay) + n - 1);

/** Position in the puzzle list. Starts again from the first when they run out. */
export const indexFor = (n, count) => (((n - 1) % count) + count) % count;

/** The next local midnight. The Date constructor copes with 23 and 25 hour days. */
export const nextMidnight = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

/** '07:04:09' until the next local midnight. */
export function countdown(now) {
  const total = Math.max(0, Math.ceil((nextMidnight(now) - now) / 1000));
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

/**
 * Numbers the archive may show, newest first. Never today's or a later one.
 * After the list has started again, only the latest run is listed, so no puzzle
 * appears twice and today's answer is not sitting in the archive.
 */
export function archiveNumbers(today, count) {
  const oldest = Math.max(1, today - count + 1);
  const numbers = [];
  for (let n = today - 1; n >= oldest; n--) numbers.push(n);
  return numbers;
}
