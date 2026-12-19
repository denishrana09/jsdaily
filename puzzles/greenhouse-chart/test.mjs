// Just enough of React to run one hook: state slots, and effects that compare their deps.
function hookRunner() {
  const slots = [];
  let at = 0;
  let pending = [];
  const react = {
    useState(initial) {
      const i = at++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], (next) => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
    useEffect(effect, deps) {
      const i = at++;
      const old = slots[i];
      if (old && deps && deps.every((dep, n) => Object.is(dep, old.deps[n]))) return;
      pending.push(() => {
        old?.cleanup?.();
        slots[i] = { deps, cleanup: effect() };
      });
    },
  };
  const render = (hook) => {
    at = 0;
    const result = hook();
    pending.forEach((run) => run());
    pending = [];
    return result;
  };
  return { react, render };
}

export default async function ({ load, assert }) {
  const { react, render } = hookRunner();
  const timers = new Map();
  let nextId = 1;
  const minutesAgo = (n) => ({ time: Date.now() - n * 60_000, celsius: 20 + n });
  const readings = [minutesAgo(30), minutesAgo(10), minutesAgo(1)];

  const { useTemperatureChart } = await load({
    modules: { react, './sensor-feed.js': { getReadings: () => readings } },
    globals: {
      setInterval: (fn) => { timers.set(nextId, fn); return nextId++; },
      clearInterval: (id) => timers.delete(id),
    },
  });
  const tick = () => {
    [...timers.values()].forEach((fn) => fn());
    return render(useTemperatureChart);
  };

  render(useTemperatureChart);
  let chart = tick();
  assert.equal(chart.minutes, 20);
  assert.equal(chart.points.length, 2);

  chart.zoomOut();
  assert.equal(render(useTemperatureChart).minutes, 40);
  chart = tick();
  assert.equal(chart.points.length, 3);
  assert.equal(timers.size, 1);

  chart.zoomIn();
  chart.zoomIn();
  assert.equal(render(useTemperatureChart).minutes, 10);
}
