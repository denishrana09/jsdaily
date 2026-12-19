export default async function ({ load, assert }) {
  const { nitrateBySite } = await load();
  const visits = (site, ...cells) => cells.map((nitrate) => ({ site, nitrate }));

  assert.deepEqual(nitrateBySite([
    ...visits('Ford', 'n/a'),
    ...visits('Spring', '0', 'n/a', '0'),
    ...visits('Weir', '4.2', 'n/a', '4,8'),
  ]), [
    { site: 'Weir', visits: 3, average: 4.5 },
    { site: 'Spring', visits: 3, average: 0 },
    { site: 'Ford', visits: 1, average: null },
  ]);

  assert.deepEqual(nitrateBySite([
    ...visits('Ferry', ''),
    ...visits('Mill bridge', '8', '10', '', '', '', ''),
  ]), [
    { site: 'Mill bridge', visits: 6, average: 9 },
    { site: 'Ferry', visits: 1, average: null },
  ]);
}
