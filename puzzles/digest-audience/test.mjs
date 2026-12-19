export default async function ({ load, assert }) {
  const { digestAudience } = await load();
  const person = (email, ...topics) => ({ email, topics });
  const subscribers = [
    person('Ana@example.com', 'css'), person('ben@example.com', 'css', 'node'),
    person('dev@example.com', 'node'), person('cleo@example.com', 'css'),
  ];
  const { audience, skipped } = digestAudience(subscribers, 'css', ['ana@example.com', 'BEN@example.com']);
  assert.deepEqual(audience.map((p) => p.email), ['cleo@example.com']);
  assert.deepEqual(skipped, ['Ana@example.com', 'ben@example.com']);
  assert.equal(subscribers.length, 4);
}
