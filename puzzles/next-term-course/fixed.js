import { randomUUID } from 'node:crypto';

export function courseForTerm(course, term) {
  const next = {
    ...course,
    id: randomUUID(),
    term: term.name,
    status: 'draft',
    students: [],
  };

  next.price = term.price ?? course.price;
  next.schedule = { ...course.schedule, startsOn: term.startsOn };
  next.lessons = course.lessons.map((lesson) => ({
    ...lesson,
    recordingUrl: null,
  }));

  return next;
}
