export default async function ({ load, assert }) {
  const { DoorLog } = await load();
  const log = new DoorLog(['B-7', 'B-9']);
  let entries;
  assert.doesNotThrow(() => {
    entries = log.read(['08:01\tB-7\tLobby', '08:04\tB-3\tLab', '08:09\tB-9\tLab']);
  });
  assert.deepEqual(entries, [
    { time: '08:01', badge: 'B-7', door: 'Lobby' },
    { time: '08:09', badge: 'B-9', door: 'Lab' },
  ]);
  assert.deepEqual(log.unknown, [{ time: '08:04', badge: 'B-3', door: 'Lab' }]);
}
