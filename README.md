# Bit Drop

**[Play it here](https://spy1198.github.io/bit-drop/)** on a computer or a phone. No account needed.

![Numbers falling into a well, with the bits below it](docs/screenshot.png)

Numbers fall. Flip the bits until they add up to a number in binary, before it lands.

It is plain HTML, CSS and JavaScript. There is no framework, no build step and no library.

I built this project with the help of Claude Code.

## How to play

1. Every bit is worth the number above it: 1, 2, 4, 8 and so on.
2. Turn bits on until they add up to a falling number. 13 is 8 + 4 + 1, so the bits are 1101.
3. The number is gone as soon as it matches. The bits stay as they are.
4. A number that lands becomes a row that shows its answer. 6 rows end the game.

Start with 4, 6 or 8 bits. Every 8 hits are a level, and later levels have more bits
and fall faster. Every 5 hits without a miss multiply your points by one more, up to 5
times. 10 hits in a row remove a row.

Keyboard: 1 to 8 flip a bit from left to right, 0 turns all bits off, and P pauses.
On a phone, tap the bits.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly does not work,
because browsers only load JavaScript modules from a web server.

Run the tests with `node --test`. Run the simulated players with `node scripts/measure.js`.

The game can be installed as an app: use "Install the app" in the start window, or
"Add to Home screen" in the browser menu. It works offline.

After changing the game, run `node scripts/update-files.js`. It writes a new file
list into `sw.js`, so players get the new version. The tests fail if you forget.

## The files

| File | What it does |
|---|---|
| `js/levels.js` | Bits, speed and distance for every level |
| `js/game.js` | The rules: falling, matching, the pile and the points |
| `js/view.js` | Draws the well, the bits and the effects |
| `js/main.js` | The game page: clock, buttons and keys |
| `js/sounds.js` | Short sounds, made in the browser |
| `js/saves.js` | Best scores and the sound setting |
| `js/app.js` | Installing the game, and new versions |
| `sw.js` | Keeps a copy, so the game opens without internet |
| `scripts/measure.js` | Simulated players, to see how hard the game is |

## How hard it is

Simulated players that need a moment to read a number and to flip each bit, 200 games each:

| Player | Start | Time | Level reached |
|---|---|---|---|
| Beginner | 4 bits | 3.3 minutes | 5 |
| Average | 4 bits | 4.6 minutes | 11 |
| Fast | 4 bits | 4.1 minutes | 17 |

They are only a rough guess. Real players get better while they play.

## Limits

- Best scores are saved in your browser, so another device starts at 0.
- The game pauses when its window is not in front.

## Licence

MIT, see [LICENSE](LICENSE).
