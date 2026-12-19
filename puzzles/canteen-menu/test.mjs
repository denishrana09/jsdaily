export default async function ({ load, assert }) {
  const dishes = [
    { title: 'Pad thai', course: 'main', allergens: ['nuts', 'egg'] },
    { title: 'Lasagne', course: 'main', allergens: ['gluten', 'milk'] },
    { title: 'Lentil curry', course: 'main', allergens: [] },
    { title: 'Brownie', course: 'dessert', allergens: ['nuts', 'egg'] },
  ];
  const { safeDishes } = await load({ modules: { './dishes.js': { dishes } } });
  const first = safeDishes('main', new Set(['gluten']));
  assert.deepEqual(first, ['Pad thai', 'Lentil curry']);
  assert.equal(safeDishes('main', new Set(['gluten'])), first);
  assert.deepEqual(safeDishes('dessert', new Set(['gluten'])), ['Brownie']);
  assert.deepEqual(safeDishes('main', new Set(['nuts'])), ['Lasagne', 'Lentil curry']);
}
