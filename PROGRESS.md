# JSDaily progress

Last updated: 2026-12-19
Branch: jsdaily-v1 (local only, not pushed or deployed)

## Done
- 50 numbered bugs, all open from the start, each with its own page at `/bugs/1/` to `/bugs/50/`
- Home page with the next unfinished bug, a list of all bugs, a finish screen, about and 404 pages
- Streaks by calendar day: any bug counts, once
- 16 more puzzles held back for the next set, tested with the others
- Umami analytics, built in but off, with privacy text on the About page that follows the setting
- `DEPLOY.md` for Cloudflare, the domain, www, and switching off GitLab Pages
- Every puzzle was solved by 2 fresh agents without the answer, and the explanations were checked by running the code

## Tested
- `npm run verify`: date, streak and grading rules, all 66 puzzles, links and head tags, every bug played at phone width, whole visits in Chrome, and analytics on and off
- Screenshots at phone and laptop size, in light and dark

## Next
- Follow `DEPLOY.md`
- Let a few real developers play before you tell many people. After launch the order can't change, and the difficulty labels are a guess: the solvers were AI agents and found most puzzles easy

## Known problems
- Not tried on a real phone or in Safari. The checks use Chrome at phone size.
- Not deployed. `wrangler.toml`, the 404 page and `public/_headers` work in Cloudflare's local tool (`wrangler dev`), but the domain and the www redirect are untested.
- No event has been sent to a real Umami account. The real Umami script was run once with its requests caught on this machine, and it sent what the About page says.
- `npm audit` listed 4 moderate warnings, all inside Astro's build tools. None of that code reaches visitors.
- Anyone who opens the browser's developer tools can find the answers. That's accepted: the site has no server.
