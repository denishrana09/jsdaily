export default async function ({ load, assert }) {
  const { planClasses } = await load();
  process.env.TZ = 'Europe/Berlin';
  const local = (d) => `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;

  const winter = planClasses(
    { firstClass: new Date(2026, 0, 13, 18, 30), sessions: 3, hours: 2 },
    [{ from: new Date(2026, 0, 19), to: new Date(2026, 0, 27) }]);
  assert.deepEqual(winter.map((c) => local(c.start)), ['1/13 18:30', '1/27 18:30', '2/3 18:30']);
  assert.deepEqual(winter.map((c) => c.number), [1, 2, 3]);
  assert.equal(local(winter[0].end), '1/13 20:30');

  const spring = planClasses({ firstClass: new Date(2026, 2, 17, 18, 30), sessions: 3, hours: 2 }, []);
  assert.deepEqual(spring.map((c) => local(c.start)), ['3/17 18:30', '3/24 18:30', '3/31 18:30']);
}
