import { getJson } from './api.js';

const requests = new Map();

function loadEpisodes(showId) {
  if (!requests.has(showId)) {
    const request = getJson(`/api/shows/${showId}/episodes`);
    request.catch(() => requests.delete(showId));
    requests.set(showId, request);
  }
  return requests.get(showId);
}

export async function latestEpisodes(showId, count = 5) {
  const episodes = await loadEpisodes(showId);

  return episodes
    .toReversed()
    .filter((episode) => episode.status === 'published')
    .slice(0, count);
}
