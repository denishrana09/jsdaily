export default async function ({ load, assert }) {
  const { checkLoad } = await load();
  const truck = { maxKg: 24_000, maxM3: 90, palletPlaces: 33 };

  const one = [{ pallets: 1, kg: 500, m3: 1.5 }, { pallets: 32, kg: 100, m3: 1 }];
  assert.deepEqual(checkLoad(one, truck), {
    kg: 3700, m3: 33.5, pallets: 33, limit: 'floor', fits: true,
  });

  const goods = [{ pallets: 20, kg: 1000, m3: 1.5 }, { pallets: 12, kg: 700, m3: 2 }];
  assert.deepEqual(checkLoad(goods, truck), {
    kg: 28_400, m3: 54, pallets: 32, limit: 'weight', fits: false,
  });
}
