// Plays the built site in a real browser, the way a person would, and checks
// what happens. Also saves screenshots to .tmp/shots/ to look at.
//
//   npm run build && node test/play.mjs

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

import { keyForNumber } from '../src/lib/day.js';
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
async function go(path, ready = `!document.querySelector('.loading')`) {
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
const fakeDay = (n) => `?date=${keyForNumber(n)}`;
const wrongLines = async (meta, howMany) => (await js(
  `[...document.querySelectorAll('.row.pick')].map((r) => Number(r.dataset.line))`))
  .filter((n) => n !== meta.bugLine && !(meta.alsoAccept ?? []).includes(n)).slice(0, howMany);

/* ---------- a first visit on a computer ---------- */

await size(1280, 860);
await go('/');
await theme('light');
await reset();
await go(`/${fakeDay(1)}`);
const first = metaOf(0);
check('the home page shows a puzzle', (await text('[data-title]')) === first.title);
check('the button waits for a line', await js(`document.querySelector('[data-submit]').disabled`));
await shot('desktop-start-light');

let [wrong] = await wrongLines(first, 1);
await guessLine(wrong);
check('a wrong line is explained in place', (await text('.remark'))?.startsWith('Not this one.'));
check('the first miss shows the bug report', (await text('.remark .report'))?.includes('Bug report'));
check('it says how many tries are left', (await text('[data-status]')).includes('2 tries left'));
check('the wrong line can not be picked again', await js(`document.querySelector('[data-line="${wrong}"] input').disabled`));
await shot('desktop-miss-light');

await go(`/${fakeDay(1)}`);
check('a half-played puzzle survives a reload', (await text('[data-status]')).includes('2 tries left'));

await guessLine(first.bugLine);
check('finding the bug shows the result', (await text('.result h2')) === 'Found it second try');
await wait(600); // the page may still be scrolling
check('the result heading is on screen', await js(`(() => { const r = document.querySelector('.result h2').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`));
check('the fix is shown in the code', await visible('.row.new'));
check('the streak starts at 1', (await text('.streak b')) === '1 day in a row');
check('there is a countdown', /\d\d:\d\d:\d\d/.test(await text('[data-next]')));
await shot('desktop-won-light', true);

await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: base });
await click('[data-share]');
await until(evaluate, `document.querySelector('[data-shared]').textContent`);
const shared = await text('[data-shared]');
check('the shared text has the score and the link', shared.includes('JSDaily #1 🐛 2/3') && shared.includes('🟥🟩⬜') && shared.includes('https://jsdaily.org'), shared);
check('and gives nothing away', !shared.includes(first.title) && !/line/i.test(shared));

// A laptop screen, scrolled down, with a result taller than the window.
await size(1366, 768);
await go(`/${fakeDay(5)}`);
const fifth = metaOf(4);
await guessLine((await wrongLines(fifth, 4)).at(-1));
await js(`(scrollTo(0, 450), 1)`);
await guessLine(fifth.bugLine);
await wait(700);
check('the result heading comes into view on a laptop too', (await js(`document.querySelector('.result h2').getBoundingClientRect().top`)) >= 0);
await reset();
await size(1280, 860);
await go(`/${fakeDay(1)}`);
await guessLine(first.bugLine);

/* ---------- keyboard only, dark ---------- */

await theme('dark');
await go(`/${fakeDay(2)}`);
const second = metaOf(1);
await js(`(document.querySelector('.row input').focus(), 1)`);
await press(' ', 'Space', 32);
for (let i = 0; i < 40; i++) {
  if ((await js(`Number(document.querySelector('.rows input:checked')?.value ?? 0)`)) === second.bugLine) break;
  await press('ArrowDown', 'ArrowDown', 40);
}
await shot('desktop-picked-dark');
await press('Enter', 'Enter', 13);
check('arrow keys and Enter can play the whole game', (await text('.result h2')) === 'Found it first try');
check('two days played is not yet the 3 day event', (await js(`JSON.parse(localStorage.getItem('jsdaily.v1')).sent.length`)) === 0);
check('a second day makes a streak of 2', (await text('.streak b')) === '2 days in a row');
await shot('desktop-won-dark', true);

check('and the keyboard is then at the result', (await js(`document.activeElement.textContent`)) === 'Found it first try');

await reset();
await go(`/${fakeDay(2)}`);
await js(`(document.querySelector('.row input').focus(), 1)`);
await press(' ', 'Space', 32);
await press('Enter', 'Enter', 13);
await press('ArrowDown', 'ArrowDown', 40);
check('after a miss the arrow keys carry on from there', (await js(`Number(document.querySelector('.rows input:checked')?.value ?? 0)`)) > 1);
await js(`(document.querySelector('[data-line="${second.bugLine}"] input').click(), document.querySelector('[data-submit]').click(), 1)`);
await go(`/${fakeDay(1)}`);
await guessLine(first.bugLine);

/* ---------- a lost game on a phone ---------- */

await size(390, 844, true);
await go(`/${fakeDay(3)}`);
await shot('phone-start-dark');
const third = metaOf(2);
for (const line of await wrongLines(third, 3)) {
  await guessLine(line);
  if (!(await visible('.result'))) await shot('phone-miss-dark');
}
check('three misses end the game', (await text('.result h2')) === 'This one got away');
check('the third day sends the 3 day event once', (await js(`JSON.parse(localStorage.getItem('jsdaily.v1')).sent`)).join() === 'played_3_days');
check('a miss still keeps the streak', (await text('.streak b')) === '3 days in a row');
await shot('phone-lost-dark-top');
await shot('phone-lost-dark', true);

await theme('light');
await go(`/${fakeDay(4)}`);
await shot('phone-start-light', true);

/* ---------- days ---------- */

await go(`/${fakeDay(6)}`);
check('a missed day breaks the streak', (await js(
  `(() => { const d = JSON.parse(localStorage.getItem('jsdaily.v1')); return Object.keys(d.games).length; })()`)) === 3);
await guessLine(metaOf(5 % order.length).bugLine);
check('and the count starts again', (await text('.streak b')) === '1 day in a row');

await reset();
await go(`/?date=${keyForNumber(2)}T23:59:57`);
await click('.row.pick');
await until(evaluate, `!document.querySelector('[data-notice]').hidden`, { tries: 120 });
check('at midnight a started puzzle stays, with a way to the new one', (await text('[data-notice]')).includes('Play it'));
await guessLine(second.bugLine);
check('finishing it just after midnight still counts', (await text('.streak b')) === '1 day in a row');
await shot('phone-midnight', true);

const twoAnswers = order.findIndex((_, i) => metaOf(i).alsoAccept?.length);
await reset();
await go(`/${fakeDay(twoAnswers + 1)}`);
await guessLine(metaOf(twoAnswers).alsoAccept[0]);
check('a second fair line wins too, and says so', (await text('.result')).includes('is a fair answer too'));
await shot('phone-other-line', true);
await reset();
await go(`/?date=${keyForNumber(2)}T12:00`);
await guessLine(second.bugLine);

/* ---------- the archive ---------- */

await go(`/archive/${fakeDay(4)}`, `document.querySelector('.past li')`);
check('the archive lists only past days', (await js(`document.querySelectorAll('.past li').length`)) === 3);
check('and shows results', (await text('.past')).includes('Found 1/3'));
await shot('phone-archive', true);
await go(`/puzzle/?n=1&date=${keyForNumber(4)}`);
check('a past puzzle can be played', (await text('[data-title]')) === first.title);
await guessLine(first.bugLine);
check('and does not count for the streak', (await text('.streak b')) === 'No streak yet'
  || (await js(`JSON.parse(localStorage.getItem('jsdaily.v1')).games[1].onTime`)) === false);
await go(`/puzzle/?n=9&date=${keyForNumber(4)}`);
check('a future puzzle is not shown', (await text('[data-title]')) === 'This bug is not out yet' && !(await visible('.rows')));
await go('/puzzle/?n=abc');
check('nonsense in the address is handled', (await text('[data-title]')) === 'This bug is not out yet');

await js(`(localStorage.setItem('jsdaily.v1', '{oops'), 1)`);
await go(`/${fakeDay(1)}`);
check('damaged saved data does not stop the game', (await text('[data-title]')) === first.title);
await reset();

// Some browsers block storage completely. The game should still be playable.
const blocked = await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });`,
});
await go(`/${fakeDay(1)}`);
await guessLine(first.bugLine);
check('the game works with storage blocked', (await text('.result h2')) === 'Found it first try');
await go(`/archive/${fakeDay(4)}`, `document.querySelector('.past li')`);
check('so does the archive', (await js(`document.querySelectorAll('.past li').length`)) === 3);
await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: blocked.result.identifier });

await size(1280, 860);
await go(`/archive/${fakeDay(order.length)}`, `document.querySelector('.past li')`);
await shot('desktop-archive-light', true);
await go('/about/', 'true');
await shot('desktop-about-light', true);
await go('/no-such-page', 'true');
check('the 404 page is served', (await text('h1')) === 'undefined is not a page');
await shot('desktop-404-light');

await server.stop();
console.log(failed ? `\n  ${RED}${failed} play check(s) failed${OFF}\n` : `\n  ${GREEN}play OK${OFF}\n`);
process.exit(failed ? 1 : 0);
