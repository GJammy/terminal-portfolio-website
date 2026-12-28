# lewis³

The source for [lewislewislewis.com](https://lewislewislewis.com): a personal homepage that looks like a retro green terminal and prints my name in O(n³).

There are two terminal panes, both built from the same small engine:

- **Left** runs `neofetch` and `ls ~/links` on its own, then ends with `[process completed]`.
- **Right** shows `lewis.py`, a triple-nested loop, runs it, and then hands you the prompt.

```python
for i in range(n):
    for j in range(n):
        for k in range(n):
            print("lewis")
```

The output is drawn as `n` blocks (one per `i`), each `n × n` (rows `j`, columns `k`), so n = 3 gives a 3×3×3 cube of names flattened onto the screen.

## Commands

| command | what it does |
| --- | --- |
| `python3 lewis.py [n]` | print the name n³ times, n up to 10. Big n is slow on purpose |
| `cat lewis.py` | show the code |
| `optimise` | rewrite it as O(1), which prints only one name |
| `pathfind` | a grid game: tap cells to build walls and watch breadth-first search find a way from `L` to `@`. Try to make the path as long as you can |
| `neofetch`, `ls ~/links` | the same output as the left pane |
| `whoami` | photo, name and a one-line bio |
| `clear`, `help` | what you'd expect |

There are a few more for anyone who pokes around. History (↑ ↓), Tab completion and Ctrl+C all work.

## Files

```
index.html    page structure
style.css     all styling; colours are variables at the top
config.js     everything you'd want to change: content, commands on load, buttons, timings
terminal.js   the terminal engine and commands
photo.jpg     your photo (optional; a placeholder shows without it)
```

No build step, no dependencies. The only thing loaded from outside is the VT323 font from Google Fonts.

## Make it yours

Almost everything lives in **`config.js`**:

- `fetch`: the `neofetch` card, as `[key, value]` pairs. A value can be a function, worked out when the card is drawn (that's how `Resolution` shows the visitor's screen).
- `name`, `bio`, `note`, `links`: what `whoami` and `ls ~/links` print, in both panes.
- `photo`: drop a square-ish image next to `index.html` as `photo.jpg`. It's centre-cropped and dithered to the theme colours automatically. `photoPixels` sets how chunky the dither is.
- `prompt`, `statusBar`: the `lewis@lll:~$` prompt and the bottom bar text.
- `leftPane`, `rightPane`: the commands each pane runs on load.
- `buttons`: the tap-to-run buttons under the right pane (handy on phones).
- `cube`, `pathfind`, `timing`: every number the animations use: max n, when the warning shows, grid size, wall count, typing speed and so on.

**Colours and size:** edit the variables at the top of `style.css`. The photo dither picks up `--g` and `--bg`, so it always matches, and `--text` sets how the text scales with the window.

**Page title and description:** edit `<title>` and `<meta name="description">` in `index.html`.

**Adding a command:** add an entry to the `C` table in `terminal.js`. Each command gets `(args, terminal, job)`:

```js
coffee: (args, t) => t.text('brewing…'),
```

Use `t.text()` for plain lines (safe for any string), `t.add()` for DOM nodes, and check `job.live()` inside long-running commands so Ctrl+C can stop them. Add a line to `HELP` if you want it listed.

## Run it locally

`config.js` and `terminal.js` load as separate files, so serve the folder instead of double-clicking `index.html`:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

It's a static site, so any static host works. With Cloudflare Pages: **Workers & Pages → Create → Pages → Connect to Git**, pick this repo, leave the build command empty and set the output directory to `/`. Then add your domain under **Custom domains**.

## Accessibility

- It respects `prefers-reduced-motion`: animations finish instantly.
- Every button is a real `<button>` with a label, and the output areas are `role="log"`.
- On phones the interactive terminal comes first and the about pane follows.
