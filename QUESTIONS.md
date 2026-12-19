# Questions for you

Each has a default already in place, so nothing is blocked.

1. **When is launch day?** I set bug #1 to 15 December 2026, so a first visitor has a few past bugs to play. Every day before you launch uses up a puzzle. Change `FIRST_DAY` in `src/lib/day.js` just before launch, and never after it, because saved progress is stored by bug number.
2. **Should a wrong answer break the streak?** I chose no: finishing the puzzle keeps it. The streak is there to bring people back, and losing it to a hard puzzle could do the opposite.
3. **Are three tries right?** I chose three, with a note after each miss and the bug report after the first.
4. **Which analytics tool?** Nothing is sent today. The two events are ready in `src/lib/track.js`.
5. **What happens to www.jsdaily.org?** `wrangler.toml` only covers `jsdaily.org`. I didn't touch DNS. You probably want a redirect from www.
6. **Is GitLab Pages still in use?** I removed `.gitlab-ci.yml`, because it copied `public/` to GitLab Pages and that folder now holds only icons. If you want pushes to deploy to Cloudflare, that needs a new job and a Cloudflare token.
7. **Is it fine that answers can be found?** The site is static, so someone who opens the browser's network tab can read the day's answer, or load a later puzzle. Stopping that needs a server.
