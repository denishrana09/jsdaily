import { MAX_TRIES } from '../lib/grade.js';
import { browserStorage, isFinished, load } from '../lib/store.js';
import { keepDate } from './now.js';

const scores = [...document.querySelectorAll('[data-score]')];

function draw() {
  const { games } = load(browserStorage());
  let finished = 0;
  let found = 0;
  for (const score of scores) {
    const game = games[score.dataset.score];
    if (isFinished(game)) finished++;
    if (game?.status === 'won') found++;
    score.className = `score ${game?.status ?? ''}`;
    score.textContent = !game ? 'Not played'
      : game.status === 'won' ? `Found ${game.guesses.length}/${MAX_TRIES}`
      : game.status === 'lost' ? 'Missed'
      : 'Started';
  }
  if (finished) {
    document.querySelector('[data-summary]').textContent = finished === scores.length
      ? `You've finished all ${finished} and found ${found}.`
      : `You've finished ${finished} of ${scores.length} and found ${found}. Play the rest in any order.`;
  }
}

draw();
keepDate();
window.addEventListener('pageshow', (event) => { if (event.persisted) draw(); });
