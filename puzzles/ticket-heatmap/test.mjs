export default async function ({ load, assert }) {
  const { ticketHeatmap } = await load();
  const expected = Array.from({ length: 7 }, () => Array(24).fill(0));
  assert.deepEqual(ticketHeatmap([]), expected);

  expected[1][9] = 1;
  expected[5][16] = 0.5;
  const openedAt = ['2026-03-02T09:15:00Z', '2026-03-02T09:40:00Z', '2026-03-06T16:05:00Z'];
  assert.deepEqual(ticketHeatmap(openedAt.map((time) => ({ openedAt: time }))), expected);
}
