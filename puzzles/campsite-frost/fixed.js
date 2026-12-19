import { messageWarden } from './warden.js';

const FROST_RISK_C = 2;

export async function shutForFrost(valves, hourlyTemps) {
  if (Math.min(...hourlyTemps) > FROST_RISK_C) return null;

  const outdoor = valves.filter((valve) => valve.outdoors);
  const results = await Promise.allSettled(
    outdoor.map((valve) => valve.close())
  );
  const toVisit = outdoor.filter(
    (_, i) => results[i].status === 'rejected' || results[i].value > 0
  );

  if (toVisit.length > 0) {
    await messageWarden(toVisit.map((valve) => valve.place));
  }
  return { shut: outdoor.length - toVisit.length, toVisit: toVisit.length };
}
