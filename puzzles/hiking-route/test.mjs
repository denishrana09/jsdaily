export default async function ({ load, assert }) {
  const { routeCard } = await load();
  const route = { name: 'Lake loop', legs: [{ metres: 4200 }, { metres: 6800 }, { metres: 3100 }] };
  assert.deepEqual(routeCard(route), {
    name: 'Lake loop',
    total: '14 km',
    longest: '6.8 km',
    legs: ['4.2 km', '6.8 km', '3.1 km'],
  });
}
