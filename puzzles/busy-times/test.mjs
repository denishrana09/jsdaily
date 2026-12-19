export default async function ({ load, assert }) {
  const { busyTimes } = await load();
  const at = (start, end, status = 'accepted') => ({ start: start * 60, end: end * 60, status });
  const block = (start, end) => ({ start: start * 60, end: end * 60 });

  assert.deepEqual(busyTimes([at(9, 12), at(10, 11), at(12, 13), at(15, 16, 'declined')]), [block(9, 13)]);
  assert.deepEqual(busyTimes([at(14, 15), at(9, 10)]), [block(9, 10), block(14, 15)]);
}
