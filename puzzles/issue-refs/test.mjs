export default async function ({ load, assert }) {
  const { issuesMentionedIn } = await load();
  const messages = (...list) => list.map((message) => ({ message }));
  assert.deepEqual(issuesMentionedIn(messages('Fix login #12', '#15 Add export')), [12, 15]);
  assert.deepEqual(issuesMentionedIn(messages('Close #9, #3', 'Tidy', 'Follow up on #9')), [3, 9]);
}
