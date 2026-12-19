const EUROS = new Intl.NumberFormat('en-IE', {
  style: 'currency',
  currency: 'EUR',
});

export function chargingStatement(sessions, tariff) {
  const rows = [];
  let total = 0;

  for (const { station, startHour, kwh } of sessions) {
    const rate = startHour < 7 ? tariff.night : tariff.day;
    const cost = kwh * rate + tariff.connectionFee;

    rows.push({ station, kwh, euros: cost.toFixed(2) });
    total += Number(cost.toFixed(2));
  }

  return { rows, total: EUROS.format(total) };
}
