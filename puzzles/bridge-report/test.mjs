export default async function ({ load, assert }) {
  const files = new Map();
  const { dayReport } = await load({
    modules: { './sensor-files.js': { readHour: async (day, hour) => files.get(hour) ?? null } },
  });
  const day = '2026-03-04';
  assert.deepEqual(await dayReport(day), { day, peakMm: 0, hours: [] });

  files.set(3, { restMm: 100, readings: [101, 85, 113, 100] });
  const short = { hour: 3, peakMm: 15, secondsOver: 0.01 };
  assert.deepEqual(await dayReport(day), { day, peakMm: 15, hours: [short] });

  const readings = new Array(720_000).fill(100);
  readings.fill(80, 5000, 5400);
  files.set(8, { restMm: 100, readings });
  let report;
  await assert.doesNotReject(async () => { report = await dayReport(day); });
  assert.deepEqual(report, {
    day, peakMm: 20, hours: [short, { hour: 8, peakMm: 20, secondsOver: 2 }],
  });
}
