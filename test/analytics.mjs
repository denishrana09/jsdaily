// This builds a copy of the site with a made-up website ID
// and checks what is loaded, what is sent, and what the About page says. The
// browser never reaches Umami: every request to it, made to this site's /jsd/ like
// on Cloudflare, is answered here. test/worker.test.mjs checks what /jsd/ does.
//
//   npm run test:analytics

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { bugPath } from '../src/lib/paths.js';
import { UMAMI_WEBSITE_ID } from '../src/lib/track.js';
import { openChrome, findBrowser, until, GREEN, RED, DIM, OFF } from './chrome.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const COPY = fileURLToPath(new URL('../.tmp/analytics-on', import.meta.url));
const ID = '00000000-0000-4000-8000-000000000000';

let failed = 0;
function check(label, ok, detail = '') {
  if (!ok) failed++;
  console.log(`  ${ok ? `${GREEN}ok${OFF}  ` : `${RED}FAIL${OFF}`}  ${label}${ok || !detail ? '' : `\n        ${detail}`}`);
}

if (!findBrowser()) {
  console.log(`  ${DIM}skipped${OFF}  no Chrome or Edge found - set CHROME=/path/to/chrome to run this`);
  process.exit(0);
}

/* ---------- build the copy ---------- */

rmSync(COPY, { recursive: true, force: true });
mkdirSync(COPY, { recursive: true });
for (const name of ['src', 'public', 'puzzles', 'astro.config.mjs', 'package.json']) {
  cpSync(`${ROOT}/${name}`, `${COPY}/${name}`, { recursive: true });
}
const trackFile = `${COPY}/src/lib/track.js`;
const source = readFileSync(trackFile, 'utf8');
writeFileSync(trackFile, source.replace(/(UMAMI_WEBSITE_ID = )'[^']*'/, `$1'${ID}'`));
execFileSync(process.execPath, [`${ROOT}/node_modules/astro/bin/astro.mjs`, 'build'], { cwd: COPY, stdio: 'pipe' });

/* ---------- play ---------- */

/** Opens a browser that answers for Umami itself, and notes what it was asked for. */
async function openSite(project, ports, host) {
  const { send, on, evaluate, base, server } = await openChrome({
    ...ports, profile: `jsdaily-analytics-${Date.now()}`, root: project, host,
  });
  const asked = [];
  const umami = { blocked: false }; // set to true to act like an ad blocker
  const FAKE = `window.sent = JSON.parse(sessionStorage.sent ?? '[]');
    window.tag = { ...document.currentScript.dataset };
    window.umami = { track: async (...event) => { sent.push(event); sessionStorage.sent = JSON.stringify(sent); } };`;
  on('Fetch.requestPaused', ({ requestId, request }) => {
    const url = new URL(request.url);
    const sameSite = url.host === new URL(base).host;
    if (sameSite && !url.pathname.startsWith('/jsd/')) return send('Fetch.continueRequest', { requestId });
    asked.push(sameSite ? url.pathname : request.url);
    if (umami.blocked) return send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
    return send('Fetch.fulfillRequest', {
      requestId, responseCode: 200, body: Buffer.from(FAKE).toString('base64'),
      responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }],
    });
  });
  await send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });

  const js = (expression) => evaluate(`JSON.stringify(${expression})`);
  const open = async (path) => {
    await send('Page.navigate', { url: base + path });
    await until(evaluate, `location.pathname === '${path}' && document.readyState === 'complete' && (!document.querySelector('[data-game]') || document.querySelector('[data-ready]'))`);
  };
  return { send, evaluate, js, open, asked, umami, server };
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 300));
const sentNow = `JSON.parse(sessionStorage.sent ?? '[]')`;

/** A whole visit: reads the About page, moves the mouse, plays two bugs and shares. */
async function visit(project, ports, host) {
  const { send, evaluate, js, open, asked, server } = await openSite(project, ports, host);
  const finish = async (n) => {
    const { bugLine } = JSON.parse(readFileSync(`${ROOT}/puzzles/${order[n - 1]}/puzzle.json`, 'utf8'));
    await js(`(document.querySelector('[data-line="${bugLine}"]').click(), document.querySelector('[data-submit]').click(), 1)`);
    await until(evaluate, `document.querySelector('.result h2')`);
  };
  const shareIt = () => js(`(Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }),
    document.querySelector('[data-share]').click(), 1)`);
  // Real input, unlike a click() in the page. Twice, so that the second is seen to be ignored.
  const moveMouse = async () => {
    for (const x of [50, 90]) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y: 60 });
  };

  await open('/about/');
  const about = await js(`document.querySelector('.prose').textContent`);
  await until(evaluate, `window.umami`, { tries: 20 });
  const automated = await js(`window.tag ?? null`);
  await js(`(window.dispatchEvent(new Event('pointermove')), 1)`); // made by a script
  await pause();
  const quiet = await js(sentNow);

  // From here on it looks like anybody's browser.
  const { result: { userAgent } } = await send('Browser.getVersion');
  await send('Emulation.setUserAgentOverride', { userAgent: userAgent.replace('Headless', '') });
  await open('/');
  await moveMouse();
  await until(evaluate, `${sentNow}.length === 1`, { tries: 20 });
  await finish(1);
  await until(evaluate, `${sentNow}.length === 3`, { tries: 20 });
  await shareIt();
  await until(evaluate, `${sentNow}.length === 4`, { tries: 20 });
  const tag = await js(`window.tag ?? null`);
  // Two earlier days and every other bug, so this one finish is the third day and the last bug.
  const games = Object.fromEntries(order.map((_, i) => [i + 1, { guesses: [1], status: 'won', day: i % 2 ? '2026-01-01' : '2026-01-02' }]));
  delete games[2];
  await js(`(localStorage.setItem('jsdaily.v1', JSON.stringify({ games: ${JSON.stringify(games)}, sent: [] })), 1)`);
  await open(bugPath(2));
  await moveMouse(); // the same tab, so not told again
  await finish(2);
  await until(evaluate, `${sentNow}.length === 8`, { tries: 20 });
  await open('/');
  await until(evaluate, `document.querySelector('[data-finish] [data-share]')`);
  await shareIt();
  await until(evaluate, `${sentNow}.length === 9`, { tries: 20 });
  const result = { about, asked, automated, quiet, tag, sent: await js(sentNow) };
  await server.stop();
  return result;
}

/** Umami can't be reached while the last bug is finished, on the third day, and later it can. */
async function lateVisit(project, ports, host) {
  const { send, evaluate, js, open, umami, server } = await openSite(project, ports, host);
  const finish = async (n) => {
    const { bugLine } = JSON.parse(readFileSync(`${ROOT}/puzzles/${order[n - 1]}/puzzle.json`, 'utf8'));
    await js(`(document.querySelector('[data-line="${bugLine}"]').click(), document.querySelector('[data-submit]').click(), 1)`);
    await until(evaluate, `document.querySelector('.result h2')`);
  };
  const moveMouse = () => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 50, y: 60 });

  umami.blocked = true;
  await open('/about/');
  const games = Object.fromEntries(order.map((_, i) => [i + 1, { guesses: [1], status: 'won', day: i % 2 ? '2026-01-01' : '2026-01-02' }]));
  delete games[2];
  await js(`(localStorage.setItem('jsdaily.v1', JSON.stringify({ games: ${JSON.stringify(games)}, sent: [] })), 1)`);
  await open(bugPath(2));
  await moveMouse();
  await finish(2);
  await pause();
  // The script failed on this page, and has to be asked for again.
  umami.blocked = false;
  await js(`(Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }),
    document.querySelector('[data-share]').click(), 1)`);
  await until(evaluate, `${sentNow}.length === 1`, { tries: 20 });
  for (let i = 0; i < 2; i++) { // the finish screen, twice, told once
    await open('/');
    await until(evaluate, `document.querySelector('[data-finish] [data-share]')`);
    await moveMouse();
    await until(evaluate, `${sentNow}.length === 4`, { tries: 20 });
    await pause();
  }
  const sent = await js(sentNow);
  await server.stop();
  return sent.map((event) => event[0]);
}

const order = JSON.parse(readFileSync(`${ROOT}/puzzles/order.json`, 'utf8'));

const on = await visit(COPY, { previewPort: 4361, cdpPort: 9361 }, 'jsdaily.org');
check("with an ID, only Umami's script is loaded, from this site's own /jsd/", on.asked.every((url) => url === '/jsd/s.js'), on.asked.join());
check('on every one of the 4 pages opened, so each is counted', on.asked.length === 4, String(on.asked.length));
check('with the ID, page views left on, and events sent to /jsd/ too', on.tag?.websiteId === ID && !('autoTrack' in on.tag) && on.tag.hostUrl === '/jsd', JSON.stringify(on.tag));
check('a headless browser is tagged "automated", an ordinary one "browser"', on.automated?.tag === 'automated' && on.tag?.tag === 'browser', `${on.automated?.tag}, ${on.tag?.tag}`);
check('opening a page, or an event made by a script, is not an active visitor', on.quiet.length === 0, JSON.stringify(on.quiet));
const expected = [
  ['visitor_active'],
  ['bug_started', { bug: 1 }],
  ['puzzle_finished', { bug: 1, found: true, tries: 1 }],
  ['result_shared', { of: 'bug 1' }],
  ['bug_started', { bug: 2 }],
  ['puzzle_finished', { bug: 2, found: true, tries: 1 }],
  ['played_3_days'],
  ['finished_all', { bugs: order.length }],
  ['result_shared', { of: 'all bugs' }],
];
check('each event is sent once, with nothing extra', JSON.stringify(on.sent.map((event) => event.filter(Boolean))) === JSON.stringify(expected), JSON.stringify(on.sent));
check('the About page names Umami', on.about.includes('Umami') && !on.about.includes('no analytics'));

const late = await lateVisit(COPY, { previewPort: 4364, cdpPort: 9364 }, 'jsdaily.org');
check('after Umami was blocked, the same page can still send', late[0] === 'result_shared', late.join());
check('and what it was not told is told later, once',
  late.slice(1).sort().join() === 'finished_all,played_3_days,visitor_active', late.join());

const local = await openSite(COPY, { previewPort: 4363, cdpPort: 9363 });
await local.open('/');
await local.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 50, y: 60 });
await pause();
check('on localhost nothing is loaded', local.asked.length === 0, local.asked.join());
await local.server.stop();

if (UMAMI_WEBSITE_ID) {
  check('the website ID looks right', /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(UMAMI_WEBSITE_ID), UMAMI_WEBSITE_ID);
} else {
  const off = await visit(ROOT, { previewPort: 4362, cdpPort: 9362 }, 'jsdaily.org');
  check('without an ID, nothing is loaded and nothing is sent', off.asked.length === 0 && off.sent.length === 0, off.asked.join());
  check('and the About page says there are no analytics', off.about.includes('no analytics') && !off.about.includes('Umami'));
}

rmSync(COPY, { recursive: true, force: true });
console.log(failed ? `\n  ${RED}${failed} analytics check(s) failed${OFF}\n` : `\n  ${GREEN}analytics OK${OFF}\n`);
process.exit(failed ? 1 : 0);
