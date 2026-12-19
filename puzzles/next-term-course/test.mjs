export default async function ({ load, assert }) {
  const { courseForTerm } = await load();
  const course = {
    id: 'c1', term: 'Spring 2026', status: 'running', price: 240, students: ['s1', 's2'],
    schedule: { weekday: 'Monday', time: '18:00', room: 'B2', startsOn: '2026-01-12' },
    lessons: [{ title: 'Basics', recordingUrl: '/r/1' }],
  };
  const before = structuredClone(course);
  const next = courseForTerm(course, { name: 'Autumn 2026', price: 0, startsOn: '2026-09-07' });

  assert.notEqual(next.id, 'c1');
  assert.deepEqual({ ...next, id: 'new' }, {
    id: 'new', term: 'Autumn 2026', status: 'draft', price: 0, students: [],
    schedule: { weekday: 'Monday', time: '18:00', room: 'B2', startsOn: '2026-09-07' },
    lessons: [{ title: 'Basics', recordingUrl: null }],
  });
  assert.deepEqual(course, before);
}
