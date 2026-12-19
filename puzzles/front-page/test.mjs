export default async function ({ load, assert }) {
  const { frontPage } = await load();
  // 'p' is pinned, 'o' is not, 'f' is scheduled for later; ids count from 0.
  const page = (kinds) => frontPage(
    [...kinds].map((kind, i) => ({
      id: i, headline: `Story ${i}`, pinned: kind === 'p', publishAt: kind === 'f' ? 9000 : i,
    })),
    5000,
  ).map((story) => Number(story.url.split('/').pop()));

  assert.deepEqual(page('ooooo'), [4, 3, 2, 1]);
  assert.deepEqual(page('opoof'), [1, 3, 2, 0]);
  assert.deepEqual(page('oop'), [2, 1, 0]);
  assert.deepEqual(page('oopppo'), [4, 3, 2, 5]);
  assert.deepEqual(page('oppppo'), [4, 3, 2, 1]);
  assert.deepEqual(page('pppppo'), [4, 3, 2, 1]);
  assert.equal(page('pppp' + 'o'.repeat(200)).length, 4);
}
