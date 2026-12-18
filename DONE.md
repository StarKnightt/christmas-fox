# Done

"Christmas Eve Delivery" is built to `PROMPT.md`. The critic ran six rounds, the most the
brief allows, and found nothing major in the last three. Everything is committed locally.
Nothing was pushed, no GitHub repository was created, and no video was rendered.

## Where things are

| What | Where |
| --- | --- |
| The game | `src/` (plain JavaScript, one canvas, Web Audio; no assets) |
| Run it | `pnpm install`, then `pnpm dev` (or `npm run dev`) |
| Build it | `pnpm build` writes one file, `dist/index.html` (135 kB, 49 kB gzipped) |
| How to play, how it was made, credits | `README.md` |
| The brief, untouched | `PROMPT.md` |
| What was learned, written as a skill file | `LESSONS.md` |
| Log of every round | `PROGRESS.md` |
| Screenshots and critic reports per round | `checks/round-0` to `checks/round-6` |
| Six clean 1920x1080 stills, no UI | `media/stills/` |
| Reference credits | `refs/CREDITS.md` (the reference images themselves are not committed) |

## Critic rounds

| Round | MAJOR found | Fixed |
| --- | --- | --- |
| 1 | 5: fox unreadable at delivery; flat lighting; no visible warm-up; a 14.6 s dead hold before the payoff; no reaction to a useless drop press | all 5 |
| 2 | 1: footprints invisible | yes |
| 3 | 1: foreground boughs read as a clipped dark box | yes |
| 4 | 0 | |
| 5 | 0 (after the street was lengthened) | |
| 6 | 0 (after the fixes to round 5's minor points) | |

Each round used a fresh critic that had not seen the game, could not edit the project, and
re-checked the earlier MAJORs with its own captures. Nothing in the game was changed after
round 6, so the build it reviewed is the build that is committed.

## The end state, item by item

| The brief asks for | How it was shown |
| --- | --- |
| Runs from `npm run dev` | `tools/devscript.mjs` starts the `dev` script as a child process, opens the address it prints and plays the first second. Passed through `pnpm run dev`, and as the bare `vite` command with `node_modules/.bin` on the PATH, which is what `npm run dev` runs. See the first point under "What is not perfect" |
| Builds to one static `index.html` | `pnpm build` writes `dist/index.html`, 135 kB, everything inlined, relative paths. The full check passes against that file |
| 60 fps | Measured in real time at 1920x1080 on the RTX 4060. This screen refreshes at 200 Hz and the game held 200 fps in play and in the finale, with 0 of 300 frames later than a 60 Hz frame. On a 60 Hz frame clock it held 60 fps in both, with 0 of 300 frames over the 16.7 ms budget (0.3 ms and 0.5 ms of work per frame, worst 1.7 ms) |
| No console errors | The check fails on any. None in any run, the critics' included |
| Pure code, no assets, no engine | The only images in the repository are screenshots and stills. No audio files. `package.json` has no runtime dependencies; the three dev dependencies are Vite, its single-file plugin and Playwright for the checks |
| 320x180, crisp scaling | Whole-number scaling, nearest-neighbour |
| Controls and game feel | `tools/feel.mjs`: top speed in 6 frames, stop in 5, full jump 41 px, coyote time 6 frames, jump buffer 7 frames. The round-6 critic measured the last four itself and agrees. Squash and stretch, landing puffs, swinging tail and scarf are in the critics' film strips |
| One street, five houses, presents to carry and drop | The bot delivers all five through the player's input path, in order and out of order |
| About 2 minutes to play | `tools/pace.mjs`: a clean run reaches the end card in 0:59. A run paced like a first-time player reaches it in 1:29, and one sitting from the title to a settled end card is 1:38. See "What is not perfect" |
| Delivery moment, street warming up | Critics: door, light, windows, waving family and hearts verified at every house. `tools/warmth.mjs`: sky and snow warm in even steps with each house |
| The payoff | Tree lights tier by tier on the beat, strings follow, fireworks, fox sits and wags, end card with the count. The fox sits 4.6 s after the last drop and the star lights 10.0 s after it. All three last critics called it the best frame in the game |
| Atmosphere, title screen | Verified by the critics against the reference stills in every round |
| House rules | The check presses the real `H` key and counts the UI pixels that go and come back; plays to the ending twice to show the GitHub line appears once, after the ending, never in play; and loads the page with a fake `Wavedash` to show `init()` is called |

## Final checks

Run on the built `dist/index.html`, on the NVIDIA RTX 4060. The renderer is printed and
asserted on every run, and a software renderer fails the run.

- `node tools/check.mjs --built`: passed. Full playthrough, any-order run, restart, no frame
  with the fox under the ground or outside the street, no console errors.
- Frame rate: the numbers in the table above.
- Sound: the audio context runs; play peaks at 0.31 and the finale at 0.62, with no clipping.
- `node tools/pace.mjs --built`: passed (0:59 clean, 1:38 first-time sitting).
- `node tools/devscript.mjs`: passed both ways.

## What is not perfect

- **`npm` itself was never run.** This machine's standing rule is pnpm only. The `dev`
  script was run through pnpm and as its bare command with the same PATH npm would set up.
- **A first play is at the short end of "about 2 minutes".** The 1:38 comes from a bot with
  a fixed list of pauses, not from people. The last two critics each put a real first play
  at about 1:30 to 2:15. A second play takes one minute. The street was lengthened by half
  to get here; both critics advised that any further length should come from things to do,
  not more street.
- The stretches between houses are mostly running past scenery: four runs of 5 to 7 seconds
  with nothing asked of the player.
- The family's wave is readable at 4x and is only movement at phone size.
- Six benches, six sleds and four snowmen share one drawing each.
- Strings of lights cross the faces of the three big pines.
- A foreground bough can rest at top centre or behind the HUD.
- On the end card, the GitHub line sits within a pixel or two of the play-again line.
- A firework can open behind the HUD or over the moon.
- The fox passes in front of the snowmen on the hill crests.

## Notes for the repository

- Every commit is local, on `main`, with the existing git identity. There is no remote.
- `run-build.ps1` and `run.log` were already in the folder. They are listed in `.gitignore`
  and were not changed or committed.
- `refs/` holds the 22 reference stills. Only `refs/CREDITS.md` is tracked.
- `node tools/check.mjs` without `--round=N` writes its screenshots into `checks/round-0/`.
- No server, browser or background task was left running.
