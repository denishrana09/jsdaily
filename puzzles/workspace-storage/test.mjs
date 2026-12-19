export default async function ({ load, assert }) {
  const sizes = { docs: 300, photos: 900, old: 5000 };
  const { storageUsage } = await load({
    modules: { './storage-api.js': { getSizeMb: async (id) => sizes[id] } },
  });
  const usage = await storageUsage({
    limitMb: 1000,
    folders: [{ id: 'docs' }, { id: 'photos' }, { id: 'old', archivedAt: '2026-01-10' }],
  });
  assert.deepEqual(usage, { usedMb: 1200, percent: 120, overLimit: true });
}
