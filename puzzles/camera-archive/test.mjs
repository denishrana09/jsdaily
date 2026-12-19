export default async function ({ load, assert }) {
  const { archiveDay } = await load();
  const setUp = (failAt) => {
    const seen = { stored: [], deleted: [], closed: 0 };
    const session = {
      listClips: async () => ['a', 'b', 'c', 'd'].map((name) => ({ name })),
      download: async () => Buffer.alloc(10),
      deleteClips: async (day) => { seen.deleted.push(day); },
      close: async () => { seen.closed += 1; },
    };
    const storage = {
      put: async (path) => {
        if (seen.stored.length === failAt) throw new Error('storage is full');
        seen.stored.push(path);
      },
    };
    return { seen, storage, camera: { id: 'gate', connect: async () => session } };
  };

  const good = setUp();
  const report = await archiveDay(good.camera, good.storage, '2026-03-03');
  assert.deepEqual(report, { day: '2026-03-03', clips: 4, bytes: 40, seconds: 0 });
  assert.equal(good.seen.stored[0], 'gate/2026-03-03/a');
  assert.deepEqual(good.seen.deleted, ['2026-03-03']);
  assert.equal(good.seen.closed, 1);

  const bad = setUp(3);
  const result = await archiveDay(bad.camera, bad.storage, '2026-03-03').catch((error) => error);
  assert.deepEqual(bad.seen.deleted, []);
  assert.equal(bad.seen.closed, 1);
  assert.equal(result.message, 'storage is full');
}
