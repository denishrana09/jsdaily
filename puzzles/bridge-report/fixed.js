import { readHour } from './sensor-files.js';

const READINGS_PER_SECOND = 200;
const LIMIT_MM = 12;

export async function dayReport(day) {
  const hours = [];

  for (let hour = 0; hour < 24; hour++) {
    const file = await readHour(day, hour);
    if (!file) continue;

    const moves = file.readings.map((mm) => Math.abs(mm - file.restMm));
    const over = moves.filter((mm) => mm > LIMIT_MM).length;
    const peakMm = moves.reduce((max, mm) => Math.max(max, mm), 0);
    hours.push({ hour, peakMm, secondsOver: over / READINGS_PER_SECOND });
  }

  const dayPeakMm = Math.max(0, ...hours.map((entry) => entry.peakMm));
  return { day, peakMm: dayPeakMm, hours };
}
