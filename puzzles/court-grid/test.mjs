export default async function ({ load, assert }) {
  const { bookingGrid } = await load();
  const courts = [{ id: 1, name: 'Court 1' }, { id: 2, name: 'Court 2' }];

  const [only] = bookingGrid({ courts: [courts[0]], opens: 555, closes: 700 }, []);
  assert.deepEqual(only.slots.map((slot) => slot.time), ['09:15', '10:00', '10:45']);

  const bookings = [{ courtId: 2, time: '09:45' }];
  assert.deepEqual(bookingGrid({ courts, opens: 540, closes: 630 }, bookings), [
    { name: 'Court 1', slots: [{ time: '09:00', free: true }, { time: '09:45', free: true }] },
    { name: 'Court 2', slots: [{ time: '09:00', free: true }, { time: '09:45', free: false }] },
  ]);
}
