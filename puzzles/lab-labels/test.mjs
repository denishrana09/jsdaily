export default async function ({ load, assert }) {
  let now = 0;
  let timers = [];
  const after = (ms, run, every) => { timers.push({ at: now + ms, run, every }); };
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  const pass = async (ms) => {
    const end = now + ms;
    for (;;) {
      await settle();
      const next = timers.filter((timer) => timer.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      now = next.at;
      timers = timers.filter((timer) => timer !== next);
      if (next.every) after(next.every, next.run, next.every);
      next.run();
    }
    now = end;
  };

  const samples = [];
  const register = (count) => {
    for (let i = 0; i < count; i++) {
      samples.push({ id: samples.length, code: `S${samples.length}`, printed: false });
    }
  };
  const labels = [];
  const { startLabelPrinting } = await load({
    modules: {
      './samples-db.js': {
        findSamples: async ({ printed }) => samples.filter((sample) => sample.printed === printed),
        markPrinted: async (id) => { samples[id].printed = true; },
      },
      './label-printer.js': {
        print: (text) => new Promise((resolve) => {
          after(1000, () => { labels.push(text.split('\n')[0]); resolve(); });
        }),
      },
    },
    globals: {
      setInterval: (run, ms) => after(ms, run, ms),
      setTimeout: (run, ms) => after(ms, run),
    },
  });
  const codes = () => samples.map((sample) => sample.code);

  register(3);
  startLabelPrinting();
  await pass(15_000);
  assert.deepEqual(labels, codes());

  register(30);
  await pass(120_000);
  assert.equal(new Set(labels).size, 33);
  assert.deepEqual(labels, codes());
}
