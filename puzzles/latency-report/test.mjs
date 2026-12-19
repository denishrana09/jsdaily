export default async function ({ load, assert }) {
  const { latencyReport } = await load();
  const requests = [95, 1200, 210].map((durationMs) => ({ status: 200, durationMs }));
  assert.deepEqual(latencyReport([...requests, { status: 503, durationMs: 9000 }]), {
    count: 3, p50: 210, p95: 1200, slowest: 1200,
  });
}
