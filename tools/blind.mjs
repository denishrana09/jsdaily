// Writes puzzles the way a player first sees them, with no answers, so someone
// who hasn't seen them can try to solve them.
//
//   node tools/blind.mjs out-folder slug slug ...

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const [out, ...slugs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

for (const slug of slugs) {
  const read = (name) => readFileSync(new URL(`../puzzles/${slug}/${name}`, import.meta.url), 'utf8').trimEnd();
  const { title, file, brief } = JSON.parse(read('puzzle.json'));
  const code = read('buggy.js').split(/\r?\n/).map((line, i) => `${String(i + 1).padStart(2)} | ${line}`).join('\n');
  writeFileSync(join(out, `${slug}.txt`), `${title}\n${file}\n\n${brief}\n\n${code}\n`);
}
console.log(`wrote ${slugs.length} to ${out}`);
