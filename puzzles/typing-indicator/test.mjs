export default async function ({ load, assert }) {
  const { createTypingIndicator } = await load();
  const labelAfter = (...events) => {
    const indicator = createTypingIndicator('Me');
    for (const event of events) {
      const [user, type] = event.split(' ');
      indicator.handle({ user, type });
    }
    return indicator.label();
  };

  assert.equal(labelAfter('Me typing'), '');
  assert.equal(labelAfter('Ana typing', 'Ana typing'), 'Ana is typing');
  assert.equal(labelAfter('Ana typing', 'Ben typing'), 'Ana and Ben are typing');
  assert.equal(labelAfter('Ana typing', 'Ben typing', 'Kim typing'), 'Several people are typing');
  assert.equal(labelAfter('Ana typing', 'Ben typing', 'Ana message'), 'Ben is typing');
  assert.equal(labelAfter('Ana typing', 'Ben typing', 'Ben paused', 'Ben message'), 'Ana is typing');
}
