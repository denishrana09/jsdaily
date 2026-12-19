export default async function ({ load, assert }) {
  const { checkLeave } = await load();
  const utc = (day) => new Date(`${day}T00:00:00Z`);
  const holidays = [utc('2026-12-25'), utc('2027-01-01')];

  const plain = { firstDay: utc('2026-10-29'), lastDay: utc('2026-11-03') };
  assert.deepEqual(checkLeave(plain, 3, holidays), { used: 4, approved: false });
  assert.equal(plain.firstDay.getTime(), utc('2026-10-29').getTime());

  const christmas = { firstDay: utc('2026-12-21'), lastDay: utc('2026-12-27') };
  assert.deepEqual(checkLeave(christmas, 4, holidays), { used: 4, approved: true });
}
