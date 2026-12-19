import { archiveNumbers, indexFor, keyForNumber, numberFor } from '../lib/day.js';
import { MAX_TRIES } from '../lib/grade.js';
import { browserStorage, load } from '../lib/store.js';
import { leafHtml, longDate } from './leaf.js';
import { link, now } from './now.js';

const list = document.querySelector('[data-past]');
const puzzles = JSON.parse(list.dataset.puzzles);

function draw() {
  const data = load(browserStorage());
  const numbers = archiveNumbers(numberFor(now()), puzzles.length);

  list.innerHTML = numbers.map((n) => {
    const [title, difficulty] = puzzles[indexFor(n, puzzles.length)];
    const key = keyForNumber(n);
    const game = data.games[n];
    const score = !game ? '' :
      game.status === 'won' ? `<span class="score won">Found ${game.guesses.length}/${MAX_TRIES}</span>` :
      game.status === 'lost' ? '<span class="score lost">Missed</span>' :
      '<span class="score">Started</span>';
    return `<li><a href="${link(`/puzzle/?n=${n}`)}">
      <span class="leaf small" aria-hidden="true">${leafHtml(key)}</span>
      <span class="name">${title}<small><span class="sr-only">${longDate(key)}, </span>#${n}, ${difficulty}</small></span>
      ${score}
    </a></li>`;
  }).join('');

  if (!numbers.length) {
    document.querySelector('[data-summary]').textContent =
      'Nothing here yet. The first bug is out today, and it moves here tomorrow.';
  }
}

draw();
window.addEventListener('pageshow', (event) => { if (event.persisted) draw(); });
