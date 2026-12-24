// Plays the built site in a real browser, the way a person would, and checks
// what happens. Also saves screenshots to .tmp/shots/ to look at.
//
//   npm run build && node test/play.mjs

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

import { bugPath } from '../src/lib/paths.js';
import { openChrome, findBrowser, until, GREEN, RED, DIM, OFF } from './chrome.mjs';

if (!findBrowser()) {
  console.log(`  ${DIM}skipped${OFF}  no Chrome or Edge found - set CHROME=/path/to/chrome to run this`);
  process.exit(0);
}

const SHOTS = new URL('../.tmp/shots/', import.meta.url);
mkdirSync(SHOTS, { recursive: true });

const order = JSON.parse(readFileSync(new URL('../puzzles/order.json', import.meta.url), 'utf8'));
const metaOf = (i) => JSON.parse(readFileSync(new URL(`../puzzles/${order[i]}/puzzle.json`, import.meta.url), 'utf8'));

const { send, evaluate, base, server } = await openChrome({
  previewPort: 4341, cdpPort: 9341, profile: `jsdaily-play-${Date.now()}`,
});

let failed = 0;
function check(label, ok, detail = '') {
  if (!ok) failed++;
  console.log(`  ${ok ? `${GREEN}ok${OFF}  ` : `${RED}FAIL${OFF}`}  ${label}${ok || !detail ? '' : `\n        ${detail}`}`);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const js = (expression) => evaluate(`JSON.stringify(${expression})`);
const text = (selector) => js(`document.querySelector('${selector}')?.textContent ?? null`);
const visible = (selector) => js(`Boolean(document.querySelector('${selector}')?.offsetParent)`);

async function size(width, height, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
}
async function go(path, ready = `(!document.querySelector('[data-game]') || document.querySelector('[data-ready]'))`) {
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: base + path });
  if (!(await until(evaluate, `location.href !== 'about:blank' && document.readyState === 'complete' && ${ready}`))) {
    check(`${path} loaded`, false);
  }
}
async function shot(name, full = false) {
  await wait(450); // past the small animations
  const params = { format: 'png' };
  if (full) {
    const height = await js('document.documentElement.scrollHeight');
    const width = await js('innerWidth');
    params.captureBeyondViewport = true;
    params.clip = { x: 0, y: 0, width, height, scale: 1 };
  }
  const res = await send('Page.captureScreenshot', params);
  writeFileSync(new URL(`${name}.png`, SHOTS), Buffer.from(res.result.data, 'base64'));
}
const theme = (name) => js(`(localStorage.setItem('jsdaily.theme', '${name}'), 1)`);
const reset = () => js(`(localStorage.removeItem('jsdaily.v1'), 1)`);
const click = (selector) => js(`(document.querySelector('${selector}').click(), 1)`);
async function press(key, code = key, vk = 0) {
  const extra = key === 'Enter' ? { text: '\r' } : {};
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, ...extra });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
}
const guessLine = async (line) => {
  await click(`[data-line="${line}"]`);
  await click('[data-submit]');
};
const storage = () => js(`JSON.parse(localStorage.getItem('jsdaily.v1'))`);
/** Saves finished games: { bug number: day }. Every third one is a miss. */
const seed = (days) => js(`(localStorage.setItem('jsdaily.v1', ${JSON.stringify(JSON.stringify({
  games: Object.fromEntries(Object.entries(days).map(([n, day]) => [n, n % 3
    ? { guesses: [2, 3, 4].slice(0, (n % 2) + 1), status: 'won', day }
    : { guesses: [2, 3, 4], status: 'lost', day }])),
  sent: [],
}))}), 1)`);
/** Follows a link on the page, as a click would. */
const follow = async (selector) => {
  const path = await js(`(() => { const a = document.querySelector('${selector}'); return a.pathname + a.search; })()`);
  await go(path);
  return path;
};
const title = () => text('[data-title]');
const wrongLines = async (meta, howMany) => (await js(
  `[...document.querySelectorAll('.row.pick')].map((r) => Number(r.dataset.line))`))
  .filter((n) => n !== meta.bugLine && !(meta.alsoAccept ?? []).includes(n)).slice(0, howMany);


const count = order.length;
const first = metaOf(0);
const second = metaOf(1);
const third = metaOf(2);

/* ---------- a first visit on a computer ---------- */

await size(1280, 860);
await go('/');
await theme('light');
await reset();
await go('/');
check('a first visit gets bug 1', (await title()) === first.title && (await text('[data-leaf]')) === 'Bug1');
check('the button waits for a line', await js(`document.querySelector('[data-submit]').disabled`));
await shot('desktop-start-light');

const [wrong] = await wrongLines(first, 1);
await guessLine(wrong);
check('a wrong line is explained in place', (await text('.remark'))?.startsWith('Not this one.'));
check('the first miss shows the bug report', (await text('.remark .report'))?.includes('Bug report'));
check('it says how many tries are left', (await text('[data-status]')).includes('2 tries left'));
check('the wrong line can not be picked again', await js(`document.querySelector('[data-line="${wrong}"] input').disabled`));
await shot('desktop-miss-light');

await go('/bugs/', 'true');
check('the list calls it started', (await text('[data-score="1"]')) === 'Started');

await go('/');
check('a half-played bug survives a reload', (await title()) === first.title && (await text('[data-status]')).includes('2 tries left'));

await guessLine(first.bugLine);
check('finding the bug shows the result', (await text('.result h2')) === 'Found it second try');
await wait(600); // the page may still be scrolling
check('the result heading is on screen', await js(`(() => { const r = document.querySelector('.result h2').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`));
check('the fix is shown in the code', await visible('.row.new'));
check('the streak starts at 1', (await text('.streak b')) === '1 day in a row');
check("it says today's bug is done", (await text('[data-next]')).includes("Today's bug is done"));
check('and offers the next one, with no countdown', (await text('[data-next] a')) === 'Play bug 2' && !/\d\d:\d\d/.test(await text('.result')));
await shot('desktop-won-light', true);

await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: base });
await click('[data-share]');
await until(evaluate, `document.querySelector('[data-shared]').textContent`);
const shared = await text('[data-shared]');
check('the shared text has the number, the score and a link to the bug',
  shared.endsWith('JSDaily #1 🐛 2/3\n🟥🟩⬜\nhttps://jsdaily.org/bugs/1-hiking-route/'), shared);
check('and gives nothing away', !shared.includes(first.title) && !/line/i.test(shared));

check('the next bug has its own address', (await follow('[data-next] a')) === bugPath(2) && (await title()) === second.title);
await guessLine(second.bugLine);
check('a second bug on the same day keeps the streak at 1', (await text('.streak b')) === '1 day in a row');

/* ---------- coming back ---------- */

await go('/');
check('a returning player gets the lowest unfinished bug', (await title()) === third.title && (await text('[data-leaf]')) === 'Bug3');
check('with its own code, not that of bug 1', (await js(`document.querySelectorAll('.row').length`))
  === readFileSync(new URL(`../puzzles/${order[2]}/buggy.js`, import.meta.url), 'utf8').trimEnd().split('\n').length);

await go(bugPath(1));
check('a finished bug opens with its result', (await text('.result h2')) === 'Found it second try');
const before = JSON.stringify(await storage());
await click('.row');
await click('[data-submit]');
check('and can not be played or counted again', (await js(`document.querySelectorAll('.rows input:enabled').length`)) === 0
  && JSON.stringify(await storage()) === before);

// Out of order, and straight from a shared link.
await reset();
await go(`${bugPath(12)}?utm_source=chat`);
check('a shared link opens that bug for a new visitor', (await title()) === metaOf(11).title);
await guessLine(metaOf(11).bugLine);
check('then bug 1 is next', (await text('[data-next] a')) === 'Play bug 1');
await go('/');
check('and the home page agrees', (await title()) === first.title);
await guessLine(first.bugLine);
await go(bugPath(2));
await guessLine(second.bugLine);
await go(bugPath(3));
await guessLine(third.bugLine);
for (let n = 4; n <= 11; n++) { await go(bugPath(n)); await guessLine(metaOf(n - 1).bugLine); }
check('bugs already played out of order are skipped', (await text('[data-next] a')) === 'Play bug 13');

// The same bug open in two tabs: finished in the other one, then guessed here.
await reset();
await go(bugPath(1));
await seed({ 1: '2027-01-01' });
await guessLine(wrong);
await until(evaluate, `document.querySelector('.result h2')`);
check('a bug finished in another tab is not overwritten', (await storage()).games[1].status === 'won');

// A laptop screen, scrolled down, with a result taller than the window.
await reset();
await size(1366, 768);
await go(bugPath(5));
const fifth = metaOf(4);
await guessLine((await wrongLines(fifth, 4)).at(-1));
await js(`(scrollTo(0, 450), 1)`);
await guessLine(fifth.bugLine);
await wait(700);
check('the result heading comes into view on a laptop too', (await js(`document.querySelector('.result h2').getBoundingClientRect().top`)) >= 0);
await size(1280, 860);

/* ---------- keyboard only, dark ---------- */

await theme('dark');
await reset();
await go(bugPath(2));
await js(`(document.querySelector('.row input').focus(), 1)`);
await press(' ', 'Space', 32);
for (let i = 0; i < 40; i++) {
  if ((await js(`Number(document.querySelector('.rows input:checked')?.value ?? 0)`)) === second.bugLine) break;
  await press('ArrowDown', 'ArrowDown', 40);
}
await shot('desktop-picked-dark');
await press('Enter', 'Enter', 13);
check('arrow keys and Enter can play the whole game', (await text('.result h2')) === 'Found it first try');
check('and the keyboard is then at the result', (await js(`document.activeElement.textContent`)) === 'Found it first try');
await shot('desktop-won-dark', true);

await reset();
await go(bugPath(3));
await js(`(document.querySelector('.row input').focus(), 1)`);
await press(' ', 'Space', 32);
await press('Enter', 'Enter', 13);
await press('ArrowDown', 'ArrowDown', 40);
check('after a miss the arrow keys carry on from there', (await js(`Number(document.querySelector('.rows input:checked')?.value ?? 0)`)) > 1);

/* ---------- streaks, on a phone ---------- */

await reset();
await size(390, 844, true);
await go('/?date=2027-01-01');
await guessLine(first.bugLine);
await go('/?date=2027-01-02');
await guessLine(second.bugLine);
check('a second day makes a streak of 2', (await text('.streak b')) === '2 days in a row');
check('two days played is not yet the 3 day event', (await storage()).sent.length === 0);

await go('/?date=2027-01-03');
await shot('phone-start-dark');
for (const line of await wrongLines(third, 3)) {
  await guessLine(line);
  if (!(await visible('.result'))) await shot('phone-miss-dark');
}
check('three misses end the game', (await text('.result h2')) === 'This one got away');
check('a miss still keeps the streak', (await text('.streak b')) === '3 days in a row');
// Nothing is sent from this address. test/analytics.mjs checks that it is, and once.
check('the 3 day event is not marked as sent when it was not', (await storage()).sent.length === 0);
await shot('phone-lost-dark-top');
await shot('phone-lost-dark', true);

await go(`${bugPath(1)}?date=2027-01-04`);
check('the next day the streak is still there', (await text('.streak b')) === '3 days in a row');
check("and it says today's bug is waiting", (await text('[data-next]')).includes("You haven't played today's bug yet"));

await theme('light');
await go('/?date=2027-01-05');
await shot('phone-start-light', true);
await guessLine(metaOf(3).bugLine);
check('a missed day breaks the streak', (await text('.streak b')) === '1 day in a row');
check('but the best one is remembered', (await text('.streak')).includes('Best: 3'));

// Midnight passes with the page open.
await reset();
await go('/?date=2027-01-01T12:00');
await guessLine(first.bugLine);
await go(`${bugPath(2)}?date=2027-01-01T23:59:58`);
await wait(2300);
await guessLine(second.bugLine);
check('a bug finished just after midnight counts for the new day', (await storage()).games[2].day === '2027-01-02'
  && (await text('.streak b')) === '2 days in a row');
await shot('phone-midnight', true);
await go(`${bugPath(2)}?date=2027-01-02T23:59:58`);
check('late in the evening today is done', (await text('[data-next]')).includes("Today's bug is done"));
await wait(2300);
await js(`(document.dispatchEvent(new Event('visibilitychange')), 1)`);
check('an open tab notices the new day when you come back to it', (await text('[data-next]')).includes("You haven't played today's bug yet"));

// New York: on 14 March 2027 the clocks go forward, on 7 November back.
await send('Emulation.setTimezoneOverride', { timezoneId: 'America/New_York' });
for (const [name, days] of [['forward', ['03-13T23:30', '03-14T23:30', '03-15T00:10']], ['back', ['11-06T23:30', '11-07T23:30', '11-08T00:10']]]) {
  await reset();
  for (const [i, day] of days.entries()) {
    await go(`/?date=2027-${day}`);
    await guessLine(metaOf(i).bugLine);
  }
  check(`the streak survives clocks going ${name}`, (await text('.streak b')) === '3 days in a row');
}
await send('Emulation.setTimezoneOverride', { timezoneId: '' });

// The clock was wrong for a while.
await reset();
await seed({ 1: '2027-01-01', 2: '2027-06-30' });
await go('/?date=2027-01-02');
await guessLine(third.bugLine);
check('a clock once set forward does not add to the streak', (await text('.streak b')) === '2 days in a row'
  && !(await text('.streak')).includes('Best: 3'));

const twoAnswers = order.findIndex((_, i) => metaOf(i).alsoAccept?.length);
await reset();
await go(bugPath(twoAnswers + 1));
await guessLine(metaOf(twoAnswers).alsoAccept[0]);
check('a second fair line wins too, and says so', (await text('.result')).includes('is a fair answer too'));
await shot('phone-other-line', true);

/* ---------- the list of bugs ---------- */

await reset();
await seed({ 1: '2027-01-01', 2: '2027-01-01', 3: '2027-01-01' });
await go(bugPath(4));
await guessLine((await wrongLines(metaOf(3), 1))[0]);
await go('/bugs/', 'true');
check(`the list has all ${count} bugs`, (await js(`document.querySelectorAll('.bugs li').length`)) === count);
check('and says which are found, missed, started and not played',
  (await js(`[...document.querySelectorAll('[data-score]')].slice(0, 5).map((s) => s.textContent)`)).join()
    === 'Found 2/3,Found 1/3,Missed,Started,Not played');
await shot('phone-list', true);
await go('/bugs/?date=2027-01-03', 'true');
check('a pretend date stays on the links', (await js(`document.querySelector('.bugs a').search`)) === '?date=2027-01-03');

/* ---------- finishing all of them ---------- */

const allBut = (last) => Object.fromEntries(
  order.map((_, i) => [i + 1, `2027-01-${String((i % 28) + 1).padStart(2, '0')}`]).filter(([n]) => n !== last));
await seed(allBut(7));
await go('/?date=2027-02-01');
check('with one left, the home page has that one', (await title()) === metaOf(6).title);
await guessLine(metaOf(6).bugLine);
check('the last bug shows its result first', (await text('.result h2')) === 'Found it first try');
check('then leads to the finish screen', (await text('[data-next]')).includes(`all ${count} bugs finished`));
check('nor is the finished event', (await storage()).sent.length === 0);
await shot('phone-last-bug', true);
await follow('[data-next] a');
await until(evaluate, `document.querySelector('[data-finish] h1')`);
const found = order.filter((_, i) => (i + 1) % 3).length;
check('the finish screen has the results', (await text('[data-finish]')).includes(`You found ${found} of them. More bugs are coming.`)
  && (await js(`document.querySelectorAll('.all li').length`)) === count);
check('and nothing left to play', !(await js(`Boolean(document.querySelector('[data-game]'))`)));
await shot('phone-finish-light', true);
await size(1280, 860);
await go('/');
await click('[data-finish] [data-share]');
await until(evaluate, `document.querySelector('[data-finish] [data-shared]').textContent`);
check('its share button works', (await text('[data-finish] [data-shared]')).includes(`I finished all ${count} bugs\nFound ${found}/${count}`));
await shot('desktop-finish-light', true);
await go(bugPath(7));
check('a finished bug still opens', (await text('.result h2')) === 'Found it first try');
await theme('dark');
await go('/');
await shot('desktop-finish-dark', true);
await go('/bugs/', 'true');
await shot('desktop-list-dark', true);
await size(390, 844, true);
await go('/');
await shot('phone-finish-dark', true);
await go('/bugs/', 'true');
await shot('phone-list-dark');
await go('/about/', 'true');
await shot('phone-about-dark', true);

/* ---------- storage that is damaged or blocked ---------- */

await theme('light');
await js(`(localStorage.setItem('jsdaily.v1', '{oops'), 1)`);
await go('/');
check('damaged saved data does not stop the game', (await title()) === first.title);
await reset();

// Some browsers block storage completely. The game should still be playable.
const blocked = await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });`,
});
await go('/');
await guessLine(first.bugLine);
check('the game works with storage blocked', (await text('.result h2')) === 'Found it first try');
check('and leads on to the next bug', (await follow('[data-next] a')) === bugPath(2) && (await title()) === second.title);
await go('/bugs/', 'true');
check('so does the list', (await text('[data-score="1"]')) === 'Not played');
await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: blocked.result.identifier });

/* ---------- the other pages ---------- */

await size(1280, 860);
await go('/bugs/', 'true');
await shot('desktop-list-light', true);
await go('/about/', 'true');
await shot('desktop-about-light', true);
for (const path of ['/no-such-page', `/bugs/${count + 1}/`, '/bugs/abc/']) {
  await go(path, 'true');
  check(`${path} is a 404 page`, (await text('h1')) === 'undefined is not a page');
}
await shot('desktop-404-light');

await server.stop();
console.log(failed ? `\n  ${RED}${failed} play check(s) failed${OFF}\n` : `\n  ${GREEN}play OK${OFF}\n`);
process.exit(failed ? 1 : 0);
