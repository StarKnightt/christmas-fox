# Progress log

One entry per round. Each round: build or fix, run `node tools/check.mjs` (a bot plays the
whole level and the frame rate is measured), take the fixed-moment screenshots into
`checks/round-N/`, then a separate critic compares them with the reference stills in `refs/`,
drives the game itself and lists issues as MAJOR or minor. The critic never edits code.

## Round 0: first full build (no critic yet)

Built everything from nothing: palette, software pixel buffer, fonts, the fox (parts-based
frames plus spring-simulated tail, scarf and carried present), the level, five houses, props,
the big tree, six parallax layers, particles, three snow layers, light sprites, the whole
soundtrack and sound effects, and the game loop with title, play, finale and end card.

Checks run:

- `node tools/check.mjs --round=0`: PASS. The bot picked up and delivered all five presents,
  reached the end card and restarted to a clean title. No console errors.
- Frame cost measured in the running game: about 0.25 ms per frame during play and 0.4 ms
  during the finale (update plus draw), against a 16.6 ms budget at 60 fps.
- `pnpm build`: one `dist/index.html`, 122 kB, no other files.

Problems I found myself by looking at the frames, and fixed before the first critic round:

- Additive glows were drawn over the fox, so it washed out to a yellow blob in front of a lit
  door. Light is now laid down in two passes and the fox is drawn after both.
- Mountains were shaded per column, which read as vertical stripes. Ridges now lean as they
  descend, so faces are wedges.
- The star glow hid the star and the tree top. Glows turned down, rays lengthened.
- The finale was thin: added garlands from the tree top to the poles on both sides, rockets
  that climb and open on the beat, and a softer flash.
- Foreground pine boughs read as scratches; redrawn as solid snow-laden masses.
- The controls hint had no backing and tangled with foreground grass; it now sits on a plate.

## Round 1: first critic round, 5 MAJOR

Critic report: `checks/round-1/critic.md`. It found five MAJOR issues. All five are fixed.

1. **The fox did not read at the delivery moment** (orange fox on orange-red brick, under a
   flat warm wash, with the door slit behind its head).
   - Brick is now a dusty rose that falls to plum, house 1 has blue planks, and no door is red.
   - Window curtains were fox orange. They are rose now.
   - On a drop the fox hops 14 px to the side of the door, always the side away from the
     window the family waves from, so it never covers the door slit or the family.
   - The fox's rim turns pale gold while it stands in lamp or window light.
2. **Lighting below the reference bar** (cold white blobs that tinted nothing).
   - New `src/light.js`: the finished street painting is re-lit per pixel where light reaches
     it (multiply, drain blue, add a little amber), with a stepped, dithered falloff. Lamps
     throw a gold pool on the snow and tint nearby trunks. Each house has its own overlay for
     window light on the wall and snow, and another for the wedge of door light.
   - Glows in the air are warm rings drawn normally, not added, so they stay gold on blue.
   - A dithered cone hangs under every lamp and snowflakes turn gold inside it.
3. **The street did not get warmer with each house.**
   - Each delivery turns up the lamps near that house and lights the bulbs on its eaves and
     on the wire beside it in warm white. They take their colours in the finale.
   - The sky ramp shifts two steps and a grade takes blue out of the snow. Measured with the
     new `node tools/warmth.mjs`: sky brightness 72, 80, 89, 98, 106, 115 for 0 to 5 houses,
     and the snow's blue cast (red minus blue) goes -66, -54, -44, -33, -22, -11.
4. **Dead time before the payoff** (14.6 s from the last drop to the star).
   - The hold after the last delivery is 1.4 s, the fox trots to the tree at 1.25x speed, and
     the first tier is timed to its arrival. The star lights on beat 7.
   - Measured by the check: fox sits 4.4 to 4.7 s after the drop, star lit 9.4 to 9.8 s after.
5. **No reaction when the deliver key can do nothing.**
   - The fox shakes its head with its ears back, a two-note "no" plays, snow puffs, and a
     small bubble shows what to look for (a present or a door) with an arrow.

Minor points fixed in the same pass: outlined text for the title prompt, area card and end
card; the area card is 2.5 s; the hint bar fades after 7 s and sits on a solid plate; empty
HUD slots are solid boxes; the cloud no longer cuts the moon; the family's wave is bigger;
snow sits on the tops of the big tree's tiers; tree bulbs are 2x2; presents pop up under the
tree after the star; fireworks are rings of sparks with tails, two or three in the air, each
with a coloured flash; the "star it on GitHub" line is small text that appears later; the
street ends at a fence under two pines about 200 px past the tree (it ran on for 330 px of
nothing); the carried present bounces on take-off and landing; the fox's ears flick while idle.

Checks run after the fixes:

- `node tools/check.mjs --round=2` and `--built --round=2`: PASS both. All five delivered,
  end card, clean restart, no console errors. The any-order run passed too (a present
  accepted at a different house, an empty-pawed drop ignored, a far-away last delivery still
  ends at the tree).
- Sound: context running, play peak 0.31, finale peak 0.78, no clipping.
- Frame cost: 0.23 ms per frame in play, 0.44 ms in the finale with 135 particles.
- `pnpm build`: one `dist/index.html`, 132 kB.

## Round 2: second critic round, 1 MAJOR

Critic report: `checks/round-2/critic.md`. It confirmed all five round-1 MAJORs as fixed and
found one new one.

1. **Footprints could not be seen.** They were 2x1 px dashes on the crest of the snow in the
   same blue as the shadows under props.
   - A print is now a 3x2 dimple one row below the crest, dark on its upper wall, with a white
     lip under it. The fox leaves one every 7 px of snow it covers, left and right in turn,
     plus a pair where it lands. They fade over the last 5 of their 14 seconds.

Minor points fixed in the same pass:

- The lamp cone is wider and stronger, so it shows under every lamp.
- Snow on every conifer sits in lumps along both upper edges of each tier. It used to be one
  long stripe down the left side.
- House 3: the cat's window moved 9 px right so the fox no longer covers the cat, and lit
  brick takes less light, which keeps it away from fox orange.
- The family's waving hand is a pale 2x2 and swings through four positions.
- A bench fills the left of the tree frame.
- Fireworks: one on every beat and one on every off-beat, so two to four are in the air.
- "Press space to play again" starts a new run directly. It used to stop at the title first.
  The prompt moved to the bottom of the end card, clear of the strings of lights.
- The iris is dusk violet, not near-black.
- A present is picked up from up to 27 px above it, so a jump over one still takes it.
- The hint bubble shows the present it is pointing at, in its own colours.
- The title prompt is white and no longer dims below 80 %.

Left as they are, on purpose: the fox passes in front of the snowmen; a foreground post can
cover its feet for a moment; a bot's run is under a minute (a person exploring takes about two).

New in the check: it now asserts the house rules. H pressed on the real keyboard hides and
restores the HUD (376 pixels change each way), `Wavedash.init()` is called when the SDK is
present, and the star prompt shows after the first ending only, never in play or on a second
ending.

Checks run after the fixes:

- `node tools/check.mjs --round=3` and `--built --round=3`: PASS both, including the
  any-order run, the restart straight into a new run, and the house rules.
- Finale pacing: fox sits 4.7 s after the last drop, star lit 9.8 to 9.9 s after.
- Sound: play peak 0.30, finale peak 0.65, no clipping.
- Frame cost: 0.22 ms per frame in play, 0.46 ms in the finale with 171 particles.
- `pnpm build`: one `dist/index.html`, 132 kB.

## Round 3: third critic round, 1 MAJOR

Critic report: `checks/round-3/critic.md`. A fresh critic confirmed the footprints and all
five round-1 items as fixed, and found one new MAJOR.

1. **The foreground pine boughs read as a clipped dark box.** Each was a solid mass hanging
   from the top edge whose thick end stopped in a straight vertical cut, and it slid across
   the moon and behind the HUD.
   - Boughs are redrawn as fans of three fronds. Each frond is a feather of needles that
     swells a third of the way along and tapers to a point, leaning toward its tip, with lumps
     of snow on top. The root is above the frame, so the thick end is never on screen.
   - They hang no lower than 14 px, so they pass above the moon (its disc starts at 16 px).

Minor points fixed in the same pass:

- Wide 1 px checkerboard fields (haze, lower snow, mist, light pools) are now flat colour
  with a narrow dithered edge. A new `band()` helper in `src/pix.js` does it.
- The moon's halo is always lighter than the sky behind it. On the warm sky it used to show
  as a row of dark teeth under the moon.
- The star's bloom is pre-drawn at seven sizes. Scaling one dithered sprite left a seam for a
  frame or two.
- The fox starts inside the first lamp's pool of light (x=100, was 76), so it is the warm
  focus of the title, and no back pine sits behind its head.
- A fence closes the left end of the street.
- Wall lanterns on houses 3 and 4 moved to the other side of the door, so the wall behind
  the fox's hop spot stays cool.
- Paw prints fall in pairs with slightly uneven strides.
- The hint bubble points straight down when the door or present is right under the fox.
- Hearts have a pale edge. The end-card prompt is steady white and the GitHub line is dimmer.
- Camera look-ahead is 38 px (was 24).
- Every other firework is a big one, with a wide flash on the sky.
- The tree stands in a plain tub with a ribbon and a skirt of snow.
- Snow on the small pines is short dabs at the shoulders of each tier.
- The shed is 8 px closer to house 4, which widens the jump to the roof.
- Recording mode also hides the area card.

Left as they are, on purpose: the fox passes in front of the snowmen; platform edges give a
few pixels of grace past the art; a bot's run is under a minute.

Checks run after the fixes:

- `node tools/check.mjs --round=4` and `--built --round=4`: PASS both, including the
  any-order run, the restart and the house rules.
- Finale pacing: fox sits 4.7 s after the last drop, star lit 10.1 s after.
- Sound: play peak 0.35, finale peak 0.78, no clipping.
- Frame cost: 0.23 ms per frame in play, 0.45 ms in the finale with 159 particles.
- `node tools/feel.mjs`: unchanged (6 frames to top speed, 41 px full jump, 6 frames of
  coyote time, 7 of jump buffer).
- `pnpm build`: one `dist/index.html`, 133 kB.

## Round 4: fourth critic round, 0 MAJOR

Critic report: `checks/round-4/critic.md`. A fresh critic judged the build from scratch.

- The round-3 MAJOR (foreground boughs) is confirmed fixed.
- The six earlier MAJORs were re-checked with the critic's own captures and none has come back.
- No new MAJOR. The critic rounds stop here, as the brief says.

Two of its minor points were fixed afterwards, because they touch play:

- **The well roof's platform sat 14 px to the right of its art.** The well is drawn round its
  centre and the platform was written from its left edge. The well moved to sit under its
  platform, so collision, the present on top and the bot's route are unchanged.
- **The control hint could stay up over the first delivery.** It now also goes once the first
  present has been delivered.

The round-4 screenshots in `checks/round-4/` were retaken after these two fixes. Neither
changes any of the nine fixed moments.

Minor points left as they are: the family's wave is small; the fox passes in front of the
snowmen; a bough can rest at the top of the frame when the fox stops at house 3 or 4; snow on
the back pines still reads a little striped; chimneys smoke without embers; a first-time
player takes about 70 to 100 seconds, a little under the 2 minutes the brief aims for.

Final checks, on the RTX 4060 (renderer printed and asserted on every run):

- `node tools/check.mjs --round=4` and `--built --round=4`: PASS both. Full playthrough, the
  any-order run, a clean restart, the house rules, no console errors.
- Finale pacing: fox sits 4.7 s after the last drop, star lit 10.1 s after.
- Sound: play peak 0.34, finale peak 0.76, no clipping.
- Frame cost: 0.23 ms per frame in play, 0.41 ms in the finale with 161 particles. The 60 fps
  budget is 16.7 ms.
- `pnpm build`: one `dist/index.html`, 133 kB (49 kB gzipped).
- `node tools/check.mjs --stills`: the six clean 1920x1080 stills in `media/stills/` are from
  this final build.

## After round 4: three things the end state asks for that had not been shown

A review of the finished build against the end state found three claims that rested on
inference, and one of them was wrong.

**1. "About 2 minutes to play" was false.** `tools/pace.mjs` (new) times the level twice with
the bot: a clean run, and a run paced like a first-time player. The pacing is a written list
of pauses, fixed before the first measurement.

| | Before | After |
| --- | --- | --- |
| Street | 2452 px | 3822 px |
| Clean run, start to end card | 41 s | 59 s |
| First-time pace, start to end card | 71 s | 89 s |
| One sitting at that pace, title to a settled end card | 80 s | 98 s |

What changed:

- Four new stretches of street: between houses 1 and 2, 2 and 3, 3 and 4, and 4 and 5. They
  use the props already drawn (drifts, lamps, pines, benches, sleds, fences, snowmen, poles
  with strings of lights). One has a snowman on a hilltop, one a pine that can be climbed.
- Present 2 is now up in a big pine: the crates, then two boughs. It was one hop.
- Present 3 is now on a birdhouse one hop past the cocoa stall roof.
- The celebration runs twelve beats before the end card. It was eight.

The pace tool fails the run if a first-time sitting leaves the range 90 to 150 s. The model
is not a person: real first plays will vary on both sides of 98 s.

**2. "60 fps" had been reported from frame cost.** The check's reading of 200 fps was real
and vsync-locked: this machine's screen is 1920x1080 at 200 Hz. The check now prints the
screen's rate, counts frames later than a 60 Hz frame (0 of 300 in play, 0 of 300 in the
finale), and runs both moments again on a 60 Hz frame clock (60 fps in both, 0.3 and 0.5 ms
of work per frame, worst 1.7 ms against a 16.7 ms budget).

**3. The `dev` script itself had never been run.** The checks start Vite through its API.
`tools/devscript.mjs` (new) starts the package script as a child process, opens the address
it prints and plays the first second, then stops the process tree. It does this through
`pnpm run dev`, and as the bare `vite` command with `node_modules/.bin` on the PATH, which is
what `npm run dev` runs. npm itself is not called: this project uses pnpm only.

Also changed in this pass:

- The family waves with an arm raised over the head, drawn dark against the lit pane. The
  critic had twice called the old 2 px wave unreadable at phone size.
- The bot's "outside the street" check uses the level's own limits. It had a stale number.

Checks after these changes, on source and on the built file: `check.mjs` PASS (finale: fox
sits 4.6 s after the last drop, star lit 10.0 s after), `pace.mjs` PASS, `devscript.mjs`
PASS, build 135 kB. Round-5 screenshots are in `checks/round-5/`.

## Round 5

Screenshots: `checks/round-5/`. Critic report: `checks/round-5/critic.md`.

**Critic: 0 MAJOR.** It walked the whole longer street (23 frames, every 170 px), played it
with real inputs, and viewed 16 of the 22 reference stills. Its verdict on the lengthening:
the four new stretches are finished to the same standard as the rest, but they are mostly
running past scenery, and a first play is "about 2 minutes" only at the low end. Its own
estimate for a real first play is 1:30 to 2:10 to the end card. It advised against adding
more street: any further length should come from things to do.

All seven earlier MAJORs re-checked as FIXED on the new layout. The well roof now matches
where the fox stands. The family's wave is improved but only just readable at phone size.

Minor issues it found, and what was done:

| Issue | Done |
| --- | --- |
| A sled sat flat on a slope: one end sunk, one in the air | Moved onto the crest of the hill |
| A string of lights crossed the face of both birdhouses | Strings now tie on under the box, on the post |
| Two bubbles drew over each other at a door with empty paws | Only the fox's bubble shows while it is up |
| Two stretches had no lamp for 300 to 600 px | A lamp added in each, on a drift |
| Fireworks were small rings and confetti | Big ones are two rings of larger sparks; small ones have more sparks |
| The family's wave was a 1 to 2 px swing | The arm swings 2 px (child) or 3 px (adult) each way, kept inside the pane |
| The star line sat tight in the corner | Moved 4 px in |
| A big pine could be climbed and nothing was there | A robin waits at the top of each and flies off when the fox climbs up |
| `feel.mjs` reported 13 frames of coyote time and 4 of buffer | The tool was wrong, not the game: its typed-in x was a hillside after the street grew. It now reads its spots from the level and fails if the fox is not where it thinks. 6 frames and 7 frames, as tuned |

Not changed: six benches and six sleds share one drawing each; the new stretches ask nothing
of the player; foreground boughs can rest at top centre or behind the HUD; the area card,
the door bubble and the hint bar can all be on screen for a moment on a very fast start.

Checks after the fixes, on source and on the built file: `check.mjs` PASS (finale: fox sits
4.6 s after the last drop, star lit 10.0 s after; 200 fps at 1920x1080 on a 200 Hz screen
with 0 of 300 frames later than a 60 Hz frame; 60 fps on a 60 Hz frame clock with 0 frames
over budget), `pace.mjs` PASS (0:59 clean, 1:38 first-time sitting), `devscript.mjs` PASS,
build 135 kB.

## Round 6 (the last)

Screenshots: `checks/round-6/`. Critic report: `checks/round-6/critic.md`.

**Critic: 0 MAJOR.** It checked each of the nine changes made after round 5 with its own
captures and marked all nine RIGHT. It re-checked the seven earlier MAJORs: all FIXED. It
walked the street (20 frames), played from the title to the end card with real inputs, made
all four climbs first try, mashed keys through the finale, restarted from the end card and
delivered the houses out of order. Nothing broke and it found no softlock.

It checked `feel.mjs` against its own frame traces: full jump 41 px and 38 frames, coyote
time 6 frames, jump buffer 7 frames. All four agree.

Its judgment of the length is the same as round 5's: a real first play is about 1:30 to
2:15 to the end card, which meets "about 2 minutes" at the low end, and a second play is
one minute. The top thing it would improve is the running between houses (four runs of 5.4
to 6.7 s with nothing asked of the player).

The build the critic saw in this round is commit `a9f4be1`. Bells were added to the game
after it: see "After round 6" below. Its remaining minor points are listed in `DONE.md`.

The six stills in `media/stills/` were regenerated from this build and each one viewed.

Final checks on the built file: `check.mjs --built` PASS, `pace.mjs --built` PASS,
`devscript.mjs` PASS. Numbers are in `DONE.md`.

## After round 6 (no critic: the brief allows six rounds)

Two End state items were still not shown to be true, so two things were done after the last
review. No critic has seen either. They were checked by the tools and by looking at captures.

**1. `npm run dev` itself.** The brief names that command. Until now the dev script had been
started through pnpm and as the bare `vite` command, never through npm. `tools/devscript.mjs`
now runs `npm run dev`, `pnpm run dev` and bare `vite` in turn. For each it opens the address
the script prints in the GPU-asserted browser, checks the title screen is up, presses start,
runs the fox and fails on any console error. The npm pass also fails if the project folder's
listing changes. All three pass. (This is the one place npm is used. It installs nothing.)

**2. "About 2 minutes to play".** A first-time sitting measured 1:38, and both of the last two
critics put a real first play at 1:30 to 2:15 and said the same thing about the fix: no more
street, more to do on the walks. So the walks got something to do.

- **Bells.** 21 of them: 19 hang from the strings of lights between the first house and the
  last, and one sits at the tip of each of the two tall pines that hold no present. A bell is
  pale pewter until the fox jumps up under it. Then it rings, turns gold, swings and stays
  gold. Bells rung within three seconds of each other climb a scale (G A B D E G A B). A
  small count ("3/21") shows beside the present slots for three seconds after a ring and then
  goes. The end card adds "n OF 21 BELLS RUNG" under the presents line if any were rung.
- They are optional and change nothing else: no physics change, no new street, the title
  screen and the square are as the critic saw them (no bell before the first house or after
  the last).
- Placement is by rule (`src/bells.js`): the low point of each span of wire, two on a span
  of 150 px or more, lip 20 to 46 px above the snow, never over a present, a lamp head, a big
  pine or a roof the fox can stand on, at least 40 px apart.
- The pine-top bells answer round 5's note that a pine could be climbed and nothing was
  there.

**How the timing was done.** Before the first timed run with bells, two things were written
into `tools/pace.mjs`: the pass window was tightened from 90 to 150 s to 105 to 135 s (120 s
give or take 15), and the first-time model was given a rule for bells (ring every one: run
under it, line up for 0.3 s, jump; the two pine-top bells are climbs with a look and one fall,
like the present climbs). The pause lengths were not touched. The first run under that rule
gave the figures below; nothing was adjusted afterwards.

| Run | Last present | End card | Whole sitting |
| --- | --- | --- | --- |
| Clean, no stops (rings 2 bells in passing) | 0:41 | 0:59 | |
| Clean, every bell | 0:59 | 1:16 | |
| First-time pace, no bells | 1:12 | 1:29 | 1:38 |
| First-time pace, every bell | 1:42 | 1:59 | 2:08 |

A real first play should land between the last two rows, depending on how many bells the
player goes for. These are a model's times, not a person's.

Screenshots at the fixed moments: `checks/round-after-6/` (named so that it is not mistaken
for a seventh critic round). Captures looked at for the bells: eight stretches of the street
at 3x, the first bell before and after a ring, a ring in mid-jump with the count up, the
climb to a pine-top bell, and the end card with the bells line.

Checks on this build, on source and on the built file:

- `pnpm build`: one file, `dist/index.html`, 138 kB (50 kB gzipped).
- `check.mjs` PASS: all five delivered, end card reached, restart clean (bells reset), any
  order works. Finale: fox sits 4.6 s after the last drop, star lit 10.0 s after. 21 bells;
  walking under one does nothing, a jump rings it once, the count comes up and goes away.
  No console errors.
- Frame rate at 1920x1080 on the RTX 4060 (the screen is 200 Hz): 200 fps in play and in the
  finale, worst frame 5.1 ms, 0 of 300 frames later than a 60 Hz frame. On a 60 Hz frame
  clock: 60 fps, 0 of 300 frames over the 16.7 ms budget, at most 1.9 ms of work in a frame.
- Sound: peak 0.34 to 0.39 in play and 0.59 to 0.77 in the finale over three runs (the
  fireworks are random); nothing clips.
- `pace.mjs` PASS (table above), `feel.mjs` unchanged (jump 41 px, coyote 6 frames, buffer 7),
  `warmth.mjs` unchanged, `devscript.mjs` PASS three ways.
- The six stills were regenerated and each one viewed. Two of them now show bells on the wire.
