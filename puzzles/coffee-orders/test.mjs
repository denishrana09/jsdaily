export default async function ({ load, assert }) {
  let rows = [];
  const ordered = [];
  const { placeDueOrders } = await load({
    modules: {
      './db.js': {
        orders: { create: async (order) => { ordered.push(order.subscriptionId); } },
        subscriptions: {
          find: async (where, { skip = 0, take }) =>
            rows
              .filter((row) => row.paused === where.paused && row.dueOn <= where.dueOn.lte)
              .sort((a, b) => a.id - b.id)
              .slice(skip, skip + take)
              .map((row) => ({ ...row })),
          update: async (id, changes) => { Object.assign(rows.find((row) => row.id === id), changes); },
        },
      },
      './dates.js': {
        addWeeks: (day, weeks) =>
          new Date(Date.parse(day) + weeks * 7 * 86_400_000).toISOString().slice(0, 10),
      },
    },
  });
  const make = (count, dueOn, more) =>
    Array.from({ length: count }, (_, i) => ({
      id: i + 1, coffees: ['house'], gapWeeks: 2, paused: false, dueOn, ...more,
    }));

  rows = [
    ...make(40, '2026-03-02'),
    { ...make(1, '2026-03-03')[0], id: 41 },
    { ...make(1, '2026-03-02', { paused: true })[0], id: 42 },
  ];
  assert.equal(await placeDueOrders('2026-03-02'), 40);
  assert.equal(rows[0].dueOn, '2026-03-16');
  assert.equal(await placeDueOrders('2026-03-02'), 0);

  ordered.length = 0;
  rows = make(300, '2026-03-02');
  assert.equal(await placeDueOrders('2026-03-02'), 300);
  assert.equal(new Set(ordered).size, 300);
}
