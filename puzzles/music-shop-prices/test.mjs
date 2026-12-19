// Reads just enough CSV for this test: quoted fields may hold commas.
function parse(text) {
  const cells = (line) => line.match(/"[^"]*"|[^,]+/g).map((cell) => cell.replace(/^"|"$/g, ''));
  const [names, ...rows] = text.split('\n').filter(Boolean).map(cells);
  return rows.map((row) => Object.fromEntries(row.map((value, i) => [names[i], value])));
}

export default async function ({ load, assert }) {
  const { findPriceChanges } = await load({ modules: { 'csv-parse/sync': { parse } } });
  const catalogue = new Map([
    ['ST-01', { price: 12.5 }],
    ['TU-02', { price: 35 }],
    ['CB-03', { price: 49.9 }],
    ['GT-56', { price: 1249 }],
  ]);
  const list = (...rows) => ['sku,name,price,stock', ...rows, ''].join('\n');

  assert.deepEqual(
    findPriceChanges(
      list('ST-01,Strings,$12.50,20+', 'TU-02,Tuner,$29.95,0', 'CB-03,Cable,$54.90,20+', 'XX-99,Drum stool,$80.00,4'),
      catalogue
    ),
    [
      { sku: 'TU-02', price: 29.95, reduced: true, inStock: false },
      { sku: 'CB-03', price: 54.9, reduced: false, inStock: true },
    ]
  );
  assert.deepEqual(findPriceChanges(list('GT-56,"Guitar, left-handed","$1,299.00",20+'), catalogue), [
    { sku: 'GT-56', price: 1299, reduced: false, inStock: true },
  ]);
}
