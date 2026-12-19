const MINUTES_PER_CUT = 25;

export function queueStatus(tickets, code, barberCount) {
  const waiting = tickets.filter((ticket) => !ticket.calledAt);
  const index = waiting.findIndex((ticket) => ticket.code === code);

  if (index === -1) {
    return { place: null, text: "This ticket isn't waiting." };
  }

  const rounds = Math.ceil((index + 1) / barberCount);
  return {
    place: index + 1,
    text: `Your turn in at most ${rounds * MINUTES_PER_CUT} minutes.`,
  };
}
