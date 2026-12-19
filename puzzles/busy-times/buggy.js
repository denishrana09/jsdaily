// start and end are minutes after midnight
export function busyTimes(meetings) {
  const ordered = meetings
    .filter((meeting) => meeting.status !== 'declined')
    .sort((a, b) => a.start > b.start);

  const blocks = [];
  for (const { start, end } of ordered) {
    const last = blocks.at(-1);

    if (last && start <= last.end) {
      last.end = Math.max(last.end, end);
    } else {
      blocks.push({ start, end });
    }
  }

  return blocks;
}
