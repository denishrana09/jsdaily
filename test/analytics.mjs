// Analytics are off in the repo, so this builds a copy with a made-up website ID
// and checks what is loaded, what is sent, and what the About page says. The
// browser never reaches Umami: every request to it is answered here.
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

/** Plays in a browser that answers for Umami itself. Returns what it was asked for and sent. */
async function visit(project, ports, host) {
  const { send, on, evaluate, base, server } = await openChrome({
    ...ports, profile: `jsdaily-analytics-${Date.now()}`, root: project, host,
  });
  const asked = [];
  const FAKE = `window.sent = JSON.parse(sessionStorage.sent ?? '[]');
    window.tag = { ...document.currentScript.dataset };
    window.umami = { track: async (...event) => { sent.push(event); sessionStorage.sent = JSON.stringify(sent); } };`;
  on('Fetch.requestPaused', ({ requestId, request }) => {
    if (new URL(request.url).host === new URL(base).host) return send('Fetch.continueRequest', { requestId });
    asked.push(request.url);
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
  const finish = async (n) => {
    const { bugLine } = JSON.parse(readFileSync(`${ROOT}/puzzles/${order[n - 1]}/puzzle.json`, 'utf8'));
    await js(`(document.querySelector('[data-line="${bugLine}"]').click(), document.querySelector('[data-submit]').click(), 1)`);
    await until(evaluate, `document.querySelector('.result h2')`);
  };

  await open('/about/');
  const about = await js(`document.querySelector('.prose').textContent`);
  await open('/');
  const before = asked.length;
  await finish(1);
  // Two earlier days and every other bug, so this one finish is the third day and the last bug.
  const games = Object.fromEntries(order.map((_, i) => [i + 1, { guesses: [1], status: 'won', day: i % 2 ? '2026-01-01' : '2026-01-02' }]));
  delete games[2];
  await js(`(localStorage.setItem('jsdaily.v1', JSON.stringify({ games: ${JSON.stringify(games)}, sent: [] })), 1)`);
  await open(bugPath(2));
  await finish(2);
  await until(evaluate, `JSON.parse(sessionStorage.sent ?? '[]').length === 4`, { tries: 20 });
  const result = {
    about, asked, before,
    sent: await js(`JSON.parse(sessionStorage.sent ?? '[]')`),
    tag: await js(`window.tag ?? null`),
  };
  await server.stop();
  return result;
}

const order = JSON.parse(readFileSync(`${ROOT}/puzzles/order.json`, 'utf8'));

const on = await visit(COPY, { previewPort: 4361, cdpPort: 9361 }, 'jsdaily.org');
check('with an ID, only the Umami script is loaded', on.asked.length > 0 && on.asked.every((url) => url === 'https://cloud.umami.is/script.js'), on.asked.join());
check('and not before there is something to send', on.before === 0);
check('with the ID, for jsdaily.org only, and without page views', on.tag?.websiteId === ID && on.tag.domains === 'jsdaily.org' && on.tag.autoTrack === 'false', JSON.stringify(on.tag));
const expected = [
  ['puzzle_finished', { bug: 1, found: true, tries: 1 }],
  ['puzzle_finished', { bug: 2, found: true, tries: 1 }],
  ['played_3_days'],
  ['finished_all', { bugs: order.length }],
];
check('the three events are sent, with nothing extra', JSON.stringify(on.sent.map((event) => event.filter(Boolean))) === JSON.stringify(expected), JSON.stringify(on.sent));
check('the About page names Umami', on.about.includes('Umami') && !on.about.includes('no analytics'));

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
