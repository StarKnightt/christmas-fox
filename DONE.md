# Done

"Christmas Eve Delivery" is built to `PROMPT.md`. The critic's fourth round found nothing
major, so the rounds stopped there. Everything is committed locally. Nothing was pushed, no
GitHub repository was created, and no video was rendered.

## Where things are

| What | Where |
| --- | --- |
| The game | `src/` (plain JavaScript, one canvas, Web Audio; no assets) |
| Run it | `pnpm install`, then `pnpm dev` (or `npm run dev`) |
| Build it | `pnpm build` writes one file, `dist/index.html` (133 kB, 49 kB gzipped) |
| How to play, how it was made, credits | `README.md` |
| The brief, untouched | `PROMPT.md` |
| What was learned, written as a skill file | `LESSONS.md` |
| Log of every round | `PROGRESS.md` |
| Screenshots and critic reports per round | `checks/round-0` to `checks/round-4` |
| Six clean 1920x1080 stills, no UI | `media/stills/` |
| Reference credits | `refs/CREDITS.md` (the reference images themselves are not committed) |

## Critic rounds

| Round | MAJOR found | Fixed |
| --- | --- | --- |
| 1 | 5: fox unreadable at delivery; flat lighting; no visible warm-up; a 14.6 s dead hold before the payoff; no reaction to a useless drop press | all 5 |
| 2 | 1: footprints invisible | yes |
| 3 | 1: foreground boughs read as a clipped dark box | yes |
| 4 | 0 | |

Each round used a fresh critic that had not seen the game, could not edit the project, and
re-checked the earlier MAJORs with its own captures.

## Final checks

Run on the built `dist/index.html`, on the NVIDIA RTX 4060 (the renderer is printed and
asserted on every run; a software renderer fails the run).

- A bot plays the whole game through the player's input path: all five presents delivered,
  the tree lit, the end card reached, a clean restart. Passed.
- A second run delivers in a different order and ends far from the tree. Passed.
- The fox never went under the ground or outside the street on any simulated frame.
- No console errors.
- Frame cost: 0.23 ms per frame in play, 0.41 ms in the finale with 161 particles. The 60 fps
  budget is 16.7 ms. The headless browser is not held to the display rate, so the frame cost
  is the evidence, not a 60 reading.
- Sound: the audio context runs, play peaks at 0.34 and the finale at 0.76, with no clipping.
- The payoff: the fox sits 4.7 s after the last drop and the star lights 10.1 s after it.
- House rules: `H` hides and restores every piece of UI; the "star it on GitHub" line shows
  once after the first ending, never during play and never again; `Wavedash.init()` is called
  when it exists.

## What is not perfect

These are the critic's remaining minor points, left as they are.

- A first-time player takes about 70 to 100 seconds. The brief aims for about 2 minutes.
- The family's wave in the window is small at phone size.
- The fox passes in front of the snowmen.
- A foreground bough can rest at the top of the frame when the fox stops at house 3 or 4.
- Snow on the back row of pines still reads a little striped.
- Chimneys smoke but throw no embers.

## Notes for the repository

- Four local commits on `main`, all with the existing git identity. There is no remote.
- `run-build.ps1` and `run.log` were already in the folder. They are listed in `.gitignore`
  and were not changed or committed.
- `refs/` holds the 22 reference stills. Only `refs/CREDITS.md` is tracked.
- No server, browser or background task was left running.
