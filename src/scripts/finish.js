import { dayKey } from '../lib/day.js';
import { shareAllText } from '../lib/grade.js';
import { bugPath } from '../lib/paths.js';
import { bestStreak, totals } from '../lib/store.js';
import { track } from '../lib/track.js';
import { now } from './now.js';
import { SITE, share } from './share.js';

/** The home page once every bug is finished. */
export function showFinish(data, count) {
  const { byTry, found } = totals(data, count);
  const best = bestStreak(data, dayKey(now()));
  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  const words = ['', 'found first try', 'found second try', 'found third try'];
  const el = document.querySelector('[data-finish]');

  el.innerHTML = `
    <h1>You've finished all ${count} bugs</h1>
    <p>${found === count ? 'And you found every one of them.' : `You found ${found} of them.`} More bugs are coming.</p>
    <dl>
      <div><dt>First try</dt><dd>${byTry[0]}</dd></div>
      <div><dt>Second try</dt><dd>${byTry[1]}</dd></div>
      <div><dt>Third try</dt><dd>${byTry[2]}</dd></div>
      <div><dt>Missed</dt><dd>${count - found}</dd></div>
      <div><dt>Best streak</dt><dd>${best} day${best === 1 ? '' : 's'}</dd></div>
    </dl>
    <button class="btn" type="button" data-share>Share your results</button>
    <span class="shared" data-shared role="status"></span>
    <h2>Your results</h2>
    <ol class="all">${numbers.map((n) => {
      const { status, guesses } = data.games[n];
      const won = status === 'won';
      return `<li><a class="${status}" href="${bugPath(n)}" aria-label="Bug ${n}, ${won ? words[guesses.length] : 'missed'}">${n}<i aria-hidden="true">${won ? '●'.repeat(guesses.length) : '✗'}</i></a></li>`;
    }).join('')}</ol>
    <p class="key">One dot for each try, ✗ for a miss. Open a bug to read about it again.</p>`;

  el.querySelector('[data-share]').addEventListener('click', async () => {
    const text = shareAllText({ count, found, firstTry: byTry[0], url: SITE });
    if (await share(text, el.querySelector('[data-shared]'))) track('result_shared', { of: 'all bugs' });
  });
  document.querySelector('[data-intro]').remove();
  el.hidden = false;
}
