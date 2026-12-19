export function digestAudience(subscribers, topic, optOuts) {
  const optedOut = new Set(optOuts.map((email) => email.toLowerCase()));
  const audience = subscribers.filter((person) =>
    person.topics.includes(topic)
  );
  const skipped = [];

  for (let i = 0; i < audience.length; i++) {
    const { email } = audience[i];

    if (optedOut.has(email.toLowerCase())) {
      skipped.push(email);
      audience.splice(i, 1);
      i -= 1;
    }
  }

  return { audience, skipped };
}
