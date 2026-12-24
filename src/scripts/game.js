import { dayKey } from '../lib/day.js';
import { MAX_TRIES, guess, newGame, shareText, triesLeft } from '../lib/grade.js';
import { bugPath } from '../lib/paths.js';
import { fixHtml, leafHtml, metaText, rowsHtml } from '../lib/render.js';
import {
  bestStreak, browserStorage, finishedDays, isFinished, lastWeek, load, nextBug, record, save, streak,
} from '../lib/store.js';
import { track } from '../lib/track.js';
import { showFinish } from './finish.js';
import { keepDate, now } from './now.js';
import { SITE, share } from './share.js';

const root = document.querySelector('[data-game]');
const el = Object.fromEntries(
  ['notice', 'leaf', 'title', 'meta', 'brief', 'form', 'file', 'rows', 'actions', 'status', 'tries', 'submit', 'result']
    .map((name) => [name, root.querySelector(`[data-${name}]`)]));

const count = Number(root.dataset.count);
const built = Number(root.dataset.n); // the bug already in the page

let memory;  // used when the browser won't let us save
const readData = () => memory ?? load(browserStorage());

const store = (data) => { if (memory || !save(browserStorage(), data)) memory = data; };

/** The home page plays the lowest unfinished bug, and has none once all are done. */
const n = root.dataset.game === 'home' ? nextBug(readData(), count) : built;

let puzzle;
let game;

/* ---------- starting ---------- */

async function start() {
  if (n === null) {
    root.remove();
    showFinish(readData(), count);
    tellMilestones(); // in case the last bug's page could not
    return keepDate();
  }
  if (n !== built) root.classList.add('loading');
  try {
    const response = await fetch(`/data/${n}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    puzzle = await response.json();
  } catch {
    return showProblem();
  }
  if (n !== built) drawPuzzle();
  game = readData().games[n] ?? newGame();
  root.classList.remove('loading');
  // A saved game is drawn as it was left, without the animations.
  game.guesses.forEach((line, i) => {
    const won = game.status === 'won' && i === game.guesses.length - 1;
    if (!won) drawMiss(line, i);
  });
  drawStatus();
  if (isFinished(game)) finish();
  keepDate();
  root.dataset.ready = '';
}

function showProblem() {
  root.classList.remove('loading');
  el.title.textContent = 'The puzzle did not load';
  el.brief.textContent = 'Check your connection, then try again.';
  el.meta.textContent = '';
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

function drawPuzzle() {
  el.leaf.innerHTML = leafHtml(n);
  el.title.textContent = puzzle.title;
  el.meta.textContent = metaText(puzzle, n, count);
  el.brief.innerHTML = puzzle.brief;
  el.file.textContent = puzzle.file;
  el.rows.innerHTML = rowsHtml(puzzle.lines);
}

const rowOf = (line) => el.rows.querySelector(`[data-line="${line}"]`);
const picked = () => Number(el.rows.querySelector('input:checked')?.value ?? 0);

function drawStatus() {
  const used = game.guesses.length;
  const playing = !isFinished(game);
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

el.rows.addEventListener('change', () => { if (game) drawStatus(); });

el.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!game) return;
  if (isFinished(game)) {
    const heading = el.result.querySelector('h2');
    heading.focus({ preventScroll: true });
    el.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const line = picked();
  if (!line) return;
  play(line);
});

/** True if this bug has moved on since it was drawn here. */
const isStale = (data) =>
  String(data.games[n]?.guesses ?? []) !== String(game.guesses);

function play(line) {
  // Read again first: the same puzzle may have been played in another tab.
  const data = readData();
  if (isStale(data)) return location.reload();

  game = guess(game, puzzle, line);
  const next = record(data, n, game, dayKey(now()));
  const done = isFinished(game);

  if (game.guesses.length === 1) track('bug_started', { bug: n });
  if (done) {
    track('puzzle_finished', { bug: n, found: game.status === 'won', tries: game.guesses.length });
  }
  store(next);
  if (done) tellMilestones();

  if (game.status !== 'won') drawMiss(line, game.guesses.length - 1, !done);
  drawStatus();
  if (done) finish(true);
  keepFocus(line, done);
}

/** Sends the once-per-browser events that are due, and remembers only those that were sent. */
async function tellMilestones() {
  const once = async (key, ...event) => {
    if (readData().sent.includes(key) || !(await track(...event))) return;
    const data = readData(); // again: another bug may have been played meanwhile
    store({ ...data, sent: [...data.sent, key] });
  };
  const data = readData();
  if (finishedDays(data).size >= 3) await once('played_3_days', 'played_3_days');
  if (nextBug(data, count) === null) await once(`finished_all_${count}`, 'finished_all', { bugs: count });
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
    if (line.after) rowOf(line.after).insertAdjacentHTML('afterend', fixHtml(line));
    else el.rows.insertAdjacentHTML('afterbegin', fixHtml(line));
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
    <div class="next" data-next></div>`;
  el.result.hidden = false;
  hideActionsIfWide();
  el.result.querySelector('[data-share]').addEventListener('click', shareResult);
  drawProgress();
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

/** The parts of the result that depend on today and on the other bugs. */
function drawProgress() {
  const data = readData();
  const today = dayKey(now());
  const days = streak(data, today);
  const best = bestStreak(data, today);
  const words = { won: 'bug found', lost: 'played, not found', missed: 'not played' };
  el.result.querySelector('[data-week]').innerHTML = `
    <div class="streak"><b>${days === 0 ? 'No streak yet' : `${days} day${days === 1 ? '' : 's'} in a row`}</b>
      ${best > 1 ? `<span>Best: ${best}</span>` : ''}</div>
    <ul class="days">${lastWeek(data, today).map(({ day, state }) => {
      const date = new Date(`${day}T12:00`);
      const mark = state === 'won' ? '✓' : state === 'lost' ? '✗' : '';
      const name = date.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
      return `<li class="${state}"><i aria-hidden="true">${mark}</i><span aria-hidden="true">${date.toLocaleDateString('en', { weekday: 'narrow' })}</span><span class="sr-only">${name}: ${words[state]}</span></li>`;
    }).join('')}</ul>`;

  const next = nextBug(data, count);
  const doneToday = finishedDays(data).has(today);
  el.result.querySelector('[data-next]').innerHTML = next === null
    ? `<p>That's all ${count} bugs finished.</p><a class="btn plain" href="/">See all your results</a>`
    : `<p>${doneToday
      ? "Today's bug is done. Come back tomorrow to keep your streak, or carry on now."
      : "You haven't played today's bug yet."}</p>
      <a class="btn plain" href="${bugPath(next)}">Play bug ${next}</a>`;
  keepDate();
}

async function shareResult() {
  const data = readData();
  const today = dayKey(now());
  const text = shareText({
    n, game, url: `${SITE}${bugPath(n)}`,
    streak: data.games[n]?.day === today ? streak(data, today) : 0,
  });
  if (await share(text, el.result.querySelector('[data-shared]'))) track('result_shared', { of: `bug ${n}` });
}

/* ---------- coming back to an open tab ---------- */

/** Bugs may have been played elsewhere since, or a new day may have started. */
function refresh() {
  if (!game) return; // still loading, or showing the finish screen
  if (isStale(readData())) return location.reload();
  if (isFinished(game)) drawProgress();
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
window.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
window.addEventListener('resize', () => { if (game && isFinished(game)) hideActionsIfWide(); });

start();
