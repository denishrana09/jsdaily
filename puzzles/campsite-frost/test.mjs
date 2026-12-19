export default async function ({ load, assert }) {
  const messages = [];
  const { shutForFrost } = await load({
    modules: { './warden.js': { messageWarden: async (places) => { messages.push(places); } } },
  });
  let closed = 0;
  const valve = (place, flow, outdoors = true) => ({
    place,
    outdoors,
    close: async () => {
      closed += 1;
      if (flow === null) throw new Error('no answer');
      return flow;
    },
  });
  const cold = [6, 3, -1, -2];

  const mild = [valve('Pitch 1', 0)];
  assert.equal(await shutForFrost(mild, [9, 5, 4, 7]), null);
  assert.equal(closed, 0);

  const dripping = [valve('Kitchen', 4, false), valve('Pitch 1', 0), valve('Pitch 2', 0.5)];
  assert.deepEqual(await shutForFrost(dripping, cold), { shut: 1, toVisit: 1 });
  assert.equal(closed, 2);
  assert.deepEqual(messages, [['Pitch 2']]);

  const silent = [valve('Pitch 1', 0), valve('Pitch 2', null), valve('Pitch 3', 0)];
  assert.deepEqual(await shutForFrost(silent, cold), { shut: 2, toVisit: 1 });
  assert.deepEqual(messages[1], ['Pitch 2']);
}
