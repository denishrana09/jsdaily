import { countdown, indexFor, keyForNumber, keyFromSerial, numberFor, serialOf } from '../lib/day.js';
import { MAX_TRIES, guess, newGame, shareText, triesLeft } from '../lib/grade.js';
import { bestStreak, browserStorage, daysPlayed, lastWeek, load, record, save, streak } from '../lib/store.js';
import { track } from '../lib/track.js';
import { leafHtml, longDate } from './leaf.js';
import { link, now } from './now.js';

const root = document.querySelector('[data-game]');
const el = Object.fromEntries(
  ['notice', 'leaf', 'title', 'meta', 'brief', 'form', 'file', 'rows', 'actions', 'status', 'tries', 'submit', 'result']
    .map((name) => [name, root.querySelector(`[data-${name}]`)]));

const isDaily = root.dataset.game === 'today';
const count = Number(root.dataset.count);
const openedOn = numberFor(now());
const asked = Number(new URLSearchParams(location.search).get('n'));
const n = isDaily ? openedOn : asked;

let puzzle;
let game;
let memory;  // used when the browser won't let us save

const readData = () => memory ?? load(browserStorage());

/* ---------- starting ---------- */

async function start() {
  if (!isDaily) {
    if (asked === openedOn) return location.replace(link('/'));
    if (!Number.isInteger(asked) || asked < 1 || asked > openedOn) return showMissing();
  }
  try {
    const response = await fetch(`/data/${indexFor(n, count)}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    puzzle = await response.json();
  } catch {
    return showProblem();
  }
  game = readData().games[n] ?? newGame();
  root.classList.remove('loading');
  drawPuzzle();
  // A saved game is drawn as it was left, without the animations.
  game.guesses.forEach((line, i) => {
    const won = game.status === 'won' && i === game.guesses.length - 1;
    if (!won) drawMiss(line, i);
  });
  drawStatus();
  if (game.status !== 'playing') finish();
}

function showMissing() {
  root.classList.remove('loading');
  el.title.textContent = 'This bug is not out yet';
  el.brief.innerHTML = `Try <a href="${link('/')}">today's bug</a> or pick one from <a href="${link('/archive/')}">the archive</a>.`;
  el.leaf.remove();
  el.form.remove();
}

function showProblem() {
  root.classList.remove('loading');
  el.title.textContent = 'The puzzle did not load';
  el.brief.textContent = 'Check your connection, then try again.';
  el.leaf.remove();
  el.form.hidden = true;
  notice('', 'Try again', () => location.reload());
}

function notice(text, label, action) {
  el.notice.innerHTML = '<span></span><button class="btn plain" type="button"></button>';
  el.notice.firstChild.textContent = text;
  el.notice.lastChild.textContent = label;
  el.notice.lastChild.onclick = action;
  el.notice.hidden = false;
}

/* ---------- drawing the puzzle ---------- */

function rowHtml({ html, indent }, number) {
  return `<span class="no" aria-hidden="true">${number}</span><code class="src" style="--in:${indent}">${html}</code>`;
}

function drawPuzzle() {
  const key = keyForNumber(n);
  el.leaf.innerHTML = leafHtml(key);
  el.title.textContent = puzzle.title;
  el.meta.innerHTML = `Bug #${n}, ${puzzle.difficulty}<span class="date">, ${longDate(key)}</span>`;
  el.brief.innerHTML = puzzle.brief;
  el.file.textContent = puzzle.file;
  // Each line is a label around a radio button. That gives arrow keys, Enter to
  // submit and screen reader support without any script.
  el.rows.innerHTML = puzzle.lines.map((line, i) => (line.pick
    ? `<label class="row pick" data-line="${i + 1}"><input type="radio" name="line" value="${i + 1}" aria-label="Line ${i + 1}">${rowHtml(line, i + 1)}</label>`
    : `<div class="row" data-line="${i + 1}">${rowHtml(line, i + 1)}</div>`)).join('');
  // aria-label replaces a label's text, so put the code in it as well.
  el.rows.querySelectorAll('input').forEach((input) => {
    input.setAttribute('aria-label', `Line ${input.value}: ${input.parentNode.querySelector('.src').textContent}`);
  });
}

const rowOf = (line) => el.rows.querySelector(`[data-line="${line}"]`);
const picked = () => Number(el.rows.querySelector('input:checked')?.value ?? 0);

function drawStatus() {
  const used = game.guesses.length;
  const playing = game.status === 'playing';
  el.tries.innerHTML = Array.from({ length: MAX_TRIES }, (_, i) => {
    const state = i >= used ? '' : game.status === 'won' && i === used - 1 ? 'hit' : 'miss';
    return `<i class="${state}"></i>`;
  }).join('');
  const line = picked();
  el.submit.disabled = playing && !line;
  el.submit.textContent = !playing ? 'See why it breaks' : line ? `Check line ${line}` : 'Pick a line';
  if (!playing) {
    el.status.textContent = game.status === 'won' ? `Line ${game.guesses.at(-1)}. You found it.` : `It was line ${puzzle.bugLine}.`;
  } else if (used) {
    const left = triesLeft(game);
    el.status.textContent = `Not line ${game.guesses.at(-1)}. ${left === 1 ? 'Last try.' : `${left} tries left.`}`;
  }
}

function drawMiss(line, i, animate = false) {
  const row = rowOf(line);
  row.classList.add('miss');
  row.classList.remove('pick');
  const input = row.querySelector('input');
  input.checked = false;
  input.disabled = true;
  const note = puzzle.notes[line] ?? 'This line does what it should.';
  const report = i === 0 ? `<div class="report"><b>Bug report:</b> ${puzzle.report}</div>` : '';
  row.insertAdjacentHTML('afterend', `<div class="remark"><strong>Not this one.</strong> ${note}${report}</div>`);
  if (animate) {
    row.classList.add('shake');
    row.nextElementSibling.classList.add('pop');
    reveal(row.nextElementSibling);
  }
}

/** Scrolls only if needed, and keeps clear of the bar at the bottom on a phone. */
function reveal(node) {
  const box = node.getBoundingClientRect();
  const bar = getComputedStyle(el.actions).position === 'sticky' ? el.actions.offsetHeight : 0;
  const over = box.bottom + 16 - (innerHeight - bar);
  if (over > 0) scrollBy({ top: over, behavior: 'smooth' });
  else if (box.top < 60) scrollBy({ top: box.top - 60, behavior: 'smooth' });
}

/* ---------- playing ---------- */

el.rows.addEventListener('change', drawStatus);

el.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!game) return;
  if (game.status !== 'playing') {
    const heading = el.result.querySelector('h2');
    heading.focus({ preventScroll: true });
    el.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const line = picked();
  if (!line) return;
  play(line);
});

function play(line) {
  // Read again first: the same puzzle may have been played in another tab.
  const data = readData();
  const saved = data.games[n];
  if (saved && saved.guesses.length > game.guesses.length) return location.reload();

  game = guess(game, puzzle, line);
  const time = now();
  let next = record(data, n, game, {
    today: keyFromSerial(serialOf(time)),
    todayNumber: numberFor(time),
    openedAsToday: isDaily,
  });
  const done = game.status !== 'playing';

  if (done) {
    track('puzzle_finished', { n, found: game.status === 'won', tries: game.guesses.length, daily: next.games[n].onTime });
    if (daysPlayed(next) >= 3 && !next.sent.includes('played_3_days')) {
      next = { ...next, sent: [...next.sent, 'played_3_days'] };
      track('played_3_days');
    }
  }
  if (memory || !save(browserStorage(), next)) memory = next;

  if (game.status !== 'won') drawMiss(line, game.guesses.length - 1, !done);
  drawStatus();
  if (done) finish(true);
  keepFocus(line, done);
}

/**
 * The line just checked is disabled now, which would drop a keyboard player back
 * to the top of the page. Put them on the next line, or at the result.
 */
function keepFocus(line, done) {
  const open = [...el.rows.querySelectorAll('input:enabled')];
  const target = done
    ? (el.actions.hidden ? el.result.querySelector('h2') : el.submit)
    : open.find((input) => Number(input.value) > line) ?? open.at(-1);
  target?.focus({ preventScroll: true });
}

/* ---------- the result ---------- */

function finish(animate = false) {
  el.rows.querySelectorAll('input').forEach((input) => { input.checked = false; input.disabled = true; });
  el.rows.querySelectorAll('.pick').forEach((row) => row.classList.remove('pick'));

  const bug = rowOf(puzzle.bugLine);
  bug.classList.add(puzzle.removed.length ? 'bug' : 'found');
  puzzle.removed.forEach((line) => rowOf(line).classList.add('bug'));
  // Last first, so each new line lands below its own row.
  [...puzzle.added].reverse().forEach((line) => {
    const row = `<div class="row new"><span class="no" aria-label="Fixed line">+</span><code class="src" style="--in:${line.indent}">${line.html}</code></div>`;
    if (line.after) rowOf(line.after).insertAdjacentHTML('afterend', row);
    else el.rows.insertAdjacentHTML('afterbegin', row);
  });
  if (animate) {
    el.rows.querySelectorAll('.new').forEach((row) => row.classList.add('pop'));
  }

  const heading = game.status === 'lost' ? 'This one got away'
    : ['Found it first try', 'Found it second try', 'Found it, last try'][game.guesses.length - 1];
  // Some bugs can fairly be pinned on either of two lines.
  const last = game.guesses.at(-1);
  const other = game.status === 'won' && last !== puzzle.bugLine;
  if (other) rowOf(last).classList.add('found');
  const { input, expected, actual } = puzzle.example;
  el.result.innerHTML = `
    <h2 tabindex="-1">${heading}</h2>
    ${other ? `<p>Line ${last} is a fair answer too. The fix here changes line ${puzzle.bugLine}, but it is the same bug.</p>` : ''}
    <h3>What goes wrong${other ? '' : ` on line ${puzzle.bugLine}`}</h3>
    <p>${puzzle.why}</p>
    <dl>
      <div><dt>With</dt><dd>${input}</dd></div>
      <div><dt>You want</dt><dd>${expected}</dd></div>
      <div><dt>You get</dt><dd>${actual}</dd></div>
    </dl>
    <h3>The fix</h3>
    <p>${puzzle.fix}</p>
    <button class="btn share" type="button" data-share>Share your result</button>
    <span class="shared" data-shared role="status"></span>
    <div class="week" data-week></div>
    <p class="next" data-next></p>`;
  el.result.hidden = false;
  hideActionsIfWide();
  el.result.querySelector('[data-share]').addEventListener('click', share);
  drawWeek();
  tick();
  if (animate) {
    // On a wide screen the result sits beside the code, so its heading comes first.
    // Measured last, once the panel has its full height.
    const title = el.result.querySelector('h2');
    const fix = bug.nextElementSibling;
    const titleIsAbove = el.actions.hidden && title.getBoundingClientRect().top < 16;
    reveal(titleIsAbove ? title : fix?.matches('.new') ? fix : bug);
  }
}

/** On a phone the bar stays, as a way down to the result. On a wide screen the result is in view. */
function hideActionsIfWide() {
  el.actions.hidden = !matchMedia('(max-width: 900px)').matches;
}

function drawWeek() {
  const time = now();
  const today = numberFor(time);
  const data = readData();
  const days = streak(data, today);
  const best = bestStreak(data);
  const words = { won: 'found', lost: 'played, not found', missed: 'not played', none: 'before the first bug' };
  el.result.querySelector('[data-week]').innerHTML = `
    <div class="streak"><b>${days === 0 ? 'No streak yet' : `${days} day${days === 1 ? '' : 's'} in a row`}</b>
      ${best > 1 ? `<span>Best: ${best}</span>` : ''}</div>
    <ul class="days">${lastWeek(data, today, keyFromSerial(serialOf(time))).map((day) => {
      const date = new Date(`${day.key}T12:00`);
      const mark = day.state === 'won' ? '✓' : day.state === 'lost' ? '✗' : '';
      return `<li class="${day.state}"><i aria-hidden="true">${mark}</i><span aria-hidden="true">${date.toLocaleDateString('en', { weekday: 'narrow' })}</span><span class="sr-only">${longDate(day.key)}: ${words[day.state]}</span></li>`;
    }).join('')}</ul>`;
}

async function share() {
  const out = el.result.querySelector('[data-shared]');
  const text = shareText({
    n, game, url: 'https://jsdaily.org',
    streak: isDaily ? streak(readData(), numberFor(now())) : 0,
  });
  // The share sheet is for phones. On a computer, pasting is quicker.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return; } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    out.textContent = `Copied. Paste it anywhere:\n${text}`;
  } catch {
    out.textContent = `Copy this:\n${text}`;
  }
}

/* ---------- midnight ---------- */

function tick() {
  const time = now();
  const next = el.result.querySelector('[data-next]');
  if (next) {
    next.innerHTML = isDaily
      ? (numberFor(time) === openedOn
        ? `Next bug in <b>${countdown(time)}</b>. Until then, try <a href="${link('/archive/')}">past bugs</a>.`
        : `<a href="${link('/')}">The next bug is ready</a>.`)
      : `<a href="${link('/archive/')}">More past bugs</a> or <a href="${link('/')}">today's bug</a>.`;
  }
  if (isDaily && game && numberFor(time) !== openedOn && el.notice.hidden) {
    // Nothing to lose yet, so just move on. Otherwise let them finish.
    if (!game.guesses.length && document.visibilityState === 'visible' && !picked()) return location.reload();
    notice('A new day has started, and so has a new bug.', 'Play it', () => location.reload());
  }
}

setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });
window.addEventListener('resize', () => { if (game && game.status !== 'playing') hideActionsIfWide(); });

start();
