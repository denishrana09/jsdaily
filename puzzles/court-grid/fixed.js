const SLOT = 45;

function* slotTimes(opens, closes) {
  for (let start = opens; start + SLOT <= closes; start += SLOT) {
    const hour = String(Math.floor(start / 60)).padStart(2, '0');
    yield `${hour}:${String(start % 60).padStart(2, '0')}`;
  }
}

export function bookingGrid({ courts, opens, closes }, bookings) {
  const taken = new Set(bookings.map((b) => `${b.courtId} ${b.time}`));
  const times = [...slotTimes(opens, closes)];

  return courts.map((court) => ({
    name: court.name,
    slots: Array.from(times, (time) => ({
      time,
      free: !taken.has(`${court.id} ${time}`),
    })),
  }));
}
