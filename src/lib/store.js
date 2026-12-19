// Progress, kept in localStorage under one key.
//
// The streak is worked out from the saved results every time, not stored as a
// number. A stored number goes wrong when the clock is moved or a tab is left
// open over midnight, and nothing could then put it right.

import { shiftDay } from './day.js';

const KEY = 'jsdaily.v1';

/** { games: { [bug number]: { guesses, status, day? } }, sent: [] } */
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

export const isFinished = (game) => game?.status === 'won' || game?.status === 'lost';

/**
 * Saves the state of bug `n`. Finishing it stamps it with `today`, the player's
 * calendar day. A finished bug never changes again, so it can't count twice.
 */
export function record(data, n, game, today) {
  if (isFinished(data.games[n])) return data;
  const entry = isFinished(game) ? { ...game, day: today } : { ...game };
  return { ...data, games: { ...data.games, [n]: entry } };
}

/** The lowest bug number that isn't finished, or null when all `count` are. */
export function nextBug(data, count) {
  for (let n = 1; n <= count; n++) if (!isFinished(data.games[n])) return n;
  return null;
}

/** The days on which at least one bug was finished, found or not. */
export const finishedDays = (data) =>
  new Set(Object.values(data.games).filter(isFinished).map((game) => game.day).filter(Boolean));

/**
 * Days in a row with a bug finished. Today not being played yet does not break
 * it. Later days are ignored, so a clock that was once set forward adds nothing.
 */
export function streak(data, today) {
  const days = finishedDays(data);
  let day = days.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (days.has(day)) { count++; day = shiftDay(day, -1); }
  return count;
}

export function bestStreak(data, today) {
  const days = [...finishedDays(data)].filter((day) => day <= today).sort();
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && shiftDay(day, -1) === days[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** The last seven days, oldest first. One bug found is enough to make a day 'won'. */
export function lastWeek(data, today) {
  const games = Object.values(data.games).filter(isFinished);
  return Array.from({ length: 7 }, (_, i) => {
    const day = shiftDay(today, i - 6);
    const played = games.filter((game) => game.day === day);
    const state = !played.length ? 'missed' : played.some((game) => game.status === 'won') ? 'won' : 'lost';
    return { day, state };
  });
}

/** Totals for the finish screen. `byTry[0]` is how many were found on the first try. */
export function totals(data, count) {
  const byTry = [0, 0, 0];
  for (let n = 1; n <= count; n++) {
    const game = data.games[n];
    if (game?.status === 'won') byTry[game.guesses.length - 1]++;
  }
  return { byTry, found: byTry.reduce((sum, number) => sum + number, 0) };
}
