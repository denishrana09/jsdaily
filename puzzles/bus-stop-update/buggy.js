import { createHash } from 'node:crypto';

async function fetchFrom(mirror, file, signal) {
  const response = await fetch(`${mirror}/${file.name}`, { signal });
  if (!response.ok) throw new Error(`${mirror}: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (hash !== file.sha256) throw new Error(`${mirror}: old or damaged`);
  return bytes;
}

export async function downloadUpdate(file, mirrors) {
  const job = new AbortController();
  const signal = AbortSignal.any([job.signal, AbortSignal.timeout(60_000)]);
  try {
    return await Promise.race(
      mirrors.map((mirror) => fetchFrom(mirror, file, signal))
    );
  } finally {
    job.abort();
  }
}
