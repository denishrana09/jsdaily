export default async function ({ load, assert }) {
  let now = Date.parse('2026-03-01T02:00:00Z');
  const { planClearOut } = await load({
    globals: { Date: class extends Date { static now() { return now; } } },
  });

  assert.deepEqual(planClearOut([
    { id: 1, kind: 'food', foundAt: '2026-02-28T02:00:00Z' },
    { id: 2, kind: 'food', foundAt: '2026-02-28T09:00:00Z' },
    { id: 3, kind: 'clothes', foundAt: '2026-01-10T09:00:00Z' },
    { id: 4, kind: 'phone', foundAt: '2026-01-10T09:00:00Z' },
    { id: 5, kind: 'umbrella', foundAt: '2025-12-20T09:00:00Z' },
  ]), { bin: [1], charity: [3], police: [], auction: [5] });

  now = Date.parse('2026-03-05T02:00:00Z');
  const sandwich = { id: 6, kind: 'food', foundAt: '2026-03-02T09:00:00Z' };
  assert.deepEqual(planClearOut([sandwich]), { bin: [6], charity: [], police: [], auction: [] });
}
