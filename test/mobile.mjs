// Loads every built page in a real browser at phone width and fails if any of
// them scrolls sideways.
//
// Horizontal overflow is the mobile bug that does not announce itself: the page
// looks fine in a desktop window narrowed by hand, and on a phone the right edge
// of every line is simply gone. Nothing in a unit test or in jsdom can see it,
// because it needs layout - so this drives headless Chrome over CDP.
//
// Every puzzle is measured too, played to the end, because the code lines are the
// widest thing on the site. If no Chrome is found the check says so and skips.
//
//   npm run build && node test/mobile.mjs

import process from 'node:process';
import { bugPath } from '../src/lib/paths.js';
import { openChrome, findBrowser, until, GREEN, RED, DIM, OFF } from './chrome.mjs';
import { readFileSync } from 'node:fs';

const order = JSON.parse(readFileSync(new URL('../puzzles/order.json', import.meta.url), 'utf8'));

const WIDTH = 360;   // a small-but-current phone; anything narrower is rare
const HEIGHT = 780;

if (!findBrowser()) {
  console.log(`  ${DIM}skipped${OFF}  no Chrome or Edge found - set CHROME=/path/to/chrome to run this`);
  process.exit(0);
}

let send;
let evaluate;
let base;
let server;
try {
  ({ send, evaluate, base, server } = await openChrome({
    previewPort: 4331,
    cdpPort: 9333,
    profile: 'jsdaily-mobile-check',
    width: WIDTH,
    height: HEIGHT,
    mobile: true,
  }));
} catch (err) {
  console.log(`  ${RED}FAIL${OFF}  could not start a browser against dist/ - is it built?`);
  console.log(`        ${err.message}`);
  process.exit(1);
}

// Reports the widest thing sticking out, not just that something is - the
// element is the whole answer, and finding it by hand means bisecting the CSS.
const PROBE = `(() => {
  const vw = document.documentElement.clientWidth;
  let worst = null;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    // Something inside its own scroll container is contained, not overflowing.
    let clipped = false;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX;
      if (o === 'auto' || o === 'scroll' || o === 'hidden') { clipped = true; break; }
    }
    if (clipped) continue;
    const over = Math.round(r.right - vw);
    if (over > 1 && (!worst || over > worst.over)) {
      worst = {
        over,
        tag: el.tagName.toLowerCase(),
        id: el.id || '',
        cls: typeof el.className === 'string' ? el.className : '',
      };
    }
  }
  return JSON.stringify({ scrollWidth: document.documentElement.scrollWidth, vw, worst });
})()`;

/* ---------- the sweep ---------- */

const bad = [];
const small = [];

async function open(path) {
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: base + path });
  if (!(await until(evaluate, `location.href !== 'about:blank' && document.readyState === 'complete' && (!document.querySelector('[data-game]') || document.querySelector('[data-ready]'))`))) {
    bad.push(`${path} did not finish loading`);
  }
}

async function measure(name) {
  const data = await evaluate(PROBE);
  if (data.scrollWidth > data.vw + 1 || data.worst) {
    const w = data.worst;
    bad.push(`${name} is too wide${w ? `: <${w.tag}.${w.cls}> by ${w.over}px` : ''}`);
  }
}

const paths = ['/', '/bugs/', '/about/', '/404.html'];
// The browser profile is kept between runs, so forget the puzzles played last time.
await open('/');
await evaluate('JSON.stringify((localStorage.clear(), 1))');
for (const path of paths) {
  await open(path);
  await measure(path);
}

for (const [i, slug] of order.entries()) {
  const { bugLine } = JSON.parse(readFileSync(new URL(`../puzzles/${slug}/puzzle.json`, import.meta.url), 'utf8'));
  await open(bugPath(i + 1));
  await measure(slug);
  // WCAG 2.2 asks for 24px. Lines of code are stacked with no gap, so aim higher.
  const height = await evaluate(`JSON.stringify(Math.min(...[...document.querySelectorAll('.row.pick')].map((r) => r.offsetHeight)))`);
  if (!(height >= 30)) small.push(`${slug}: ${height === null ? 'no line can be picked' : `a line is only ${height}px tall`}`);
  await evaluate(`JSON.stringify((document.querySelector('[data-line="${bugLine}"]').click(), document.querySelector('[data-submit]').click(), 1))`);
  if (!(await until(evaluate, `document.querySelector('.result h2')`))) bad.push(`${slug} has no result`);
  await measure(`${slug}, solved,`);
}

// Every bug has now really been played, so the home page is the finish screen.
await open('/');
if (!(await until(evaluate, `document.querySelector('[data-finish] h1')`))) bad.push('no finish screen after every bug');
await measure('the finish screen');

await server.stop();

/* ---------- report ---------- */

let failed = 0;
function report(problems, good) {
  if (!problems.length) return console.log(`  ${GREEN}ok${OFF}    ${good}`);
  failed++;
  console.log(`  ${RED}FAIL${OFF}  not true: ${good}`);
  for (const problem of problems) console.log(`        ${problem}`);
}
report(bad, `all ${paths.length} pages and ${order.length} puzzles fit ${WIDTH}px with no sideways scroll`);
report(small, 'every line of code is tall enough to tap');

console.log(failed ? `\n  ${RED}${failed} mobile check(s) failed${OFF}\n` : `\n  ${GREEN}mobile OK${OFF}\n`);
process.exit(failed ? 1 : 0);
