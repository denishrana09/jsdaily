# JSDaily progress

Started: 2026-12-19 15:35 (IST). Stop after about 16:35.
Branch: jsdaily-v1 (local only, not pushed)

## Done
- Playable site: today, archive, about, 404, share, streak, countdown, light and dark
- 65 puzzles in order. Each has a test, and 2 fresh agents each solved it without the answer (130 of 130 right)
- Tests for dates, streaks and grading, plus browser checks at phone and desktop sizes
- A fresh clone installs, builds and passes every check (tried with the first 41 puzzles)

## Next
- Fact-check every explanation by running the code
- Play the site as a first-time visitor and fix what feels off

## Known problems
- The puzzles run out after 65 days and then start again. Add new ones at the end of `puzzles/order.json` before that, because adding them later changes which puzzle belongs to which past day.
- Anyone who looks in the browser's network tab can find the answers. See QUESTIONS.md.
