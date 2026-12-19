// Progress, kept in localStorage under one key.
//
// The streak is worked out from the saved results every time, not stored as a
// number. A stored number goes wrong when the clock is moved or a tab is left
// open over midnight, and nothing could then put it right.

import { keyFromSerial, serialFromKey } from './day.js';

const KEY = 'jsdaily.v1';

/** { games: { [n]: { guesses, status, day?, onTime? } }, sent: [] } */
const empty = () => ({ games: {}, sent: [] });

/** localStorage, or null where the browser refuses even to hand it over. */
export function browserStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function load(storage) {
  try {
    const data = JSON.parse(storage.getItem(KEY));
    if (!data || typeof data.games !== 'object' || data.games === null) return empty();
    return { games: data.games, sent: Array.isArray(data.sent) ? data.sent : [] };
  } catch {
    return empty(); // private mode, or a value something else wrote
  }
}

export function save(storage, data) {
  try {
    storage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false; // the game still works, it just will not be remembered
  }
}

/**
 * Records a guess. `today` is today's date key, `todayNumber` today's bug number,
 * and `openedAsToday` says the puzzle was today's when the page was opened.
 *
 * A puzzle opened before midnight and finished after it still counts for its own
 * day. One left open for longer than that does not.
 */
export function record(data, n, game, { today, todayNumber, openedAsToday }) {
  const entry = { ...game };
  if (game.status !== 'playing') {
    entry.day = today;
    entry.onTime = n === todayNumber || (openedAsToday && n === todayNumber - 1);
  }
  return { ...data, games: { ...data.games, [n]: entry } };
}

const onTime = (data, n) => data.games[n]?.onTime === true;

/**
 * Days in a row with the daily puzzle finished, found or not. Today not being
 * played yet does not break it. Later numbers are ignored, so a clock that was
 * once set forward cannot add to it.
 */
export function streak(data, todayNumber) {
  let n = onTime(data, todayNumber) ? todayNumber : todayNumber - 1;
  let count = 0;
  while (n >= 1 && onTime(data, n)) { count++; n--; }
  return count;
}

export function bestStreak(data) {
  let best = 0;
  let run = 0;
  let previous = null;
  const played = Object.keys(data.games).map(Number).filter((n) => onTime(data, n)).sort((a, b) => a - b);
  for (const n of played) {
    run = n - 1 === previous ? run + 1 : 1;
    previous = n;
    best = Math.max(best, run);
  }
  return best;
}

/** How many different calendar days a puzzle was finished on, archive included. */
export const daysPlayed = (data) =>
  new Set(Object.values(data.games).map((g) => g.day).filter(Boolean)).size;

/** The last seven daily puzzles, oldest first, for the row of days. */
export function lastWeek(data, todayNumber, todayKey) {
  return Array.from({ length: 7 }, (_, i) => {
    const n = todayNumber - 6 + i;
    const game = data.games[n];
    return {
      n,
      key: keyFromSerial(serialFromKey(todayKey) - 6 + i),
      state: n < 1 ? 'none' : onTime(data, n) ? game.status : 'missed',
    };
  });
}
