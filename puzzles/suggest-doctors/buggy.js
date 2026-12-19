import { listDoctors, isFree } from './clinic-api.js';

const MAX_SUGGESTIONS = 3;

export async function suggestDoctors(specialty, slot) {
  const doctors = await listDoctors(specialty);
  const accepting = doctors.filter((doctor) => doctor.acceptsNewPatients);
  const free = accepting.filter(async ({ id }) => await isFree(id, slot));

  return free
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ id, name }) => ({ id, name }));
}
