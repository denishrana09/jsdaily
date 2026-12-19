const MAX_HOURS = 8;

// request.votes has one entry per person: 'approve', 'deny' or 'question'.
export function decideAccess(request) {
  const votes = request.votes.filter(({ by }) => by !== request.openedBy);

  const denial = votes.find((vote) => vote.choice === 'deny');
  if (denial) return { status: 'denied', by: denial.by };

  if (votes.length > 0 && votes.every((vote) => vote.choice === 'approve')) {
    return { status: 'granted', hours: Math.min(request.hours, MAX_HOURS) };
  }

  return { status: 'pending' };
}
