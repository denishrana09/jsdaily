const HOUR = 60 * 60 * 1000;

export function planClasses({ firstClass, sessions, hours }, breaks) {
  const classes = [];

  for (let week = 0; classes.length < sessions; week++) {
    const start = new Date(firstClass);
    start.setDate(start.getDate() + week * 7);

    if (breaks.some(({ from, to }) => start >= from && start < to)) {
      continue;
    }

    const end = new Date(start.getTime() + hours * HOUR);
    classes.push({ number: classes.length + 1, start, end });
  }

  return classes;
}
