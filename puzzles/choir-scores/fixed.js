export async function findScores(choir, search = '', page = 1) {
  const base = choir.serverUrl.replace(/\/?$/, '/');
  const url = new URL('api/scores', base);
  url.searchParams.set('q', search.trim());
  url.searchParams.set('page', page);

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${choir.token}` },
  });
  if (!response.ok) {
    throw new Error(`The server answered ${response.status}`);
  }

  const { scores, pageCount } = await response.json();
  return {
    hasMore: page < pageCount,
    scores: scores.map(({ title, file }) => ({
      title,
      pdfUrl: new URL(file, response.url).href,
    })),
  };
}
