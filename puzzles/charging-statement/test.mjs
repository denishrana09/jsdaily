export default async function ({ load, assert }) {
  const { chargingStatement } = await load();
  const tariff = { day: 0.6, night: 0.4, connectionFee: 0.5 };
  const day = { station: 'Quay St', startHour: 13, kwh: 20 };
  const night = { station: 'Airport', startHour: 6, kwh: 14 };

  assert.equal(chargingStatement([], tariff).total, '€0.00');
  assert.equal(chargingStatement([day], tariff).total, '€12.50');
  const { rows, total } = chargingStatement([day, night], tariff);
  assert.deepEqual(rows.map((row) => row.euros), ['12.50', '6.10']);
  assert.equal(total, '€18.60');
}
