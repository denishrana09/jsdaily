export function createPoll(question, viewers) {
  const votes = new Map();

  function sendResults() {
    const counts = new Map();
    for (const option of votes.values()) {
      counts.set(option, (counts.get(option) ?? 0) + 1);
    }

    const total = votes.size;
    const message = JSON.stringify({
      question, total, counts: Object.fromEntries(counts),
    });
    for (const viewer of viewers) viewer.send(message);
  }

  return function vote(voterId, option) {
    votes.set(voterId, option);
    sendResults();
  };
}
