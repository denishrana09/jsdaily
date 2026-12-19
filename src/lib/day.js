// Calendar days on the player's own clock, written as '2027-01-03'.
//
// Days are compared as dates, never as hours: twice a year a local day has 23 or
// 25 hours, so counting in steps of 24 hours would skip or repeat one.

const two = (number) => String(number).padStart(2, '0');

/** The local calendar day of a Date. */
export const dayKey = (date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** The day `by` days after `key`, or before it when negative. No time zone is involved. */
export function shiftDay(key, by) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + by)).toISOString().slice(0, 10);
}
