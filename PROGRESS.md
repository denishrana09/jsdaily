# JSDaily progress

Started: 2026-12-19 15:35 (IST). Stop after about 16:35.
Branch: jsdaily-v1 (local only, not pushed)

## Done
- Playable site: today, archive, about, 404, share, streak, countdown, light and dark
- 66 puzzles in order. Each has a test, and 2 fresh agents each solved it without the answer (132 of 132 right)
- The 5 weakest puzzles replaced with stronger ones
- Tests for dates, streaks and grading, plus browser checks at phone and desktop sizes
- A fresh clone installs, builds and passes every check (last tried with 65 puzzles, before the final swap)
- Explanations fact-checked by separate agents running the code. For the 6 newest puzzles only the examples were re-checked after the author
- Played as a first-time visitor on a phone and a laptop

## Next
- Answer QUESTIONS.md, set `FIRST_DAY`, then deploy
- Let a few real developers play. The difficulty labels are a guess: the solvers were AI agents and found most puzzles easy

## Known problems
- Not tried on a real phone or in Safari. The checks use Chrome at phone size, and one full game was played in Firefox.
- Not deployed, so `wrangler.toml` and `public/_headers` are untested on Cloudflare.
- `npm audit` lists 4 moderate warnings, all inside Astro's build tools. None of that code reaches visitors.
- The puzzles run out after 66 days (on 18 February 2027 with the current first day) and then start again. Add new ones at the end of `puzzles/order.json` before that, because adding them later changes which puzzle belongs to which past day.
- Anyone who looks in the browser's network tab can find the answers. See QUESTIONS.md.
