// Small helpers about lines of code, shared by the build and the puzzle checks.

/** Blank lines, lone brackets and comments cannot be the answer, so cannot be picked. */
export const isPickable = (text) => /[\w[]/.test(text) && !/^\s*(\/\/|\/\*|\*)/.test(text);

/**
 * Compares two lists of lines. Line numbers count from 1.
 * @returns {{ removed: number[], added: { after: number, line: number }[] }}
 *   `removed` are lines of `before`; each added line of `after` is shown below
 *   line `after` of the original.
 */
export function diffLines(before, after) {
  const rows = before.length;
  const cols = after.length;
  const common = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(0));
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      common[i][j] = before[i] === after[j]
        ? common[i + 1][j + 1] + 1
        : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const removed = [];
  const added = [];
  let i = 0;
  let j = 0;
  while (i < rows || j < cols) {
    if (i < rows && j < cols && before[i] === after[j]) { i++; j++; }
    else if (i < rows && (j >= cols || common[i + 1][j] >= common[i][j + 1])) { removed.push(i + 1); i++; }
    else { added.push({ after: i, line: j + 1 }); j++; }
  }
  return { removed, added };
}
