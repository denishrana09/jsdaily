export default async function ({ load, assert }) {
  const { dailyTakings } = await load();
  process.env.TZ = 'America/New_York';

  assert.deepEqual(dailyTakings([
    { paidAt: new Date(2026, 1, 28, 12, 15), totalCents: 2500 },
    { paidAt: new Date(2026, 1, 28, 12, 40), totalCents: 9900, voided: true },
    { paidAt: new Date(2026, 1, 28, 18, 0), totalCents: 4000 },
    { paidAt: new Date(2026, 2, 1, 13, 0), totalCents: 1000 },
  ]), [
    { day: '2026-02-28', lunch: 2500, dinner: 4000 },
    { day: '2026-03-01', lunch: 1000, dinner: 0 },
  ]);

  assert.deepEqual(
    dailyTakings([{ paidAt: new Date(2026, 2, 1, 20, 30), totalCents: 8000 }]),
    [{ day: '2026-03-01', lunch: 0, dinner: 8000 }]);
}
