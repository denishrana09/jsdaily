export default async function ({ load, assert }) {
  const pending = {};
  const input = Object.assign(new EventTarget(), { value: '' });
  const list = { shown: [], replaceChildren(...options) { this.shown = options.map((o) => o.value); } };
  const { setUpAirportSearch } = await load({
    modules: {
      './airports-api.js': {
        searchAirports: (query) => new Promise((resolve) => { pending[query] = resolve; }),
      },
    },
    globals: {
      Option: class { constructor(text, value) { Object.assign(this, { text, value }); } },
      setTimeout: (callback) => { callback(); },
      clearTimeout: () => {},
    },
  });
  const type = (value) => { input.value = value; input.dispatchEvent(new Event('input')); };
  const answer = async (query, code) => {
    pending[query]([{ city: query, code }]);
    await new Promise((resolve) => setImmediate(resolve));
  };
  setUpAirportSearch(input, list);

  type('Lo');
  type('Lon');
  await answer('Lon', 'LHR');
  assert.deepEqual(list.shown, ['LHR']);
  await answer('Lo', 'LAX');
  assert.deepEqual(list.shown, ['LHR']);
}
