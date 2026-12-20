# Questions for you

Each has a default already in place, so nothing is blocked.

1. **Should a finished bug be playable again?** I chose no: opening it shows your result and the explanation. So a replay can never change a score or a streak.
2. **Should analytics count page views too?** I chose no, and send only the three things you listed. That means you'll see how many people finish a bug, but not how many open the site and leave. To count visits, remove the `autoTrack` line in `src/lib/track.js` and add page views to the "Your data" text in `src/pages/about.astro`.
3. **Is it right that the home page moves on at once?** After a player finishes a bug, opening the home page again shows the next one, even on the same day, because you asked for the lowest unfinished bug. The "today's bug is done" message is only with the result.
4. **Should a push to GitHub deploy by itself?** I chose yes in `DEPLOY.md`, with Cloudflare reading the GitHub repository. It only builds, so run `npm run verify` before you push.
5. **Is BigRock still where you manage the domain?** Its nameservers are the ones in use today, so `DEPLOY.md` assumes it.
