export default async function ({ load, assert }) {
  const { decideAccess } = await load();
  const decide = (votes, hours = 2) => decideAccess({
    openedBy: 'ana',
    hours,
    votes: Object.entries(votes).map(([by, choice]) => ({ by, choice })),
  });

  assert.deepEqual(decide({ ben: 'approve' }, 24), { status: 'granted', hours: 8 });
  assert.deepEqual(decide({ ben: 'approve', kim: 'approve' }), { status: 'granted', hours: 2 });
  assert.deepEqual(decide({ ben: 'approve', kim: 'question' }), { status: 'pending' });
  assert.deepEqual(decide({ ben: 'approve', kim: 'deny' }), { status: 'denied', by: 'kim' });
  assert.deepEqual(decide({}), { status: 'pending' });
  assert.deepEqual(decide({ ana: 'approve' }), { status: 'pending' });
}
