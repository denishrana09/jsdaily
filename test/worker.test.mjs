// The Worker that carries Umami through jsdaily.org. Umami is never reached:
// fetch is replaced, and each test looks at what would have been sent.
//
//   npm run test:worker

import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import worker, { PREFIX, utf8Bytes } from '../worker/index.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

/** Replaces fetch, and keeps what it was asked. */
function fakeFetch(answer = () => new Response('{"cache":"x"}', { headers: { 'Content-Type': 'application/json' } })) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => { calls.push({ url: String(url), init }); return answer(); };
  return calls;
}

const assets = { fetch: async (request) => new Response(`file ${new URL(request.url).pathname}`) };
const run = (request) => worker.fetch(request, { ASSETS: assets });

function sendRequest({ body = '{"type":"event","payload":{}}', cf, headers = {} } = {}) {
  const request = new Request(`https://jsdaily.org${PREFIX}/api/send`, {
    method: 'POST', body,
    headers: {
      'Content-Type': 'application/json', 'User-Agent': 'Firefox', 'CF-Connecting-IP': '203.0.113.7',
      'X-Umami-Cache': 'token', 'X-Umami-Website-Id': 'site', Cookie: 'secret=1', ...headers,
    },
  });
  if (cf) Object.defineProperty(request, 'cf', { value: cf });
  return request;
}

test('an event goes to Umami with the visitor, not Cloudflare, as the sender', async () => {
  const calls = fakeFetch();
  const response = await run(sendRequest({ cf: { country: 'BR', regionCode: 'SP', city: 'São Paulo' } }));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '{"cache":"x"}');
  assert.equal(response.headers.get('cache-control'), 'no-store');

  const [{ url, init }] = calls;
  assert.equal(url, 'https://gateway.umami.is/api/send');
  assert.equal(init.method, 'POST');
  assert.equal(new TextDecoder().decode(init.body), '{"type":"event","payload":{}}');
  const sent = Object.fromEntries(init.headers);
  assert.equal(sent['x-umami-client-ip'], '203.0.113.7');
  assert.equal(sent['x-forwarded-for'], '203.0.113.7');
  assert.equal(sent['user-agent'], 'Firefox');
  assert.equal(sent['x-umami-cache'], 'token');
  assert.equal(sent['x-umami-website-id'], 'site');
  assert.equal(sent['x-umami-client-country'], 'BR');
  assert.equal(sent['x-umami-client-region'], 'SP');
  // Umami turns these bytes back into text with Buffer.from(value, 'latin1').toString('utf-8').
  assert.equal(Buffer.from(sent['x-umami-client-city'], 'latin1').toString('utf-8'), 'São Paulo');
  assert.equal(sent.cookie, undefined, 'nothing else is passed on');
});

test('without a known place, no location is made up', async () => {
  const calls = fakeFetch();
  await run(sendRequest());
  const sent = Object.fromEntries(calls[0].init.headers);
  assert.equal(sent['x-umami-client-country'], undefined);
  assert.equal(sent['x-umami-client-city'], undefined);
});

test("Umami's answer is passed back, also when it says to slow down", async () => {
  fakeFetch(() => new Response('', { status: 429, headers: { 'Retry-After': '60' } }));
  const response = await run(sendRequest());
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('retry-after'), '60');
});

test('Umami out of reach is a 502, not a crash', async () => {
  globalThis.fetch = async () => { throw new Error('offline'); };
  assert.equal((await run(sendRequest())).status, 502);
});

test('only small POSTs are passed on', async () => {
  const calls = fakeFetch();
  assert.equal((await run(sendRequest({ body: 'x'.repeat(70 * 1024) }))).status, 413);
  assert.equal((await run(new Request(`https://jsdaily.org${PREFIX}/api/send`))).status, 405);
  assert.equal(calls.length, 0);
});

test("the script is Umami's, kept for an hour", async () => {
  const calls = fakeFetch(() => new Response('umami()'));
  const response = await run(new Request(`https://jsdaily.org${PREFIX}/s.js`));
  assert.equal(await response.text(), 'umami()');
  assert.match(response.headers.get('content-type'), /javascript/);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
  assert.equal(calls[0].url, 'https://cloud.umami.is/script.js');
  assert.equal(calls[0].init.cf.cacheTtl, 3600);
});

test('a missing script is a 502, so the page just goes without', async () => {
  fakeFetch(() => new Response('nope', { status: 500 }));
  assert.equal((await run(new Request(`https://jsdaily.org${PREFIX}/s.js`))).status, 502);
});

test('every other address gets the site', async () => {
  const calls = fakeFetch();
  for (const path of ['/nope', `${PREFIX}/other`, '/api/send']) {
    assert.equal(await (await run(new Request(`https://jsdaily.org${path}`))).text(), `file ${path}`);
  }
  assert.equal(calls.length, 0);
});

test('utf8Bytes only uses characters a header can hold', () => {
  assert.ok([...utf8Bytes('Zürich 東京')].every((c) => c.charCodeAt(0) < 256));
});
