export default async function ({ load, assert }) {
  const warnings = [];
  const { loadPreferences } = await load({
    globals: {
      fetch: async () => new Response('<html>Back soon</html>', { status: 200 }),
      console: { ...console, warn: (...args) => warnings.push(args) },
    },
  });
  const result = await loadPreferences(7).catch((error) => error);
  assert.deepEqual(result, { theme: 'system', pageSize: 25, language: 'en' });
  assert.equal(warnings.length, 1);
}
