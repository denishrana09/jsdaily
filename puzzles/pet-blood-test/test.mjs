export default async function ({ load, assert }) {
  const answers = {
    '/v2/samples/A%2F17': [200, {
      values: [
        { name: 'glucose', value: 9.1, low: 3.9, high: 7.9 },
        { name: 'urea', value: 8, low: 2.5, high: 8 },
        { name: 'calcium', value: 1.7, low: 2, high: 2.9 },
      ],
    }],
    '/v2/samples/A18': [404, { error: 'not ready' }],
    '/v2/samples/A19': [500, { error: 'down' }],
  };
  const lines = [];
  const { getUnusualValues } = await load({
    modules: { './log.js': { log: { debug: (line) => lines.push(line) } } },
    globals: {
      fetch: async (url) => {
        const [status, body] = answers[new URL(url).pathname];
        return new Response(JSON.stringify(body), { status });
      },
    },
  });

  assert.equal(await getUnusualValues('A18'), null);
  await assert.rejects(getUnusualValues('A19'), /Lab answered 500/);

  const result = await getUnusualValues('A/17').catch((error) => error);
  assert.ok(lines[2].includes('glucose'));
  assert.ok(Array.isArray(result), `got ${result}`);
  assert.deepEqual(result.map(({ name }) => name), ['glucose', 'calcium']);
}
