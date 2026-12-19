// Runs every puzzle: its test must fail on buggy.js and pass on fixed.js.
// Also checks the parts a person gets wrong by hand, such as line numbers.
//
//   npm run test:puzzles              every puzzle, on the site or held back
//   npm run test:puzzles -- a-slug    just the ones named 

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import process from 'node:process';
import vm from 'node:vm';

import { diffLines, isPickable } from '../src/lib/code.js';

const ROOT = new URL('../puzzles/', import.meta.url);
const MAX_LINES = 26;
const MAX_WIDTH = 76;
const TIMEOUT = 8000;

const named = process.argv.slice(2);
const order = JSON.parse(readFileSync(new URL('order.json', ROOT), 'utf8'));
const folders = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
// A folder that isn't in order.json is held back for later. It must still work.
const held = folders.filter((folder) => !order.includes(folder));
const slugs = named.length ? named : [...order, ...held];

const read = (slug, name) =>
  readFileSync(new URL(`${slug}/${name}`, ROOT), 'utf8').replace(/\r\n/g, '\n').trimEnd();

/**
 * Loads code as a real ES module and returns its exports. `modules` stands in
 * for imports that are not part of Node; `globals` are set on globalThis until
 * the test ends.
 */
function loaderFor(source, undo) {
  return async ({ modules = {}, globals = {} } = {}) => {
    for (const [name, value] of Object.entries(globals)) {
      const old = Object.getOwnPropertyDescriptor(globalThis, name);
      undo.push(() => (old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]));
      Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    }
    const module = new vm.SourceTextModule(source, { identifier: `puzzle-${Math.random()}` });
    await module.link(async (specifier) => {
      if (!(specifier in modules) && !isBuiltin(specifier)) throw new Error(`no stand-in for '${specifier}'`);
      const exports = modules[specifier] ?? { ...(await import(specifier)) };
      const names = [...new Set([...Object.keys(exports), 'default'])];
      return new vm.SyntheticModule(names, function () {
        for (const name of names) this.setExport(name, exports[name] ?? (name === 'default' ? exports : undefined));
      });
    });
    await module.evaluate();
    return module.namespace;
  };
}

async function run(slug, name, test) {
  const undo = [];
  const zone = process.env.TZ;
  let timer;
  const realSetTimeout = setTimeout;
  const realClearTimeout = clearTimeout;
  // A bug may leave a rejection nobody handles; the test itself decides what counts.
  const ignore = () => {};
  process.on('unhandledRejection', ignore);
  try {
    await Promise.race([
      test({ load: loaderFor(read(slug, name), undo), assert }),
      new Promise((_, reject) => {
        timer = realSetTimeout(() => reject(new Error(`no result after ${TIMEOUT} ms`)), TIMEOUT);
      }),
    ]);
    return null;
  } catch (error) {
    return error;
  } finally {
    realClearTimeout(timer);
    undo.reverse().forEach((step) => step());
    if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
    await new Promise((resolve) => realSetTimeout(resolve, 5));
    process.off('unhandledRejection', ignore);
  }
}

function checkShape(slug) {
  const problems = [];
  const need = (ok, message) => { if (!ok) problems.push(message); };
  const meta = JSON.parse(read(slug, 'puzzle.json'));
  const buggy = read(slug, 'buggy.js').split('\n');
  const fixed = read(slug, 'fixed.js').split('\n');
  const { removed, added } = diffLines(buggy, fixed);

  for (const key of ['title', 'topic', 'file', 'brief', 'report', 'why', 'fix']) {
    need(typeof meta[key] === 'string' && meta[key].trim(), `puzzle.json has no "${key}"`);
  }
  for (const key of ['input', 'expected', 'actual']) {
    need(typeof meta.example?.[key] === 'string', `example has no "${key}"`);
  }
  need(['easy', 'medium', 'hard'].includes(meta.difficulty), `difficulty is "${meta.difficulty}"`);
  need(buggy.length <= MAX_LINES, `${buggy.length} lines, the most is ${MAX_LINES}`);
  buggy.forEach((line, i) =>
    need(line.length <= MAX_WIDTH, `line ${i + 1} is ${line.length} wide, the most is ${MAX_WIDTH}`));
  need(!/\bbug|\bfixme|\btodo|wrong|broken/i.test(buggy.join('\n')), 'the code contains a give-away word');

  const answers = [meta.bugLine, ...(meta.alsoAccept ?? [])];
  for (const n of answers) {
    need(isPickable(buggy[n - 1] ?? ''), `line ${n} is an answer but cannot be picked`);
  }
  need(removed.length + added.length > 0, 'buggy.js and fixed.js are the same');
  const touched = [...removed, ...added.flatMap(({ after }) => [after, after + 1])];
  need(touched.includes(meta.bugLine), `the fix does not touch line ${meta.bugLine} (it touches ${touched.join(', ')})`);
  for (const n of removed) {
    need(answers.includes(n) || !isPickable(buggy[n - 1]) || meta.notes?.[n],
      `the fix also changes line ${n}; accept it as an answer or explain it in notes`);
  }
  for (const key of Object.keys(meta.notes ?? {})) {
    const n = Number(key);
    need(isPickable(buggy[n - 1] ?? ''), `notes name line ${key}, which cannot be picked`);
    need(!answers.includes(n), `notes say line ${key} is fine, but it is an answer`);
  }
  need(Object.keys(meta.notes ?? {}).length >= 2, 'needs notes for at least 2 tempting lines');
  return problems;
}

let failed = 0;
for (const slug of slugs) {
  const problems = [];
  try {
    problems.push(...checkShape(slug));
    const { default: test } = await import(new URL(`${slug}/test.mjs`, ROOT).href);
    const onBuggy = await run(slug, 'buggy.js', test);
    const onFixed = await run(slug, 'fixed.js', test);
    if (!onBuggy) problems.push('the test passes on buggy.js');
    else if (onBuggy.code !== 'ERR_ASSERTION') problems.push(`buggy.js failed without an assertion: ${onBuggy.stack}`);
    if (onFixed) problems.push(`the test fails on fixed.js: ${onFixed.stack}`);
  } catch (error) {
    problems.push(String(error.stack ?? error));
  }
  if (problems.length) failed++;
  console.log(problems.length ? `  \x1b[31mFAIL\x1b[0m  ${slug}\n        ${problems.join('\n        ')}` : `  \x1b[32mok\x1b[0m    ${slug}`);
}

if (!named.length) {
  console.log(`\n  ${order.length} on the site, ${held.length} held back`);
  if (new Set(order).size !== order.length) { failed++; console.log('  FAIL  order.json lists a puzzle twice'); }
}
console.log(failed ? `\n  ${failed} of ${slugs.length} puzzles failed\n` : `\n  all ${slugs.length} puzzles OK\n`);
process.exit(failed ? 1 : 0);
