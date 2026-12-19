export default async function ({ load, assert }) {
  const asked = [];
  const servers = ['https://noten.example/api/scores', 'https://st-anna.example/music/api/scores'];
  const fetch = async (input, { headers }) => {
    const url = new URL(input);
    asked.push({ url: url.href, auth: headers.Authorization });
    const ok = servers.includes(url.origin + url.pathname);
    return {
      ok,
      status: ok ? 200 : 404,
      url: url.href,
      json: async () => ({ scores: [{ title: 'Locus iste', file: 'scores/81.pdf' }], pageCount: 2 }),
    };
  };
  const { findScores } = await load({ globals: { fetch } });
  const found = (pdfUrl, hasMore) => ({ hasMore, scores: [{ title: 'Locus iste', pdfUrl }] });

  assert.deepEqual(
    await findScores({ serverUrl: 'https://noten.example', token: 't1' }, ' locus iste ', 2),
    found('https://noten.example/api/scores/81.pdf', false),
  );
  assert.deepEqual(asked, [
    { url: 'https://noten.example/api/scores?q=locus+iste&page=2', auth: 'Bearer t1' },
  ]);

  for (const serverUrl of ['https://st-anna.example/music/', 'https://st-anna.example/music']) {
    const result = await findScores({ serverUrl, token: 't2' }).catch((error) => error.message);
    assert.deepEqual(result, found('https://st-anna.example/music/api/scores/81.pdf', true));
  }
}
