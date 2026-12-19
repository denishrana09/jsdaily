export default async function ({ load, assert }) {
  const saved = { p1: { id: 'p1', residentId: 7, plate: 'AB123' } };
  const { changePlate } = await load({
    modules: {
      './log.js': { log: { warn() {} } },
      './permit-store.js': {
        permits: {
          find: async (id) => saved[id],
          update: async (id, changes) => ({ ...Object.assign(saved[id], changes) }),
        },
      },
    },
  });

  async function patch(id, plate, user) {
    let code = 200;
    let answer;
    const res = {
      status(value) { code = value; return res; },
      json(body) {
        if (answer) throw new Error('Cannot set headers after they are sent to the client');
        answer = { code, body };
        return res;
      },
    };
    await changePlate({ params: { id }, body: { plate }, user }, res).catch(() => {});
    return answer;
  }

  const owner = { id: 7, role: 'resident' };
  assert.deepEqual(await patch('p1', 'cd-45 6', owner), {
    code: 200, body: { id: 'p1', residentId: 7, plate: 'CD456' },
  });
  assert.equal((await patch('p1', 'CD 789', { id: 1, role: 'clerk' })).body.plate, 'CD789');
  assert.equal((await patch('p1', '??', owner)).code, 400);
  assert.equal((await patch('p1', undefined, owner)).code, 400);
  assert.equal((await patch('p2', 'CD456', owner)).code, 404);

  assert.equal((await patch('p1', 'XY999', { id: 8, role: 'resident' })).code, 403);
  assert.equal(saved.p1.plate, 'CD789');
}
