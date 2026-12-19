const MINUTE = 60 * 1000;

// `row` is one record from the bookings table in PostgreSQL.
export function toCalendarEvent(row) {
  const { title, starts_at } = row;
  const minutes = row.minutes ?? 30;
  const room = row.room ?? 'Online';

  const start = new Date(starts_at);
  const end = new Date(start.getTime() + minutes * MINUTE);

  return {
    summary: title.trim(),
    location: room,
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
    status: row.cancelled_at ? 'cancelled' : 'confirmed',
  };
}
