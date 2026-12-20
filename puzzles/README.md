# Writing a puzzle

Each puzzle is a folder here, named after what the code does.

## Numbers

`order.json` lists the folders that are on the site. The first is bug 1, the second is bug 2, and so on.

**After launch, never move, remove, rename or swap anything in `order.json`. Only add to the end.** A bug's number and folder name are in its address, in what people have shared, and in the progress saved in every player's browser. If bug 12 becomes another puzzle, old links open the wrong one and players see a result for a bug they never played. To repair a puzzle, change the files in its folder and leave its place alone.

To add more bugs, add their folder names to the end of `order.json`. Nothing else has to change: the pages, the list, the sitemap, the finish screen and every "50" in the text follow the length of that file. Someone who had finished all 50 gets bug 51 on their next visit.

A folder that isn't in `order.json` is held back: it's tested with the others, but nothing of it is on the site. There are 16 waiting for the next set. `invoice-export` has the same kind of bug as the code in the share image (`design/og.html`), so give one of them something else before it goes on the site.

When you choose an order, put easy ones between the hard ones, and keep puzzles on the same topic a few places apart.

## Files

| File | What it is |
| --- | --- |
| `buggy.js` | The code the player sees. |
| `fixed.js` | The same code with the smallest sensible fix. |
| `puzzle.json` | The text around it. |
| `test.mjs` | Fails on `buggy.js` with an assertion, passes on `fixed.js`. |

Check one with `npm run test:puzzles -- folder-name`, or all of them, held back ones too, with `npm run test:puzzles`.

## The code

- Something a developer would really write or review at work, in modern JavaScript. 9 to 22 lines, at most 76 characters wide.
- Exactly one bug. Read every other line as a picky reviewer: missing checks, odd names, bad edge cases. If a fair player could argue for another line, fix that line or cover it in the brief.
- The bug must be on one line that a player can point to. If something is missing, the line that should have had it is the answer.
- It must break for ordinary input, not only in a strange case.
- Names and comments must not hint at the bug, and must not lie either. Few comments, or none.
- No syntax errors, trivia, or lint-only problems. No code that only fails in old browsers.

## puzzle.json

| Field | What to write |
| --- | --- |
| `title` | What the code does, in 2 to 5 words. Never a hint. |
| `difficulty` | `easy`: most working developers see it in a minute. `medium`: takes a careful read. `hard`: many will miss it. |
| `topic` | One or two words, shown nowhere before the end. |
| `file` | A believable file name. |
| `brief` | What the code should do, in 1 to 3 sentences. Say anything a player needs to rule out other lines. Never a hint. |
| `bugLine` | The line number in `buggy.js`, counting from 1. |
| `alsoAccept` | Other lines that are just as fair an answer. Usually leave it out. |
| `report` | What a user or colleague would report: the symptom, not the cause. Shown after the first miss. |
| `why` | What goes wrong, in 2 or 3 short sentences. |
| `example` | `input`, `expected` and `actual`, each a few words. It must be true: run it. |
| `fix` | The fix and why it works, in 1 or 2 sentences. |
| `notes` | For each tempting line that is fine, one sentence on why. At least 2, better 3 to 5. |

Write plain, friendly English for a developer whose first language may not be English. Put code in `backticks`. Use "you" and contractions. No em dashes, no "simply", no "subtle".

## test.mjs

```js
export default async function ({ load, assert }) {
  const { total } = await load({
    modules: { './api.js': { getPrice: async () => 5 } }, // stand-ins for imports
    globals: { document: fakeDocument },                  // put on globalThis until the test ends
  });
  assert.equal(await total(['a', 'b']), 10);
}
```

Node built-ins can be imported without a stand-in. Set `process.env.TZ` in the test if the result depends on the time zone; it is put back afterwards. The test must fail on `buggy.js` through `assert`, not by crashing, and must not wait longer than it has to.
