export default async function ({ load, assert }) {
  const timers = new Map();
  let nextId = 1;
  const tracked = [];
  const { setUpHelpSearch } = await load({
    modules: { './analytics.js': { track: (name, data) => tracked.push([name, data]) } },
    globals: {
      setTimeout: (fn) => { timers.set(nextId, fn); return nextId++; },
      clearTimeout: (id) => timers.delete(id),
    },
  });

  const input = Object.assign(new EventTarget(), { value: '' });
  const shown = [];
  const titles = ['Print a label', 'Reset your password'];
  const articles = { search: (term) => titles.filter((title) => title.toLowerCase().includes(term)) };
  setUpHelpSearch(input, articles, (list) => shown.push(list));
  const type = (value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  ['p', 'pr', 'pri', 'prin', 'print'].forEach(type);
  assert.deepEqual(shown.at(-1), ['Print a label']);
  [...timers.values()].forEach((fn) => fn());
  assert.deepEqual(tracked, [['help_search', { term: 'print' }]]);

  type('');
  assert.equal(shown.at(-1).length, 2);
}
