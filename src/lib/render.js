// HTML for a puzzle, used by the build for the first view and by the page when
// it has to show another bug.

export const leafHtml = (n) => `<b>Bug</b><span>${n}</span>`;

export const metaText = (puzzle, n, count) => `Bug ${n} of ${count}, ${puzzle.difficulty}`;

const codeHtml = ({ html, indent }, number) =>
  `<span class="no" aria-hidden="true">${number}</span><code class="src" style="--in:${indent}">${html}</code>`;

/**
 * Each line is a label around a radio button. That gives arrow keys, Enter to
 * submit and screen reader support without any script. An aria-label replaces
 * the label's own text, so the code is in it as well.
 */
export const rowsHtml = (lines) => lines.map((line, i) => {
  const n = i + 1;
  if (!line.pick) return `<div class="row" data-line="${n}">${codeHtml(line, n)}</div>`;
  const code = line.html.replace(/<[^>]*>/g, '').replace(/"/g, '&quot;');
  return `<label class="row pick" data-line="${n}"><input type="radio" name="line" value="${n}" aria-label="Line ${n}: ${code}">${codeHtml(line, n)}</label>`;
}).join('');

/** A line of the fix, shown below the line it replaces. */
export const fixHtml = ({ html, indent }) =>
  `<div class="row new"><span class="no" aria-label="Fixed line">+</span><code class="src" style="--in:${indent}">${html}</code></div>`;
