import { execFileSync } from 'node:child_process';

import { bugPath } from '../lib/paths.js';
import { ORDER } from '../lib/puzzles.js';

/** Each page, and the files or folders its content comes from. */
const PAGES = [
  ['/', ['src/pages/index.astro']],
  ['/bugs/', ['puzzles/order.json', 'src/pages/bugs/index.astro']],
  ['/about/', ['src/pages/about.astro', 'src/lib/track.js']],
  ...ORDER.map((slug, i) => [bugPath(i + 1), [`puzzles/${slug}/`]]),
];

/**
 * When each file last changed, from git: [path, ISO date], newest first. Not the
 * build time, which would claim that every page changed on every deploy.
 *
 * Empty without git, and in a shallow clone, where the oldest commit seems to
 * add every file. Cloudflare clones shallow, so its build command fetches the
 * rest first. Without dates the sitemap still works.
 */
function changes() {
  const git = (...args) => execFileSync('git', args, {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
  });
  let log;
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() === 'true') return [];
    log = git('log', '--name-only', '--format=%cI');
  } catch {
    return [];
  }
  let date;
  return log.split('\n').filter(Boolean).flatMap((line) => {
    if (!/^\d{4}-\d{2}-\d{2}T/.test(line)) return [[line, date]];
    date = new Date(line).toISOString();
    return [];
  });
}

export function GET({ site }) {
  const changed = changes();
  const urls = PAGES.map(([path, sources]) => {
    const dates = changed.filter(([file]) => sources.some((source) => file.startsWith(source))).map(([, date]) => date);
    const lastmod = dates.length ? `<lastmod>${dates.sort().at(-1).slice(0, 10)}</lastmod>` : '';
    return `  <url><loc>${new URL(path, site).href}</loc>${lastmod}</url>`;
  }).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } }
  );
}
