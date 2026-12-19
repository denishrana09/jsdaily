// Each sale has a paidAt Date and a totalCents.
export function dailyTakings(sales) {
  const days = new Map();

  for (const sale of sales) {
    if (sale.voided) continue;

    const day = sale.paidAt.toLocaleDateString('sv-SE');
    const meal = sale.paidAt.getHours() < 16 ? 'lunch' : 'dinner';

    const takings = days.get(day) ?? { lunch: 0, dinner: 0 };
    takings[meal] += sale.totalCents;
    days.set(day, takings);
  }

  return [...days].map(([day, takings]) => ({ day, ...takings }));
}
