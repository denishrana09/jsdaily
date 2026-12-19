export default async function ({ load, assert }) {
  const doctors = [
    { id: 1, name: 'Dr. Okafor', distanceKm: 6, acceptsNewPatients: true },
    { id: 2, name: 'Dr. Lind', distanceKm: 2, acceptsNewPatients: true },
    { id: 3, name: 'Dr. Rao', distanceKm: 1, acceptsNewPatients: false },
  ];
  const { suggestDoctors } = await load({
    modules: {
      './clinic-api.js': { listDoctors: async () => doctors, isFree: async (id) => id !== 2 },
    },
  });
  const slot = { start: '2026-03-04T10:00', end: '2026-03-04T10:30' };
  assert.deepEqual(await suggestDoctors('cardiology', slot), [{ id: 1, name: 'Dr. Okafor' }]);
}
