const addGoods = (sum, item) => ({
  kg: sum.kg + item.kg * item.pallets,
  m3: sum.m3 + item.m3 * item.pallets,
});

export function checkLoad(goods, truck) {
  const pallets = goods.map((item) => item.pallets).reduce((a, b) => a + b);
  const { kg, m3 } = goods.reduce(addGoods, { kg: 0, m3: 0 });

  const used = {
    weight: kg / truck.maxKg,
    volume: m3 / truck.maxM3,
    floor: pallets / truck.palletPlaces,
  };
  const [[limit, share]] = Object.entries(used).sort((a, b) => b[1] - a[1]);

  return { kg, m3, pallets, limit, fits: share <= 1 };
}
