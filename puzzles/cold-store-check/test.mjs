export default async function ({ load, assert }) {
  const { findProblems } = await load();
  const units = [
    { id: 1, name: 'Milk fridge' },
    { id: 2, name: 'Ice cream', limit: -18 },
    { id: 3, name: 'Fish counter', limit: 0 },
    { id: 4, name: 'Salad bar', limit: null },
  ];
  const check = (...list) => findProblems(units, list.map(([unitId, temperature]) => ({ unitId, temperature })));

  assert.deepEqual(check([1, 9], [1, 5], [2, -20], [3, 0], [4, 0]), []);
  assert.deepEqual(check([1, 6], [2, -18], [3, -1]), [
    'Milk fridge: 6 °C, the limit is 5 °C', 'Salad bar: no reading',
  ]);
  assert.deepEqual(check([1, 4], [2, -20], [3, 4], [4, 4]), ['Fish counter: 4 °C, the limit is 0 °C']);
}
