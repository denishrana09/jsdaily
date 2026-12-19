// The date, grading and streak rules. No browser and no real clock.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import process from 'node:process';

import {
  archiveNumbers, countdown, indexFor, keyForNumber, keyFromSerial, nextMidnight, numberFor, serialFromKey, serialOf,
} from '../src/lib/day.js';
import { guess, newGame, shareText, squares, triesLeft } from '../src/lib/grade.js';
import { bestStreak, daysPlayed, lastWeek, load, record, save, streak } from '../src/lib/store.js';
import { diffLines, isPickable } from '../src/lib/code.js';

const FIRST = '2026-12-15';
const zone = process.env.TZ;
const inZone = (name, run) => { process.env.TZ = name; run(); };
afterEach(() => { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; });

describe('days', () => {
  it('changes at local midnight and not before', () => {
    for (const name of ['Asia/Kolkata', 'America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
      inZone(name, () => {
        assert.equal(numberFor(new Date('2026-12-15T00:00:00'), FIRST), 1, name);
        assert.equal(numberFor(new Date('2026-12-15T23:59:59.999'), FIRST), 1, name);
        assert.equal(numberFor(new Date('2026-12-16T00:00:00'), FIRST), 2, name);
      });
    }
  });

  it('gives each day one number through clock changes, leap days and new year', () => {
    for (const name of ['America/New_York', 'Europe/London', 'Australia/Lord_Howe', 'America/Santiago']) {
      inZone(name, () => {
        for (let i = 0; i < 900; i++) {
          for (const hour of [0, 1, 3, 12, 23]) {
            assert.equal(numberFor(new Date(2026, 11, 15 + i, hour, 30), FIRST), i + 1, `${name} day ${i} at ${hour}`);
          }
        }
      });
    }
  });

  it('never goes below bug 1 when the clock is wrong', () => {
    assert.equal(numberFor(new Date(2020, 0, 1), FIRST), 1);
  });

  it('turns numbers into dates and back', () => {
    assert.equal(keyForNumber(1, FIRST), '2026-12-15');
    assert.equal(keyForNumber(18, FIRST), '2027-01-01');
    assert.equal(keyFromSerial(serialFromKey('2028-02-29')), '2028-02-29');
    inZone('Pacific/Kiritimati', () => assert.equal(keyFromSerial(serialOf(new Date(2027, 0, 1, 0, 1))), '2027-01-01'));
  });

  it('starts again from the first puzzle when they run out', () => {
    assert.deepEqual([1, 2, 30, 31, 60, 61].map((n) => indexFor(n, 30)), [0, 1, 29, 0, 29, 0]);
  });

  it('counts down to local midnight, also on 23 and 25 hour days', () => {
    inZone('America/New_York', () => {
      assert.equal(countdown(new Date(2026, 11, 20, 23, 59, 58)), '00:00:02');
      assert.equal(countdown(new Date(2026, 11, 20, 0, 0, 0)), '24:00:00');
      assert.equal(countdown(new Date(2027, 2, 14, 0, 0, 0)), '23:00:00');
      assert.equal(countdown(new Date(2027, 10, 7, 0, 0, 0)), '25:00:00');
      assert.equal(nextMidnight(new Date(2026, 11, 31, 18)).getFullYear(), 2027);
    });
  });

  it('lists only past days, and no puzzle twice after a restart', () => {
    assert.deepEqual(archiveNumbers(1, 30), []);
    assert.deepEqual(archiveNumbers(4, 30), [3, 2, 1]);
    const later = archiveNumbers(45, 30);
    assert.equal(later[0], 44);
    assert.equal(later.length, 29);
    const shown = later.map((n) => indexFor(n, 30));
    assert.equal(new Set(shown).size, 29);
    assert.ok(!shown.includes(indexFor(45, 30)), "today's puzzle is not in the archive");
  });
});

describe('a game', () => {
  const puzzle = { bugLine: 7, alsoAccept: [8] };
  const play = (...lines) => lines.reduce((game, line) => guess(game, puzzle, line), newGame());

  it('is won by the bug line or another accepted one', () => {
    assert.deepEqual(play(7), { guesses: [7], status: 'won' });
    assert.equal(play(3, 8).status, 'won');
  });
  it('is lost after three misses, and a third try can still win', () => {
    assert.equal(play(1, 2).status, 'playing');
    assert.equal(play(1, 2, 3).status, 'lost');
    assert.equal(play(1, 2, 7).status, 'won');
  });
  it('does not charge for the same line twice, or after the end', () => {
    assert.equal(triesLeft(play(1, 1, 1)), 2);
    assert.deepEqual(play(7, 3), play(7));
    assert.deepEqual(play(1, 2, 3, 7), play(1, 2, 3));
  });
  it('does not change the game it was given', () => {
    const before = newGame();
    guess(before, puzzle, 1);
    assert.deepEqual(before, newGame());
  });
  it('shares a score and nothing else', () => {
    assert.equal(squares(play(1, 7)), '🟥🟩⬜');
    assert.equal(squares(play(1, 2, 3)), '🟥🟥🟥');
    const url = 'https://jsdaily.org';
    assert.equal(shareText({ n: 5, game: play(1, 7), streak: 4, url }), 'JSDaily #5 🐛 2/3\n🟥🟩⬜ 🔥 4 days\nhttps://jsdaily.org');
    assert.equal(shareText({ n: 5, game: play(1, 2, 3), streak: 1, url }), 'JSDaily #5 🐛 X/3\n🟥🟥🟥\nhttps://jsdaily.org');
  });
});

describe('streaks', () => {
  const won = { guesses: [7], status: 'won' };
  const lost = { guesses: [1, 2, 3], status: 'lost' };
  const none = { games: {}, sent: [] };
  /** Plays bug n on the day whose own number is `on`. */
  const finish = (data, n, on = n, { openedAsToday = n === on, game = won } = {}) =>
    record(data, n, game, { today: keyForNumber(on, FIRST), todayNumber: on, openedAsToday });

  it('grows by one a day, found or not', () => {
    let data = finish(none, 1);
    data = finish(data, 2, 2, { game: lost });
    data = finish(data, 3);
    assert.equal(streak(data, 3), 3);
  });
  it('is still there the next day before playing, and gone after a missed day', () => {
    const data = finish(finish(none, 1), 2);
    assert.equal(streak(data, 3), 2);
    assert.equal(streak(data, 4), 0);
    assert.equal(streak(finish(data, 4), 4), 1);
    assert.equal(bestStreak(finish(data, 4)), 2);
  });
  it('ignores archive games, even for a day that was missed', () => {
    let data = finish(finish(none, 1), 3);
    data = finish(data, 2, 3);
    assert.equal(streak(data, 3), 1);
  });
  it('counts a game opened before midnight and finished after it', () => {
    const data = finish(finish(none, 1), 2, 3, { openedAsToday: true });
    assert.equal(streak(data, 3), 2);
    assert.equal(streak(finish(data, 3), 3), 3);
  });
  it('does not count a tab left open for days', () => {
    assert.equal(streak(finish(none, 2, 5, { openedAsToday: true }), 5), 0);
  });
  it('does not count an unfinished game', () => {
    const data = record(none, 1, { guesses: [1], status: 'playing' }, { today: FIRST, todayNumber: 1, openedAsToday: true });
    assert.equal(streak(data, 1), 0);
    assert.equal(daysPlayed(data), 0);
  });
  it('is not fooled by a clock set forward and then back', () => {
    const data = finish(finish(finish(none, 1), 2), 9);
    assert.equal(streak(data, 2), 2);
    assert.equal(streak(finish(data, 3), 3), 3);
  });
  it('counts different days played, archive included', () => {
    let data = finish(none, 4);
    data = finish(data, 1, 4);
    assert.equal(daysPlayed(data), 1);
    data = finish(finish(data, 2, 5), 6);
    assert.equal(daysPlayed(data), 3);
  });
  it('shows the last seven days', () => {
    const data = finish(finish(none, 1), 3, 3, { game: lost });
    const week = lastWeek(data, 3, keyForNumber(3, FIRST));
    assert.deepEqual(week.map((d) => d.state), ['none', 'none', 'none', 'none', 'won', 'missed', 'lost']);
    assert.equal(week[6].key, '2026-12-17');
  });
});

describe('storage', () => {
  it('starts empty when there is nothing, rubbish, or no storage at all', () => {
    for (const value of [null, '{oops', '[]', 'null', '{"games":null}', '7']) {
      assert.deepEqual(load({ getItem: () => value }), { games: {}, sent: [] }, String(value));
    }
    assert.deepEqual(load(null), { games: {}, sent: [] });
    assert.deepEqual(load({ getItem() { throw new Error('denied'); } }), { games: {}, sent: [] });
  });
  it('reports a failed save instead of throwing', () => {
    assert.equal(save({ setItem() { throw new Error('full'); } }, {}), false);
    assert.equal(save(null, {}), false);
  });
});

describe('lines of code', () => {
  it('knows which lines can be picked', () => {
    for (const line of ['const a = 1;', '  }, []);', 'try {']) assert.ok(isPickable(line), line);
    for (const line of ['', '   ', '  });', '// note', ' * note', '}']) assert.ok(!isPickable(line), line);
  });
  it('places a fix next to the line it replaces', () => {
    assert.deepEqual(diffLines(['a', 'b', 'c'], ['a', 'x', 'c']), { removed: [2], added: [{ after: 2, line: 2 }] });
    assert.deepEqual(diffLines(['a', 'c'], ['a', 'b', 'c']), { removed: [], added: [{ after: 1, line: 2 }] });
    assert.deepEqual(diffLines(['a', 'b'], ['a']), { removed: [2], added: [] });
  });
});
