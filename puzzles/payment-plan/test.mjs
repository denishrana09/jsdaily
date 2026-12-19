export default async function ({ load, assert }) {
  const { paymentPlan } = await load();
  const days = (plan) => plan.map(({ due }) => `${due.getFullYear()}-${due.getMonth() + 1}-${due.getDate()}`);

  const firstDue = new Date(2026, 10, 15);
  const plan = paymentPlan({ totalCents: 10000, months: 3, firstDue });
  assert.deepEqual(days(plan), ['2026-11-15', '2026-12-15', '2027-1-15']);
  assert.deepEqual(plan.map((p) => p.amountCents), [3334, 3333, 3333]);
  assert.equal(plan[0].label, 'Instalment 1 of 3');
  assert.equal(firstDue.getTime(), new Date(2026, 10, 15).getTime());

  assert.deepEqual(
    days(paymentPlan({ totalCents: 9000, months: 3, firstDue: new Date(2026, 0, 31) })),
    ['2026-1-31', '2026-2-28', '2026-3-31']);
}
