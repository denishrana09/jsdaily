export default async function ({ load, assert }) {
  const { createPoll } = await load();
  const inbox = [[], []];
  const viewers = new Set(inbox.map((list) => ({ send: (text) => list.push(JSON.parse(text)) })));
  const vote = createPoll('Tea or coffee?', viewers);
  const latest = () => {
    assert.deepEqual(inbox[0], inbox[1]);
    return inbox[0].at(-1);
  };

  vote('ana', 'Tea');
  assert.deepEqual(latest(), { question: 'Tea or coffee?', total: 1, counts: { Tea: 1 } });
  vote('ben', 'Tea');
  vote('cai', 'Coffee');
  assert.deepEqual(latest().counts, { Tea: 2, Coffee: 1 });
  vote('ben', 'Coffee');
  assert.deepEqual(latest(), { question: 'Tea or coffee?', total: 3, counts: { Tea: 1, Coffee: 2 } });
}
