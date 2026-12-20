// Reads the built site in dist/ and checks links, files and head tags.

import { execFileSync } from 'node:child_process';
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

const order = JSON.parse(readFileSync(new URL('../puzzles/order.json', import.meta.url), 'utf8'));
const bugPages = order.map((slug, i) => `/bugs/${i + 1}-${slug}/`);
const PAGES = ['/', '/bugs/', '/about/', ...bugPages];
const sitemap = existsSync(join(DIST, 'sitemap.xml')) ? readFileSync(join(DIST, 'sitemap.xml'), 'utf8') : '';
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
check('the sitemap lists the main pages and one page per bug, and nothing else', listed.join() === PAGES.join(), listed.join());
check('every page in it was built', listed.every(resolves));
const dates = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
let fullHistory = false;
try {
  fullHistory = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() === 'false';
} catch { /* no git */ }
check(fullHistory ? 'it says when pages last changed, and never in the future' : 'it gives no dates without the full git history',
  fullHistory ? dates.length > 0 && dates.every((d) => d <= new Date().toISOString().slice(0, 10)) : dates.length === 0, dates.join());
check('robots.txt was written', existsSync(join(DIST, 'robots.txt')));

const page = (path) => {
  const file = join(DIST, path);
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};
const NOINDEX = /<meta name="robots" content="noindex">/;
check('404.html was built and is noindex', NOINDEX.test(page('404.html')));

// On the first day a bug's address was only its number. Those links must keep working.
const redirects = new Map(page('_redirects').split('\n').filter((line) => line.startsWith('/'))
  .map((line) => line.split(/\s+/)).map(([from, to, code]) => [from, `${to} ${code}`]));
const unmoved = bugPages.slice(0, 50).filter((to, i) =>
  [`/bugs/${i + 1}`, `/bugs/${i + 1}/`].some((from) => redirects.get(from) !== `${to} 301`));
check('the first 50 old addresses lead to the new ones', redirects.size === 100 && unmoved.length === 0, unmoved.join());

/* ---------- puzzles ---------- */

const folders = readdirSync(new URL('../puzzles', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const metas = folders.map((slug) => JSON.parse(readFileSync(new URL(`../puzzles/${slug}/puzzle.json`, import.meta.url), 'utf8')));
const titleOf = (slug) => metas[folders.indexOf(slug)].title;

check('every bug has a data file, and no held back puzzle does',
  readdirSync(join(DIST, 'data')).length === order.length
  && order.every((slug, i) => JSON.parse(page(`data/${i + 1}.json`) || '{}').title === titleOf(slug)));
check('every bug has its own page, with its title and code, open to search engines', order.every((slug, i) => {
  const html = page(`${bugPages[i]}index.html`);
  return html.includes(`<link rel="canonical" href="https://jsdaily.org${bugPages[i]}">`)
    && html.includes(titleOf(slug)) && html.includes('class="row pick"') && !NOINDEX.test(html);
}));
check('the home page has bug 1 in it already', page('index.html').includes(titleOf(order[0])));
const held = folders.filter((slug) => !order.includes(slug));
check(`none of the ${held.length} held back puzzles is on the site`,
  held.every((slug) => htmlFiles.every((file) => !readFileSync(file, 'utf8').includes(titleOf(slug)))));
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

const jsonLd = (path) => JSON.parse(page(path).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? '{}');
check('the home page, the list and every bug describe themselves to search engines',
  jsonLd('index.html')['@type'] === 'WebApplication'
  && jsonLd('bugs/index.html').itemListElement?.map((item) => new URL(item.url).pathname).join() === bugPages.join()
  && bugPages.every((path) => jsonLd(`${path}index.html`).url === `https://jsdaily.org${path}`));

/* ---------- weight ---------- */

const scripts = walk(join(DIST, '_astro')).filter((f) => f.endsWith('.js'));
const bytes = scripts.reduce((sum, f) => sum + gzipSync(readFileSync(f)).length, 0);
check('all scripts together stay under 12 KB gzipped', scripts.length > 0 && bytes < 12_000, `${bytes} bytes`);

const text = htmlFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
check('nothing is left from other projects', !/query\s*drill|mongo|discord/i.test(text));

console.log(failed ? `\n  \x1b[31m${failed} link check(s) failed\x1b[0m\n` : `\n  ${green('links OK')}\n`);
process.exit(failed ? 1 : 0);
