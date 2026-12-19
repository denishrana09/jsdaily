// Takes the request log for one endpoint.
export function latencyReport(requests) {
  const times = requests
    .filter((request) => request.status < 500)
    .map((request) => request.durationMs)
    .sort((a, b) => a - b);

  const percentile = (p) => times[Math.ceil(p * times.length) - 1];

  return {
    count: times.length,
    p50: percentile(0.5),
    p95: percentile(0.95),
    slowest: times[times.length - 1],
  };
}
