# JSDaily

One JavaScript bug a day, at [jsdaily.org](https://jsdaily.org). Everyone gets the same short piece of realistic code. One line is wrong, and you have three tries to find it.

It is a static site built with Astro. There is no server, account or database: progress is kept in the browser.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm run preview    # serves dist/
```

On localhost you can open any day: `http://localhost:4321/?date=2027-01-03`. Add a time, such as `?date=2027-01-03T23:59:50`, to watch midnight arrive. This does nothing on the real site.

## Check it

```bash
npm test           # dates, streaks, grading, every puzzle, colour contrast
npm run verify     # the same, plus a build and checks in a real browser
```

The browser checks use the Chrome or Edge already on the machine. They skip themselves if there is none. Screenshots go to `.tmp/shots/`.

## Where things are

| Path | What it is |
| --- | --- |
| `puzzles/` | The puzzles and the order they run in. See [puzzles/README.md](puzzles/README.md) for how to write one. |
| `src/lib/day.js` | Which puzzle belongs to which day. `FIRST_DAY` is the date of bug #1. |
| `src/lib/grade.js`, `store.js` | The rules of a game, streaks and saved progress. |
| `src/lib/track.js` | The one tracking function. It does nothing until an analytics tool is added. |
| `src/scripts/game.js` | The game on the page. |
| `design/` | Source of the share image and icons. `npm run images` draws them again. |
| `wrangler.toml` | Cloudflare settings. |
