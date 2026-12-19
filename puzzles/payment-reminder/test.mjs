export default async function ({ load, assert }) {
  const { paymentReminder } = await load();
  for (const zone of ['Europe/Berlin', 'America/New_York']) {
    process.env.TZ = zone;
    assert.equal(
      paymentReminder({ number: 'A-7', dueDate: '2026-03-04' }),
      'Invoice A-7 is due on Wednesday, March 4.', zone);
    assert.equal(
      paymentReminder({ number: 'A-8', dueDate: '2026-02-28' }),
      'Invoice A-8 is due on Monday, March 2.', zone);
  }
}
