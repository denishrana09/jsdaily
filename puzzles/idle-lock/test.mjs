export default async function ({ load, assert }) {
  const page = new EventTarget();
  const timers = new Map();
  let nextId = 1;
  const { startIdleLock } = await load({
    globals: {
      document: page,
      setTimeout: (fn, ms) => { timers.set(nextId, { fn, ms }); return nextId++; },
      clearTimeout: (id) => timers.delete(id),
    },
  });

  let locked = 0;
  const stop = startIdleLock(() => { locked++; }, 5);
  for (const type of ['pointerdown', 'keydown', 'wheel']) page.dispatchEvent(new Event(type));
  assert.deepEqual([...timers.values()].map((timer) => timer.ms), [300_000]);

  stop();
  assert.equal(timers.size, 0);
  page.dispatchEvent(new Event('pointerdown'));
  [...timers.values()].forEach((timer) => timer.fn());
  assert.equal(locked, 0);
}
