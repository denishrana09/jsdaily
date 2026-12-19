export function createTypingIndicator(me) {
  const typing = [];

  function handle({ type, user }) {
    if (user === me) return;

    if (type === 'typing' && !typing.includes(user)) typing.push(user);
    if (type === 'paused' || type === 'message') {
      const index = typing.indexOf(user);
      if (index !== -1) typing.splice(index, 1);
    }
  }

  function label() {
    if (typing.length === 0) return '';
    if (typing.length === 1) return `${typing[0]} is typing`;
    if (typing.length === 2) return `${typing.join(' and ')} are typing`;
    return 'Several people are typing';
  }

  return { handle, label };
}
