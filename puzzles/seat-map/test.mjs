export default async function ({ load, assert }) {
  const sections = [{ name: 'Balcony', seats: [{ row: 'A', number: 1 }] }];
  const answers = [new Response('Bad gateway', { status: 502 }), Response.json({ sections })];
  let requests = 0;
  const { loadSeatMap } = await load({
    globals: { fetch: async () => answers[requests++] },
  });

  await assert.rejects(loadSeatMap(4), /HTTP 502/);
  const retry = await Promise.all([loadSeatMap(4), loadSeatMap(4)]).catch((error) => error.message);
  const seats = [{ row: 'A', number: 1, section: 'Balcony' }];
  assert.deepEqual(retry, [seats, seats]);
  assert.equal(requests, 2);
}
