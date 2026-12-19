export default async function ({ load, assert }) {
  const { requestImages } = await load({
    modules: { './telescope-queue.js': { queue: { add: async (request) => request } } },
  });
  const orion = { name: 'M42', kind: 'nebula' };
  const notBefore = new Date('2026-11-05T22:00:00Z');

  assert.deepEqual(await requestImages({ name: 'M31', kind: 'galaxy' }, { notBefore, filter: 'red' }), {
    exposure: 300, frames: 12, filter: 'red', target: 'M31', notBefore, note: '',
  });
  const plain = await requestImages(orion);
  assert.equal(plain.exposure, 600);
  assert.ok(plain.notBefore instanceof Date);
  await assert.rejects(requestImages(orion, { frames: 13 }), RangeError);
  assert.equal((await requestImages(orion, { frames: 12 })).frames, 12);

  const form = { exposure: undefined, frames: 10, filter: undefined, notBefore: undefined, note: undefined };
  const request = await requestImages(orion, form);
  assert.ok(request.notBefore instanceof Date);
  assert.deepEqual({ ...request, notBefore }, {
    exposure: 600, frames: 10, filter: 'h-alpha', target: 'M42', notBefore, note: '',
  });
}
