// Reads both palettes out of global.css and checks that text is readable on the
// backgrounds it is really painted on.

import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const green = (s) => `\x1b[32m${s}\x1b[0m`;
let failed = 0;

function check(label, ok, detail = '') {
  if (ok) return console.log(`  ${green('ok')}    ${label}`);
  failed++;
  console.log(`  \x1b[31mFAIL\x1b[0m  ${label}${detail ? `\n        ${detail}` : ''}`);
}

/** Pull `--name: value;` pairs out of the block that starts at `selector`. */
function palette(selector) {
  const at = css.indexOf(selector);
  if (at < 0) throw new Error(`no ${selector} block in global.css`);
  const body = css.slice(at, css.indexOf('}', at));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()])
  );
}

const channels = (hex) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
};
const luminance = (hex) => {
  const [r, g, b] = channels(hex).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (fg, bg) => {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
};

// Text colours, and the contrast each needs. 4.5 is WCAG AA for body text.
const FOREGROUNDS = { text: 4.5, 'text-soft': 4.5, muted: 4.5, link: 4.5, good: 4.5, bad: 4.5 };

// Text on a coloured background rather than on one of the plain surfaces.
const PAIRS = [['on-marker', 'marker'], ['text', 'marker-soft'], ['text', 'good-soft'], ['text', 'bad-soft'], ['good', 'good-soft'], ['muted', 'marker-soft'], ['muted', 'bad-soft']];

for (const [name, selector] of [
  ['dark', ":root,\n:root[data-theme='dark']"],
  ['light', ":root[data-theme='light']"],
]) {
  const p = palette(selector);
  const surfaces = [p.bg, p.panel, p['panel-2']];
  check(`${name}: palette parsed`, Boolean(p.bg && p.panel && p['panel-2']));

  const bad = [];
  for (const [token, floor] of Object.entries(FOREGROUNDS)) {
    const value = p[token];
    if (!value) { bad.push(`${token} is missing`); continue; }
    if (!value.startsWith('#')) continue; // rgba() tokens are overlays, not text
    const worst = Math.min(...surfaces.map((s) => ratio(value, s)));
    if (worst < floor) bad.push(`--${token} ${value} = ${worst.toFixed(2)} (needs ${floor})`);
  }
  check(`${name}: every foreground token clears its contrast floor`, bad.length === 0,
    bad.join('\n        '));

  for (const [fg, bg] of PAIRS) {
    const got = ratio(p[fg], p[bg]);
    check(`${name}: ${fg} on ${bg}`, got >= 4.5, got.toFixed(2));
  }
}

// Both blocks must define the same tokens, or switching theme leaves a value
// inherited from the other one and the bug only appears in a single component.
const dark = palette(":root,\n:root[data-theme='dark']");
const light = palette(":root[data-theme='light']");
const onlyDark = Object.keys(dark).filter((k) => !(k in light));
check('the light palette defines every token the dark one does', onlyDark.length === 0,
  onlyDark.map((k) => `--${k}`).join(', '));

console.log(failed ? `\n  \x1b[31m${failed} contrast check(s) failed\x1b[0m\n` : `\n  ${green('contrast OK')}\n`);
process.exit(failed ? 1 : 0);
