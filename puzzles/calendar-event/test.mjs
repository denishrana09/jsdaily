export default async function ({ load, assert }) {
  const { toCalendarEvent } = await load();
  const row = {
    title: 'Design review ', starts_at: new Date('2026-03-04T10:00:00Z'),
    minutes: 45, room: 'Oslo', cancelled_at: null,
  };
  assert.deepEqual(toCalendarEvent(row), {
    summary: 'Design review',
    location: 'Oslo',
    start: { dateTime: '2026-03-04T10:00:00.000Z' },
    end: { dateTime: '2026-03-04T10:45:00.000Z' },
    status: 'confirmed',
  });

  const event = toCalendarEvent({ ...row, minutes: null, room: null, cancelled_at: new Date() });
  assert.equal(event.status, 'cancelled');
  assert.equal(event.end.dateTime, '2026-03-04T10:30:00.000Z');
  assert.equal(event.location, 'Online');
}
