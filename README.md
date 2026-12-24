# JSDaily

One JavaScript bug a day, at [jsdaily.org](https://jsdaily.org). Each is a short piece of realistic code with one wrong line, and you have three tries to find it.

There are 50 bugs, numbered and the same for everyone. All are open from the start. The home page gives you the first one you haven't finished, and your streak counts the days in a row on which you finished at least one.

It is a static site built with Astro. There is no account or database: progress is kept in the browser. The only code on a server is a small Cloudflare Worker that passes analytics on to Umami.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm run preview    # serves dist/
```

To try out streaks on localhost, pretend it is another day: `http://localhost:4321/?date=2027-01-03`. Add a time, such as `?date=2027-01-03T23:59:50`, to watch midnight pass. Links on the page keep the date. This does nothing on the real site.

To put it online, follow [DEPLOY.md](DEPLOY.md).

## Check it

```bash
npm test           # dates, streaks, grading, every puzzle, colour contrast
npm run verify     # the same, plus a build and checks in a real browser
```

The browser checks use the Chrome or Edge already on the machine. They skip themselves if there is none. Screenshots go to `.tmp/shots/`.

## Where things are

| Path | What it is |
| --- | --- |
| `puzzles/` | The puzzles, and `order.json` with their numbers. See [puzzles/README.md](puzzles/README.md) for how to write and add them. |
| `src/pages/bugs/` | One page per bug, such as `/bugs/12-cold-store-check/`, and the list of all of them. `public/_redirects` keeps the first, number-only addresses working. |
| `src/lib/grade.js`, `store.js`, `day.js` | The rules of a game, saved progress, streaks and calendar days. |
| `src/lib/track.js` | Analytics with Umami. Empty `UMAMI_WEBSITE_ID` to turn them off. "Who is visiting?" in [DEPLOY.md](DEPLOY.md) says how to read them. |
| `src/scripts/` | What runs on the page: the game, the list, the finish screen and counting visits. |
| `design/` | Source of the share image and icons. `npm run images` draws them again. |
| `worker/index.js` | Runs on Cloudflare only for addresses that aren't a file. It passes Umami's script and events through `jsdaily.org/jsd/`. |
| `wrangler.toml` | Cloudflare settings. |
