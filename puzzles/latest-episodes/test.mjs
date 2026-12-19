export default async function ({ load, assert }) {
  let calls = 0;
  const getJson = async () => {
    calls += 1;
    if (calls === 1) throw new Error('HTTP 503');
    return [1, 2, 3, 4].map((id) => ({ id, status: id === 4 ? 'draft' : 'published' }));
  };
  const { latestEpisodes } = await load({ modules: { './api.js': { getJson } } });
  const ids = async () => (await latestEpisodes('js-weekly', 2)).map((episode) => episode.id);

  await assert.rejects(ids(), /503/);
  assert.deepEqual(await ids(), [3, 2]);
  assert.deepEqual(await ids(), [3, 2]);
  assert.equal(calls, 2);
}
