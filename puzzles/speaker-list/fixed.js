export async function loadSpeakers(eventId) {
  const response = await fetch(`/api/events/${eventId}/sessions`);
  if (!response.ok) {
    throw new Error(`Could not load sessions: HTTP ${response.status}`);
  }

  const sessions = await response.json();
  const speakers = sessions
    .filter((session) => !session.cancelled)
    .flatMap((session) => session.speakers);

  const unique = [...new Map(speakers.map((s) => [s.id, s])).values()];
  return unique.sort((a, b) => a.name.localeCompare(b.name));
}
