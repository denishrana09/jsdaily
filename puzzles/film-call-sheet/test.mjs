export default async function ({ load, assert }) {
  const { callSheet } = await load();
  const at = (time) => new Date(`2026-05-11T${time}:00Z`);
  const shots = [
    { scene: 7, startsAt: at('13:00'), status: 'planned', actorIds: ['a2'] },
    { scene: 42, startsAt: at('09:30'), status: 'planned', actorIds: ['a1', 'a2'] },
    { scene: 42, startsAt: at('08:00'), status: 'planned', actorIds: ['a1'] },
    { scene: 12, startsAt: at('16:00'), status: 'cut', actorIds: ['a3'] },
  ];
  const before = structuredClone(shots);
  const cast = new Map([['a1', 'Ines'], ['a2', 'Tom'], ['a3', 'Kofi']]);

  const sheet = callSheet(shots, cast);
  const scene42 = { title: 'Scene 42', startsAt: at('08:00'), shotCount: 2, actors: ['Ines', 'Tom'] };
  const scene7 = { title: 'Scene 7', startsAt: at('13:00'), shotCount: 1, actors: ['Tom'] };
  assert.deepEqual(sheet.find((scene) => scene.title === 'Scene 42'), scene42);
  assert.deepEqual(shots, before);
  assert.deepEqual(sheet, [scene42, scene7]);
}
