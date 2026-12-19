// Reads the built site in dist/ and checks links, files and head tags.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const green = (s) => `\x1b[32m${s}\x1b[0m`;
let failed = 0;

function check(label, ok, detail = '') {
  if (ok) return console.log(`  ${green('ok')}    ${label}`);
  failed++;
  console.log(`  \x1b[31mFAIL\x1b[0m  ${label}${detail ? `\n        ${detail}` : ''}`);
}

if (!existsSync(DIST)) {
  console.log('  \x1b[31mFAIL\x1b[0m  dist/ is missing - run `npm run build` first');
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
check('the site built some pages', htmlFiles.length >= 5, `${htmlFiles.length} html files`);

/** "/about/" -> dist/about/index.html */
const resolves = (href) => {
  const path = href.split('#')[0].split('?')[0];
  if (!path.startsWith('/')) return true; // relative links are not used here
  const base = join(DIST, path);
  return existsSync(base) || existsSync(join(base, 'index.html')) || existsSync(base + '.html');
};

const broken = [];
const hashLinks = [];

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const from = '/' + relative(DIST, file).replace(/\\/g, '/');
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    if (href.includes('#')) hashLinks.push({ from, href });
    if (!resolves(href)) broken.push(`${from} -> ${href}`);
  }
}

check('every internal link resolves', broken.length === 0,
  [...new Set(broken)].slice(0, 12).join('\n        '));

/* ---------- sitemap, robots and the 404 page ---------- */

const PAGES = ['/', '/archive/', '/about/'];
const sitemap = existsSync(join(DIST, 'sitemap.xml')) ? readFileSync(join(DIST, 'sitemap.xml'), 'utf8') : '';
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
check('the sitemap lists the three main pages and nothing else', listed.join() === PAGES.join(), listed.join());
check('every page in it was built', listed.every(resolves));
check('robots.txt was written', existsSync(join(DIST, 'robots.txt')));

for (const name of ['404.html', 'puzzle/index.html']) {
  const html = existsSync(join(DIST, name)) ? readFileSync(join(DIST, name), 'utf8') : '';
  check(`${name} was built and is noindex`, /<meta name="robots" content="noindex">/.test(html));
}

/* ---------- puzzles ---------- */

const order = JSON.parse(readFileSync(new URL('../puzzles/order.json', import.meta.url), 'utf8'));
check('every puzzle has a data file', order.every((_, i) => existsSync(join(DIST, 'data', `${i}.json`))));

// The pages themselves must not carry answers: those arrive only for the day asked for.
const metas = order.map((slug) => JSON.parse(readFileSync(new URL(`../puzzles/${slug}/puzzle.json`, import.meta.url), 'utf8')));
check('no page contains an answer', htmlFiles.every((file) => {
  const html = readFileSync(file, 'utf8');
  return metas.every((p) => !html.includes(p.why.slice(0, 40)));
}));

/* ---------- local assets ---------- */

const assetRefs = new Map();     // asset path -> the pages that reference it
const noteAsset = (raw, from) => {
  const path = String(raw).split('#')[0].split('?')[0];
  if (!path.startsWith('/')) return;     // off-site, or a relative path we do not emit
  if (!assetRefs.has(path)) assetRefs.set(path, new Set());
  assetRefs.get(path).add(from);
};

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const from = '/' + relative(DIST, file).replace(/\\/g, '/');

  for (const m of html.matchAll(/\ssrc="([^"]+)"/g)) noteAsset(m[1], from);

  // Stylesheets and icons, but not canonical/alternate links, which are pages.
  for (const m of html.matchAll(/<link\b[^>]*\bhref="([^"]+)"/g)) {
    if (/\.\w{2,5}$/.test(m[1].split('?')[0])) noteAsset(m[1], from);
  }

  // og:image and twitter:image are absolute URLs built from `site`, so compare
  // the path and let the origin be whatever the config happens to say.
  for (const m of html.matchAll(/<meta\b[^>]*"(?:og:image|twitter:image)"[^>]*content="([^"]+)"/g)) {
    let ref = m[1];
    try { ref = new URL(ref).pathname; } catch { /* already a path */ }
    noteAsset(ref, from);
  }
}

const missingAssets = [...assetRefs].filter(([path]) => !existsSync(join(DIST, path)));
check('every local asset a page references was actually built',
  missingAssets.length === 0,
  missingAssets
    .map(([path, pages]) => `${path} - referenced by ${pages.size} page(s), e.g. ${[...pages][0]}`)
    .join('\n        '));
// Its companion, and the reason to believe the first: a scan that matches
// nothing reports no missing assets just as cheerfully as a clean build does.
check('...and the asset scan is finding things to check',
  assetRefs.size >= 2, `${assetRefs.size} distinct assets referenced`);

/* ---------- head tags ---------- */

const noTitle = htmlFiles.filter((f) => !/<title>[^<]{10,}<\/title>/.test(readFileSync(f, 'utf8')));
check('every page has a real title', noTitle.length === 0,
  noTitle.map((f) => relative(DIST, f)).join(', '));

const noDesc = htmlFiles.filter(
  (f) => !/<meta name="description" content="[^"]{40,}"/.test(readFileSync(f, 'utf8'))
);
check('every page has a description', noDesc.length === 0,
  noDesc.map((f) => relative(DIST, f)).join(', '));

const titles = htmlFiles.map((f) => readFileSync(f, 'utf8').match(/<title>([^<]*)<\/title>/)?.[1]);
const dupeTitles = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))];
check('no two pages share a title', dupeTitles.length === 0, dupeTitles.join(' | '));

/* ---------- weight ---------- */

const scripts = walk(join(DIST, '_astro')).filter((f) => f.endsWith('.js'));
const bytes = scripts.reduce((sum, f) => sum + gzipSync(readFileSync(f)).length, 0);
check('all scripts together stay under 12 KB gzipped', scripts.length > 0 && bytes < 12_000, `${bytes} bytes`);

const text = htmlFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
check('nothing is left from other projects', !/query\s*drill|mongo|discord/i.test(text));

console.log(failed ? `\n  \x1b[31m${failed} link check(s) failed\x1b[0m\n` : `\n  ${green('links OK')}\n`);
process.exit(failed ? 1 : 0);
