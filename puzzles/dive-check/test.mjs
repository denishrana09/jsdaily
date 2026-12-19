export default async function ({ load, assert }) {
  const { checkGuest } = await load();
  const at = (time) => new Date(`2026-07-${time}:00Z`);
  const dive = { depth: 18, startsAt: at('10T09:00'), endsAt: at('10T10:00') };
  const card = { maxDepth: 18 };
  const medical = { validUntil: at('10T10:00') };
  const fine = { canDive: true, problems: [] };

  assert.deepEqual(checkGuest({ card, medical }, dive), fine);
  assert.deepEqual(
    checkGuest({
      card,
      medical,
      lastDive: { endsAt: at('10T08:00') },
      flightHome: { departsAt: at('11T10:00') },
    }, dive),
    fine,
  );
  assert.deepEqual(
    checkGuest({
      medical: { validUntil: at('10T09:59') },
      lastDive: { endsAt: at('10T08:01') },
      flightHome: { departsAt: at('11T09:59') },
    }, dive).problems,
    ['Can only go down to 12 m', 'Needs an hour of rest', 'Needs a valid certificate', 'Flies too soon'],
  );
  assert.deepEqual(checkGuest({ medical }, { ...dive, depth: 10 }), fine);

  assert.deepEqual(checkGuest({}, { ...dive, depth: 10 }), {
    canDive: false,
    problems: ['Needs a valid certificate'],
  });
}
