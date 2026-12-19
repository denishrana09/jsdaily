export default async function ({ load, assert }) {
  const { coverAbsence } = await load();
  const shift = (nurse, day) => ({
    nurse,
    startsAt: new Date(`2026-03-${day}T08:00:00Z`),
    endsAt: new Date(`2026-03-${day}T16:00:00Z`),
  });
  const roster = { status: 'approved', shifts: [shift('Mia', '03'), shift('Ada', '03'), shift('Mia', '09')] };
  const before = structuredClone(roster);

  const proposal = coverAbsence(roster, {
    nurse: 'Mia', substitute: 'Leo',
    from: new Date('2026-03-02T00:00:00Z'), until: new Date('2026-03-08T00:00:00Z'),
  });
  assert.deepEqual(proposal.shifts.map((s) => s.nurse), ['Leo', 'Ada', 'Mia']);
  assert.equal(proposal.shifts[0].coveringFor, 'Mia');
  assert.equal(proposal.status, 'proposed');
  assert.deepEqual(roster, before);
}
