export default async function ({ load, assert }) {
  const { queueStatus } = await load();
  const tickets = [
    { code: 'B16', calledAt: '2026-03-04T10:05:00Z' },
    { code: 'B17' }, { code: 'B18' }, { code: 'B19' },
  ];
  const turn = (place, minutes) => ({ place, text: `Your turn in at most ${minutes} minutes.` });
  const notWaiting = { place: null, text: "This ticket isn't waiting." };

  assert.deepEqual(queueStatus(tickets, 'B18', 2), turn(2, 25));
  assert.deepEqual(queueStatus(tickets, 'B19', 2), turn(3, 50));
  assert.deepEqual(queueStatus(tickets, 'B17', 2), turn(1, 25));
  assert.deepEqual(queueStatus(tickets, 'B16', 2), notWaiting);
  assert.deepEqual(queueStatus(tickets, 'B99', 2), notWaiting);
}
