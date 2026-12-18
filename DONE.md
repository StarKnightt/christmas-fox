# Done

"Christmas Eve Delivery" is built to `PROMPT.md`. The critic ran six rounds, the most the
brief allows, and found nothing major in the last three. Everything is committed locally.
Nothing was pushed, no GitHub repository was created, and no video was rendered.

One thing to know first: bells were added to the game after the sixth critic round, so the
committed build is not exactly the build a critic last saw. See "After round 6".

## Where things are

| What | Where |
| --- | --- |
| The game | `src/` (plain JavaScript, one canvas, Web Audio; no assets) |
| Run it | `pnpm install`, then `pnpm dev` (or `npm run dev`) |
| Build it | `pnpm build` writes one file, `dist/index.html` (138 kB, 50 kB gzipped) |
| How to play, how it was made, credits | `README.md` |
| The brief, untouched | `PROMPT.md` |
| What was learned, written as a skill file | `LESSONS.md` |
| Log of every round | `PROGRESS.md` |
| Screenshots and critic reports per round | `checks/round-0` to `checks/round-6` |
| Screenshots of the build as committed (no critic) | `checks/round-after-6/` |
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
re-checked the earlier MAJORs with its own captures.

## After round 6

Two End state items were still not shown to be true after the last review, so two things
were done. The brief allows six rounds, so there was no seventh: **no critic has seen
either change.** They were checked by the tools and by looking at captures.

1. **`npm run dev` is now run as written.** `tools/devscript.mjs` runs `npm run dev`, then
   `pnpm run dev`, then bare `vite`. From each it opens the printed address, checks the
   title screen, presses start, runs the fox and fails on any console error. All three
   pass. This is the only place npm is used in the project; it installs nothing, and the
   check fails if npm leaves anything behind in the folder.
2. **Bells, so that a first play is about two minutes.** A first-time sitting had measured
   1:38. Critics 5 and 6 both said the street was long enough and the walks between houses
   needed something to do. There are now 21 bells: 19 hang from the strings of lights
   between the first house and the last, and one sits at the tip of each of the two tall
   pines that hold no present. Jump up under one and it rings, turns from pewter to gold and
   stays gold. Bells rung in a row climb a scale. A small count shows for three seconds
   after a ring. The end card adds a line with the number rung. They are optional. Nothing
   else changed: same physics, same street length, and the title screen and the square
   have no bells and look as the critic saw them.

## The end state, item by item

| The brief asks for | How it was shown |
| --- | --- |
| Runs from `npm run dev` | `tools/devscript.mjs` runs that exact command as a child process, opens the address it prints, sees the title screen, presses start and runs the fox, with no console errors. Also passes through `pnpm run dev` and as bare `vite` |
| Builds to one static `index.html` | `pnpm build` writes `dist/index.html`, 138 kB, everything inlined, relative paths. The full check passes against that file |
| 60 fps | Measured in real time at 1920x1080 on the RTX 4060. This screen refreshes at 200 Hz and the game held 200 fps in play and in the finale, worst frame 5.1 ms, with 0 of 300 frames later than a 60 Hz frame. On a 60 Hz frame clock it held 60 fps in both, with 0 of 300 frames over the 16.7 ms budget (0.3 ms and 0.5 ms of work per frame on average, worst 1.9 ms) |
| No console errors | The check fails on any. None in any run, the critics' included |
| Pure code, no assets, no engine | The only images in the repository are screenshots and stills. No audio files. `package.json` has no runtime dependencies; the three dev dependencies are Vite, its single-file plugin and Playwright for the checks |
| 320x180, crisp scaling | Whole-number scaling, nearest-neighbour |
| Controls and game feel | `tools/feel.mjs`: top speed in 6 frames, stop in 5, full jump 41 px, coyote time 6 frames, jump buffer 7 frames. The round-6 critic measured the last four itself and agrees. Squash and stretch, landing puffs, swinging tail and scarf are in the critics' film strips |
| One street, five houses, presents to carry and drop | The bot delivers all five through the player's input path, in order and out of order |
| About 2 minutes to play | `tools/pace.mjs`, on the game's own clock. A sitting at a first-time pace, title screen to a settled end card: 1:38 walking past every bell, 2:08 ringing every bell. A clean run with no stops reaches the end card 0:59 after pressing start. See the first point under "What is not perfect" |
| Delivery moment, street warming up | Critics: door, light, windows, waving family and hearts verified at every house. `tools/warmth.mjs`: sky and snow warm in even steps with each house |
| The payoff | Tree lights tier by tier on the beat, strings follow, fireworks, fox sits and wags, end card with the count. The fox sits 4.6 s after the last drop and the star lights 10.0 s after it. All three last critics called it the best frame in the game |
| Atmosphere, title screen | Verified by the critics against the reference stills in every round |
| House rules | The check presses the real `H` key and counts the UI pixels that go and come back; plays to the ending twice to show the GitHub line appears once, after the ending, never in play; and loads the page with a fake `Wavedash` to show `init()` is called |

## Final checks

Run on the committed source and on the built `dist/index.html`, on the NVIDIA RTX 4060. The
renderer is printed and asserted on every run, and a software renderer fails the run.

- `node tools/check.mjs --built`: passed. Full playthrough, any-order run, restart (bells
  reset), no frame with the fox under the ground or outside the street, no console errors.
  Bells: all 19 on the wires hang above the fox's head and inside a jump; walking under one
  does nothing; a jump rings it once; the count comes up and goes away.
- Frame rate: the numbers in the table above.
- Sound: the audio context runs. Over three runs, play peaked at 0.34 to 0.39 and the finale
  at 0.59 to 0.77 (the fireworks are random). Nothing clips.
- `node tools/pace.mjs --built`: passed. Four whole runs:

  | Run | Last present | End card | Whole sitting |
  | --- | --- | --- | --- |
  | Clean, no stops (rings 2 bells in passing) | 0:41 | 0:59 | |
  | Clean, every bell | 0:59 | 1:16 | |
  | First-time pace, no bells | 1:12 | 1:29 | 1:38 |
  | First-time pace, every bell | 1:42 | 1:59 | 2:08 |

- `node tools/devscript.mjs`: passed three ways.
- `node tools/feel.mjs` and `node tools/warmth.mjs`: same figures as round 6.
- The six stills were regenerated from this build and each one viewed.

## What is not perfect

- **The play length is a model's figure, and it depends on the bells.** The two first-time
  rows above come from a bot with a fixed list of pauses, not from people. The rule that the
  model rings every bell, and the pass window of 105 to 135 s, were written into the tool
  before the first timed run and not adjusted after it. A player who ignores every bell
  still gets the 1:38 sitting that was there before. A second play takes about a minute.
- **The bells have not been seen by a critic.** Nor has the npm check, though that changes
  nothing in the game.
- Nothing tells the player what a bell is for except the bell. A clean run rings two in
  passing, which brings the count up; that is the only teaching.
- An unrung bell is a pale pewter shape 7 px wide. It reads at 4x and is small on a phone.
- The walks between houses still have no hazard and nothing that must be done. The bells
  are something to do, not something asked.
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
- pnpm is the package manager. `npm run dev` is run once, inside `tools/devscript.mjs`, only
  because the brief names that command.
- No server, browser or background task was left running.
