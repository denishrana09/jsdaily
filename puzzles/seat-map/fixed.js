const seatMaps = new Map();

async function fetchSeatMap(venueId) {
  const response = await fetch(`/api/venues/${venueId}/seat-map`);
  if (!response.ok) throw new Error(`Seat map: HTTP ${response.status}`);

  const { sections } = await response.json();
  return sections.flatMap((section) =>
    section.seats.map((seat) => ({ ...seat, section: section.name }))
  );
}

export function loadSeatMap(venueId) {
  const known = seatMaps.get(venueId);
  if (known) return known;

  const loading = fetchSeatMap(venueId);
  seatMaps.set(venueId, loading);
  loading.catch(() => seatMaps.delete(venueId));
  return loading;
}
