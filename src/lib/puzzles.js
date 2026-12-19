// Reads puzzles/ at build time and turns each into the data the page needs.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { codeToTokens } from 'shiki';

import { diffLines, isPickable } from './code.js';

const ROOT = join(process.cwd(), 'puzzles');
const THEMES = { light: 'github-light', dark: 'github-dark' };

/** Folder names in order of bug number: the first is bug 1. */
export const ORDER = JSON.parse(readFileSync(join(ROOT, 'order.json'), 'utf8'));

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain text with `code` in backticks -> safe HTML. */
const prose = (text) => escape(text).replace(/`([^`]+)`/g, '<code>$1</code>');

/**
 * Source -> one HTML string per line, with both themes' colours on each piece.
 * The indentation is left out: the page adds it, so long lines can wrap neatly.
 */
async function highlight(source) {
  const { tokens } = await codeToTokens(source, { lang: 'jsx', themes: THEMES, defaultColor: false });
  return tokens.map((line) => {
    const pieces = line.map((token) => ({ ...token }));
    while (pieces.length && !pieces[0].content.trim()) pieces.shift();
    if (pieces.length) pieces[0].content = pieces[0].content.trimStart();
    return pieces.map(({ content, htmlStyle }) => {
      if (!content.trim()) return content;
      const style = Object.entries(htmlStyle ?? {})
        .filter(([name]) => name === '--shiki-light' || name === '--shiki-dark')
        .map(([name, value]) => `${name.replace('--shiki-', '--')}:${value}`)
        .join(';');
      return `<span style="${style}">${escape(content)}</span>`;
    }).join('');
  });
}

/** The start of the brief as plain text, for search engines and link previews. */
export function shortBrief(slug, max = 125) {
  const brief = JSON.parse(readFileSync(join(ROOT, slug, 'puzzle.json'), 'utf8')).brief.replace(/`/g, '');
  return brief.length <= max ? brief : `${brief.slice(0, max).replace(/[,.;:]?\s+\S*$/, '')}…`;
}

export async function loadPuzzle(slug) {
  const read = (name) => readFileSync(join(ROOT, slug, name), 'utf8').replace(/\r\n/g, '\n').trimEnd();
  const meta = JSON.parse(read('puzzle.json'));
  const buggy = read('buggy.js');
  const fixed = read('fixed.js');

  const [html, fixedHtml] = await Promise.all([highlight(buggy), highlight(fixed)]);
  const raw = buggy.split('\n');
  const change = diffLines(raw, fixed.split('\n'));

  return {
    title: meta.title,
    difficulty: meta.difficulty,
    topic: meta.topic,
    file: meta.file,
    brief: prose(meta.brief),
    bugLine: meta.bugLine,
    alsoAccept: meta.alsoAccept ?? [],
    report: prose(meta.report),
    why: prose(meta.why),
    example: Object.fromEntries(Object.entries(meta.example).map(([k, v]) => [k, prose(v)])),
    fix: prose(meta.fix),
    notes: Object.fromEntries(Object.entries(meta.notes ?? {}).map(([k, v]) => [k, prose(v)])),
    lines: raw.map((text, i) => ({
      html: html[i] || '',
      indent: text.match(/^ */)[0].length,
      pick: isPickable(text),
    })),
    removed: change.removed,
    added: change.added.map(({ after, line }) => ({
      after,
      html: fixedHtml[line - 1],
      indent: fixed.split('\n')[line - 1].match(/^ */)[0].length,
    })),
  };
}
