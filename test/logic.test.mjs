// The date, grading and streak rules. No browser and no real clock.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import process from 'node:process';

import { dayKey, shiftDay } from '../src/lib/day.js';
import { guess, newGame, shareAllText, shareText, squares, triesLeft } from '../src/lib/grade.js';
import {
  bestStreak, finishedDays, lastWeek, load, nextBug, record, save, streak, totals,
} from '../src/lib/store.js';
import { rowsHtml } from '../src/lib/render.js';
import { diffLines, isPickable } from '../src/lib/code.js';

const zone = process.env.TZ;
const inZone = (name, run) => { process.env.TZ = name; run(); };
afterEach(() => { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; });

const won = { guesses: [7], status: 'won' };
const lost = { guesses: [1, 2, 3], status: 'lost' };
const none = { games: {}, sent: [] };
/** Finishes bugs in order, one for each day given, starting at bug `from`. */
const finishOn = (days, { data = none, from = 1, game = won } = {}) =>
  days.reduce((all, day, i) => record(all, from + i, game, day), data);

describe('days', () => {
  it('change at local midnight and not before', () => {
    for (const name of ['Asia/Kolkata', 'America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
      inZone(name, () => {
        assert.equal(dayKey(new Date('2026-12-31T00:00:00')), '2026-12-31', name);
        assert.equal(dayKey(new Date('2026-12-31T23:59:59.999')), '2026-12-31', name);
        assert.equal(dayKey(new Date('2027-01-01T00:00:00')), '2027-01-01', name);
      });
    }
  });

  it('follow each other through clock changes, leap days and new year', () => {
    for (const name of ['America/New_York', 'Europe/London', 'Australia/Lord_Howe', 'America/Santiago']) {
      inZone(name, () => {
        let expected = '2026-12-15';
        for (let i = 0; i < 900; i++) {
          for (const hour of [0, 1, 3, 12, 23]) {
            assert.equal(dayKey(new Date(2026, 11, 15 + i, hour, 30)), expected, `${name} day ${i} at ${hour}`);
          }
          expected = shiftDay(expected, 1);
        }
      });
    }
  });

  it('can be moved back as well', () => {
    assert.equal(shiftDay('2028-03-01', -1), '2028-02-29');
    assert.equal(shiftDay('2027-01-01', -1), '2026-12-31');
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
  it('shares a number, a score and a link, and nothing else', () => {
    assert.equal(squares(play(1, 7)), '🟥🟩⬜');
    assert.equal(squares(play(1, 2, 3)), '🟥🟥🟥');
    const url = 'https://jsdaily.org/bugs/5/';
    assert.equal(shareText({ n: 5, game: play(1, 7), streak: 4, url }), `JSDaily #5 🐛 2/3\n🟥🟩⬜ 🔥 4 days\n${url}`);
    assert.equal(shareText({ n: 5, game: play(1, 2, 3), streak: 1, url }), `JSDaily #5 🐛 X/3\n🟥🟥🟥\n${url}`);
  });
  it('shares the whole set', () => {
    assert.equal(shareAllText({ count: 50, found: 43, firstTry: 20, url: 'https://jsdaily.org' }),
      'JSDaily 🐛 I finished all 50 bugs\nFound 43/50, 20 on the first try\nhttps://jsdaily.org');
  });
});

describe('the next bug', () => {
  it('is the lowest one that is not finished', () => {
    assert.equal(nextBug(none, 50), 1);
    let data = record(none, 1, won, '2027-01-01');
    data = record(data, 3, lost, '2027-01-01');
    assert.equal(nextBug(data, 50), 2);
    data = record(data, 2, { guesses: [4], status: 'playing' }, '2027-01-01');
    assert.equal(nextBug(data, 50), 2, 'a started bug is not finished');
  });
  it('is null when all are finished, until more are added', () => {
    const data = finishOn(Array(50).fill('2027-01-01'));
    assert.equal(nextBug(data, 50), null);
    assert.equal(nextBug(data, 100), 51);
  });
});

describe('streaks', () => {
  it('grow by one a day, found or not', () => {
    let data = finishOn(['2027-01-01', '2027-01-02']);
    data = record(data, 3, lost, '2027-01-03');
    assert.equal(streak(data, '2027-01-03'), 3);
  });
  it('count any bug, in any order, and a day only once', () => {
    let data = record(none, 40, won, '2027-01-01');
    data = record(data, 7, won, '2027-01-02');
    data = record(data, 8, won, '2027-01-02');
    assert.equal(streak(data, '2027-01-02'), 2);
  });
  it('are still there the next day before playing, and gone after a missed day', () => {
    const data = finishOn(['2027-01-01', '2027-01-02']);
    assert.equal(streak(data, '2027-01-03'), 2);
    assert.equal(streak(data, '2027-01-04'), 0);
    const later = record(data, 3, won, '2027-01-04');
    assert.equal(streak(later, '2027-01-04'), 1);
    assert.equal(bestStreak(later, '2027-01-04'), 2);
  });
  it('do not count a finished bug again', () => {
    const data = record(none, 1, won, '2027-01-01');
    assert.equal(record(data, 1, won, '2027-01-02'), data);
    assert.equal(streak(record(data, 1, lost, '2027-01-03'), '2027-01-03'), 0);
  });
  it('do not count an unfinished game', () => {
    const data = record(none, 1, { guesses: [1], status: 'playing' }, '2027-01-01');
    assert.equal(streak(data, '2027-01-01'), 0);
    assert.equal(finishedDays(data).size, 0);
  });
  it('give a bug finished just after midnight to the new day', () => {
    const before = record(none, 1, won, dayKey(new Date(2027, 0, 1, 23, 59, 59)));
    const data = record(before, 2, won, dayKey(new Date(2027, 0, 2, 0, 0, 1)));
    assert.equal(streak(data, '2027-01-02'), 2);
  });
  it('are not fooled by a clock set forward and then back', () => {
    const data = finishOn(['2027-01-01', '2027-01-02', '2027-03-09']);
    assert.equal(streak(data, '2027-01-02'), 2);
    assert.equal(bestStreak(data, '2027-01-02'), 2);
    assert.equal(streak(record(data, 4, won, '2027-01-03'), '2027-01-03'), 3);
  });
  it('run through the days when the clocks change', () => {
    for (const [name, month, date] of [['America/New_York', 2, 12], ['America/New_York', 10, 5], ['Europe/London', 2, 26], ['America/Santiago', 8, 4]]) {
      inZone(name, () => {
        // Late one evening, early the next morning and so on, around the change.
        const times = [0, 1, 2, 3, 4].map((i) => new Date(2027, month, date + i, i % 2 ? 0 : 23, 30));
        const data = finishOn(times.map(dayKey));
        assert.equal(streak(data, dayKey(times.at(-1))), 5, name);
      });
    }
  });
  it('show the last seven days', () => {
    let data = finishOn(['2027-01-01', '2027-01-03', '2027-01-03'], { game: lost });
    assert.deepEqual(lastWeek(data, '2027-01-04').map((d) => d.state),
      ['missed', 'missed', 'missed', 'lost', 'missed', 'lost', 'missed']);
    data = record(data, 9, won, '2027-01-03');
    assert.deepEqual(lastWeek(data, '2027-01-04')[5], { day: '2027-01-03', state: 'won' });
  });
});

describe('totals', () => {
  it('count finds by try, and only within the set', () => {
    let data = record(none, 1, won, '2027-01-01');
    data = record(data, 2, { guesses: [1, 2, 7], status: 'won' }, '2027-01-01');
    data = record(data, 3, lost, '2027-01-01');
    data = record(data, 51, won, '2027-01-01');
    assert.deepEqual(totals(data, 50), { byTry: [1, 0, 1], found: 2 });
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
  it('puts the code in the label of each line, safely', () => {
    const html = rowsHtml([{ html: '<span style="--light:#000">a</span> &lt; "b"', indent: 2, pick: true }, { html: '}', indent: 0 }]);
    assert.ok(html.includes('aria-label="Line 1: a &lt; &quot;b&quot;"'), html);
    assert.equal(html.match(/<input/g).length, 1);
  });
  it('places a fix next to the line it replaces', () => {
    assert.deepEqual(diffLines(['a', 'b', 'c'], ['a', 'x', 'c']), { removed: [2], added: [{ after: 2, line: 2 }] });
    assert.deepEqual(diffLines(['a', 'c'], ['a', 'b', 'c']), { removed: [], added: [{ after: 1, line: 2 }] });
    assert.deepEqual(diffLines(['a', 'b'], ['a']), { removed: [2], added: [] });
  });
});
