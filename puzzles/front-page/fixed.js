const PLACES = 4;

// Stories arrive sorted by publishAt (a timestamp in ms), oldest first.
export function frontPage(stories, now = Date.now()) {
  const live = stories.filter((story) => story.publishAt <= now);

  const pinned = live.filter((story) => story.pinned).slice(-PLACES);
  const others = live.filter((story) => !story.pinned);

  const free = PLACES - pinned.length;
  const latest = free > 0 ? others.slice(-free) : [];

  return [...pinned.reverse(), ...latest.reverse()].map((story) => ({
    headline: story.headline,
    url: `/news/${story.id}`,
  }));
}
