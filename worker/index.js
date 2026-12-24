// The site is static files, and Cloudflare serves them without running this.
// It runs only for addresses that are not a file. Two of those carry Umami
// through jsdaily.org, so that blockers which list Umami's own addresses, and
// Firefox's tracking protection, don't stop it. Everything else gets the files,
// and the 404 page.

export const PREFIX = '/jsd'; // a plain name: blocklists look for "umami", "stats" or "analytics"
const SCRIPT = 'https://cloud.umami.is/script.js';
const COLLECT = 'https://gateway.umami.is/api/send';
const MAX_BODY = 64 * 1024; // Umami's script never sends more than 48 KB

/** Passed on as they came from the browser. */
const FORWARD = [
  'content-type', 'user-agent', 'accept-language', 'origin', 'referer',
  'x-umami-cache', 'x-umami-website-id', 'x-umami-hostname',
];

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === `${PREFIX}/s.js`) return script(request);
    if (pathname === `${PREFIX}/api/send`) return collect(request);
    return env.ASSETS.fetch(request);
  },
};

/** Umami's script, kept for an hour by Cloudflare and by the browser. */
async function script(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  let response;
  try {
    response = await fetch(SCRIPT, { cf: { cacheTtl: 3600, cacheEverything: true } });
  } catch {
    return new Response(null, { status: 502 });
  }
  if (!response.ok) return new Response(null, { status: 502 });
  return new Response(request.method === 'HEAD' ? null : response.body, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * One page view or event. Umami would otherwise see Cloudflare's address
 * instead of the visitor's, and put every visitor in one place and one visit.
 * Umami Cloud reads the visitor's address and location from these headers.
 */
async function collect(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (Number(request.headers.get('content-length')) > MAX_BODY) return new Response(null, { status: 413 });
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY) return new Response(null, { status: 413 });

  const headers = new Headers();
  for (const name of FORWARD) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) {
    headers.set('x-umami-client-ip', ip);
    headers.set('x-forwarded-for', ip);
  }
  const { country, regionCode, city } = request.cf ?? {};
  if (country) {
    headers.set('x-umami-client-country', country);
    if (regionCode) headers.set('x-umami-client-region', utf8Bytes(regionCode));
    if (city) headers.set('x-umami-client-city', utf8Bytes(city));
  }

  let response;
  try {
    response = await fetch(COLLECT, { method: 'POST', headers, body });
  } catch {
    return new Response(null, { status: 502 });
  }
  const out = new Headers({ 'Cache-Control': 'no-store' });
  for (const name of ['content-type', 'retry-after']) {
    const value = response.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers: out });
}

/** A header can't hold "São Paulo". Umami reads the UTF-8 bytes back, as Cloudflare sends them. */
export const utf8Bytes = (text) =>
  String.fromCharCode(...new TextEncoder().encode(text));
