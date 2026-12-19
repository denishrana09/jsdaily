// The rules of one game, with no page and no storage, so they can be tested.

export const MAX_TRIES = 3;

export const newGame = () => ({ guesses: [], status: 'playing' });

/** True if this line counts as the bug. */
export const isBug = (puzzle, line) => line === puzzle.bugLine || (puzzle.alsoAccept ?? []).includes(line);

/**
 * Applies one guess and returns the new game. The same game comes back for a
 * guess that should not cost a try: a finished game, or a line already ruled out.
 */
export function guess(game, puzzle, line) {
  if (game.status !== 'playing' || game.guesses.includes(line)) return game;
  const guesses = [...game.guesses, line];
  if (isBug(puzzle, line)) return { guesses, status: 'won' };
  return { guesses, status: guesses.length >= MAX_TRIES ? 'lost' : 'playing' };
}

export const triesLeft = (game) => MAX_TRIES - game.guesses.length;

/** The squares in the shared result: red for a miss, green for the bug. */
export function squares(game) {
  const marks = game.guesses.map((_, i) =>
    game.status === 'won' && i === game.guesses.length - 1 ? '🟩' : '🟥');
  while (marks.length < MAX_TRIES) marks.push('⬜');
  return marks.join('');
}

/** What the share button copies. Never mentions a line, the code or the topic. */
export function shareText({ n, game, streak, url }) {
  const score = game.status === 'won' ? game.guesses.length : 'X';
  return [
    `JSDaily #${n} 🐛 ${score}/${MAX_TRIES}`,
    squares(game) + (streak > 1 ? ` 🔥 ${streak} days` : ''),
    url,
  ].join('\n');
}

/** The same for the finish screen. */
export function shareAllText({ count, found, firstTry, url }) {
  return [
    `JSDaily 🐛 I finished all ${count} bugs`,
    `Found ${found}/${count}, ${firstTry} on the first try`,
    url,
  ].join('\n');
}
