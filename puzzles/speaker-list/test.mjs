export default async function ({ load, assert }) {
  const maya = { id: 7, name: 'Maya Okafor', company: 'Fjord' };
  const liam = { id: 3, name: 'Liam Novak', company: 'Pixel' };
  const zoe = { id: 9, name: 'Zoe Lind', company: 'Fjord' };
  const { loadSpeakers } = await load({
    globals: {
      fetch: async () => Response.json([
        { speakers: [maya], cancelled: false },
        { speakers: [maya, liam], cancelled: false },
        { speakers: [zoe], cancelled: true },
      ]),
    },
  });
  assert.deepEqual(await loadSpeakers('jsconf'), [liam, maya]);
}
