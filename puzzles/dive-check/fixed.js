const HOUR = 60 * 60 * 1000;
const DEPTH_WITHOUT_CARD = 12;

export function checkGuest(guest, dive) {
  const { card, lastDive, medical, flightHome } = guest;
  const maxDepth = card?.maxDepth ?? DEPTH_WITHOUT_CARD;
  const restFrom = dive.startsAt.getTime() - HOUR;
  const flyFrom = dive.endsAt.getTime() + 24 * HOUR;

  const problems = [
    dive.depth > maxDepth && `Can only go down to ${maxDepth} m`,
    lastDive?.endsAt > restFrom && 'Needs an hour of rest',
    !(medical?.validUntil >= dive.endsAt) && 'Needs a valid certificate',
    flightHome?.departsAt < flyFrom && 'Flies too soon',
  ].filter(Boolean);

  return { canDive: problems.length === 0, problems };
}
