const ISSUE_REF = /#(\d+)/g;

export function issuesMentionedIn(commits) {
  const tagged = commits.filter((commit) => commit.message.search(ISSUE_REF) >= 0);

  const ids = tagged.flatMap((commit) =>
    [...commit.message.matchAll(ISSUE_REF)].map((match) => Number(match[1]))
  );

  return [...new Set(ids)].sort((a, b) => a - b);
}
