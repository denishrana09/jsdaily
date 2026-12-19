// One row per weekday from Sunday, one column per hour, all in UTC.
export function ticketHeatmap(tickets) {
  const counts = Array.from({ length: 7 }, () => Array(24).fill(0));

  for (const ticket of tickets) {
    const opened = new Date(ticket.openedAt);
    counts[opened.getUTCDay()][opened.getUTCHours()] += 1;
  }

  const busiest = Math.max(...counts.flat());

  return counts.map((hours) =>
    hours.map((count) => (busiest === 0 ? 0 : count / busiest))
  );
}
