import { log } from './log.js';

const LAB_URL = 'https://api.petlab.example/v2';

async function askLab(path) {
  const response = await fetch(`${LAB_URL}${path}`, {
    headers: { authorization: `Bearer ${process.env.LAB_TOKEN}` },
    signal: AbortSignal.timeout(10_000),
  });
  log.debug(`${path} ${response.status} ${await response.clone().text()}`);
  return response;
}

export async function getUnusualValues(sampleId) {
  const response = await askLab(`/samples/${encodeURIComponent(sampleId)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Lab answered ${response.status}`);

  const { values } = await response.json();
  return values.filter((v) => v.value < v.low || v.value > v.high);
}
