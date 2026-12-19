export default async function ({ load, assert }) {
  const waits = [];
  const answers = [];
  const { fetchTracking } = await load({
    modules: { 'node:timers/promises': { setTimeout: async (ms) => { waits.push(ms); } } },
    globals: { fetch: async () => answers.shift() },
  });
  const busy = (headers) => new Response('', { status: 429, headers });

  answers.push(busy({ 'Retry-After': '20' }), busy({}), Response.json({ status: 'in transit' }));
  assert.deepEqual(await fetchTracking('PX 1', 'key'), { status: 'in transit' });
  assert.deepEqual(waits, [20000, 1000]);

  answers.push(busy({}), busy({}), busy({}), busy({}));
  await assert.rejects(fetchTracking('PX 1', 'key'), /HTTP 429/);
  assert.equal(answers.length, 0);

  answers.push(new Response('', { status: 404 }));
  await assert.rejects(fetchTracking('PX 1', 'key'), /HTTP 404/);
}
