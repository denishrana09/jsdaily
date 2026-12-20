# JSDaily progress

Last updated: 2026-12-20
Branch: main (on GitHub, live at https://jsdaily.org)

## Done
- 50 numbered bugs, all open from the start, each with its own page, such as `/bugs/12-cold-store-check/`. The first addresses, with only the number, redirect there
- Home page with the next unfinished bug, a list of all bugs, a finish screen, about and 404 pages
- Streaks by calendar day: any bug counts, once
- 16 more puzzles held back for the next set, tested with the others
- Umami analytics: page views, what players do, and a way to tell people from bots. The privacy text on the About page follows the setting
- For search engines: a sitemap with dates from git, and structured data on the home page, the list and every bug
- `DEPLOY.md` for Cloudflare, the domain, www, and switching off GitLab Pages
- Every puzzle was solved by 2 fresh agents without the answer, and the explanations were checked by running the code

## Tested
- `npm run verify`: date, streak and grading rules, all 66 puzzles, links and head tags, every bug played at phone width, whole visits in Chrome, and analytics on and off
- Screenshots at phone and laptop size, in light and dark

## Next
- Finish `DEPLOY.md`: parts 1 to 4 are done. Part 5 (switch off GitLab Pages) is left, and part 6 (analytics) needs a check that events arrive in Umami, then the segment and cohorts from "Who is visiting?"
- Turn off Cloudflare's own visitor counter (`DEPLOY.md`, part 3). On 2026-12-20 it was still added to the pages, and the About page doesn't mention it
- Add `jsdaily.org` to Google Search Console and submit `https://jsdaily.org/sitemap.xml`
- Let a few real developers play before you tell many people. After launch the order can't change, and the difficulty labels are a guess: the solvers were AI agents and found most puzzles easy

## Known problems
- Not tried on a real phone or in Safari. The checks use Chrome at phone size.
- No event has been sent to a real Umami account. The real Umami script was run once with its requests caught on this machine, and it sent what the About page says.
- `npm audit` listed 4 moderate warnings, all inside Astro's build tools. None of that code reaches visitors.
- Anyone who opens the browser's developer tools can find the answers. That's accepted: the site has no server.
