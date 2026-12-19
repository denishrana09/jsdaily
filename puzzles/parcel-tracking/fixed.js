import { setTimeout as sleep } from 'node:timers/promises';

const MAX_TRIES = 4;

export async function fetchTracking(parcelId, token) {
  const id = encodeURIComponent(parcelId);
  const url = `https://api.carrier.example/v2/parcels/${id}`;
  const headers = { authorization: `Bearer ${token}` };

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const response = await fetch(url, { headers });
    if (response.ok) return await response.json();

    if (response.status !== 429 || attempt === MAX_TRIES) {
      throw new Error(`Tracking failed: HTTP ${response.status}`);
    }

    const seconds = Number(response.headers.get('retry-after') ?? 1);
    await sleep(seconds * 1000);
  }
}
