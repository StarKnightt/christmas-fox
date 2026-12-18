---
name: cozy-pixel-platformer
description: How to build a small, polished pixel-art platformer entirely in code (canvas 2D, no image or audio files) and make it look and feel good. Palette, lighting, parallax, animation, game-feel numbers, the test loop, and the mistakes worth not repeating. Learned building Christmas Eve Delivery.
---

# Lessons from Christmas Eve Delivery

Written so it can be dropped in as a skill file for the next code-only pixel game. Everything
here was checked against a running build; the numbers are the ones in `src/`.

## 1. Set-up that made the rest easy

- **One low internal resolution, whole-number scale.** 320x180 canvas, CSS-scaled by an integer
  with `image-rendering: pixelated`. Camera, parallax offsets and sprite positions are rounded
  to whole pixels before drawing. Sub-pixel drawing is what makes pixel art shimmer.
- **Paint static art once, at load, into off-screen canvases.** A tiny software pixel buffer
  (`set`, `rect`, `line`, `disc`, dithered fills, auto-outline) is enough. A frame is then a few
  dozen `drawImage` calls: about 0.25 ms of CPU for update plus render, 0.45 ms in the finale.
- **Fixed timestep** (120 Hz) with an accumulator, rendering once per display frame. Physics
  behaves the same at 60, 144 or 240 Hz, and tests can step it deterministically.
- **A test API on `window`** from day one: `setManual`, `advance(frames, keys)`, `info()`. Every
  screenshot, film strip, feel measurement and bot playthrough in `tools/` hangs off it.
- **Single-file build**: Vite with `vite-plugin-singlefile` and `base: './'`. Output is one
  `index.html` (about 135 kB) that runs from any static host.

## 2. Palette

One palette file, every colour named, nothing picked ad hoc.

- **No pure black, no pure grey.** The darkest value is a deep indigo (`#251f4a`). Shadows on
  snow are blue-violet, never grey. Outlines are the same indigo, so the whole picture sits in
  one family.
- **Cool world, one warm accent.** Sky runs indigo `#2e2c6a` → violet `#6351a5` → rose
  `#cb88a5` → peach `#fcdaa6` at the horizon. Snow is a seven-step blue-white ramp
  (`#fbfdff` … `#555fa3`). The warm family is window gold only: `#fffbe0`, `#ffd96a`,
  `#ffb84a`, `#f58f3c`. Because warmth appears nowhere else, a lit window reads from across the
  screen.
- **The hero owns a colour nothing else uses.** Fox orange `#f38d3e` with a cream rim
  `#fff6e6` and a red scarf `#e3444c`. This rule was broken three times without my noticing:
  orange-red brick, red front doors, and orange curtains in the lit windows, all exactly
  where the fox stands to deliver. Brick is now a dusty rose that falls to plum, doors are
  teal, plum, sage and navy, curtains are rose. Check the hero against every surface it will
  stand in front of, zoomed in.
- **Ramps of 4 to 7 steps that shift hue as they darken** (wood goes tan → plum-brown, pine goes
  mint → deep teal). Straight darkening looks dead.
- **Distance is desaturation toward the sky colour**, not darkness: far mountains are pale
  lilac, the forest is a mid blue-violet, only the foreground silhouettes are dark.
- **Dither with an ordered 4x4 Bayer matrix** for sky bands, glows and haze. It reads as
  intentional pixel texture; random noise reads as dirt.
- **Keep the checker to a narrow band.** A ramp dithered over its whole height is a wide field
  of 1 px checkerboard, and scaled up four times it reads as a screen door. Sharpen the test
  so the mix only happens in the middle of the ramp and the rest is flat colour:
  `(v - 0.5) * 3.2 + 0.5 > bayer(x, y)`. Haze, lower snow, mist and light pools all use it.
- **Never scale a dithered sprite.** Nearest-neighbour scaling samples the Bayer pattern
  unevenly and leaves seams. Pre-draw the sprite at each size it is shown.

## 3. Depth

Six layers, each painted once and scrolled at its own factor:

| Layer | Scroll factor |
| --- | --- |
| Sky, moon, stars, clouds | 0 (clouds drift) |
| Mountains | 0.05 |
| Pine forest | 0.12 |
| Far village | 0.26 |
| Back row of trees | 0.55 |
| The street (play layer) | 1.0 |
| Foreground silhouettes | 1.55 |

Snow falls in three layers (behind the back trees, in front of the street, in front of
everything) with different sizes and speeds.

- **Foreground silhouettes sell the depth more than anything else**, but they must never cover
  the character. Keep them in the top and bottom bands of the screen, below the feet line and
  above the jump apex, and leave gaps at doors and pickups.
- **A foreground shape has to be darker than whatever is behind it.** Boughs painted in a
  mid-indigo vanished against the top of the sky until they were dropped to the ink colour and
  given a line of pale snow on top.
- **Root foreground shapes outside the frame.** The boughs took four tries. Thin lines read
  as scratches, then a solid mass with a straight cut at its thick end read as a dark box.
  What worked: a fan of fronds whose root is above the top edge, each one a feather of needles
  that swells and then tapers to a point, with lumps of snow on top. Nothing on screen may
  end in a straight edge that the frame did not make.
- **Know what the foreground slides over.** At 1.55 times camera speed a bough crosses the
  whole top of the screen, so it passed over the moon and behind the HUD. Keep it shallower
  than the things it must not cover (14 px here; the moon starts at 16).
- **Mountains need faces, not columns.** Shading each pixel column by its own slope made
  vertical ghost stripes. Deciding light or shade from the broad shape, and leaning the boundary
  with height, gives wedge-shaped ridges.

## 4. Light

- **Orange added to blue is white.** The first version drew every glow as an additive sprite.
  On a cool scene that only ever makes things paler: lamps came out as cold white blobs that
  tinted nothing, and lit walls got a flat wash. Real light multiplies what it lands on.
- **Re-light the painting.** Once the street is painted, read its pixels back and, wherever a
  light reaches, replace each pixel with a lit version of itself. With light strength `k`
  from 0 to 1 and `m = 1 + 0.2k`:

  | Channel | Lit value |
  | --- | --- |
  | red | `r * m + 30k` |
  | green | `g * m * (1 - 0.15k) + 16k` |
  | blue | `b * m * (1 - 0.46k) + 4k` |

  Blue drains out, red lifts, and the texture underneath survives. `k` is quantised to six
  steps through the Bayer matrix, so the falloff is stepped and dithered like the rest of the
  art (`src/light.js`).
- **One small overlay per light that switches on.** Lamps are baked into the street at half
  strength. Each house has an overlay (wall near its windows, a pool on the snow under them,
  the lantern), each door has a wedge of light across the step, each lamp has a "turned up"
  overlay, the big tree has one. They are faded in with `globalAlpha`. Cost at run time: a
  handful of `drawImage` calls.
- **Give light a shape.** A ball round the lamp glass that is weaker above the cap, an ellipse
  on the snow, a dithered cone under the lamp with snowflakes turning gold as they fall through
  it, a wedge from an open door. Shapes are what make it read as light and not as a decal.
- **Glow in the air is drawn normally, not added.** Halos are warm rings (gold, alpha falling
  in steps) drawn source-over, so they stay gold over blue. Additive blending is kept for the
  coloured bulbs and the star, where a white core is right.
- **Two light passes, hero drawn after both.**
  1. World art (with baked lamp light).
  2. *Street light*: house, door, lamp and tree overlays, then halos, cones and shafts.
  3. Lit window panes, families, open doors (drawn crisp, on top of their own halo).
  4. Props, tree, presents.
  5. *Festive light*: bulb halos, the star and its bloom.
  6. **The fox**, then front particles.

  With light drawn over the fox it turned into a pale smear at exactly the moment the player
  is looking at it: standing at a glowing door.
- **Whole-scene grade, and measure it.** A `warmth` value eases toward `delivered / 5`. It
  cross-fades the sky to a ramp shifted two steps warmer, multiplies the frame by pale peach
  (`#ffe9cc`, up to 85 %) and adds a little amber (`#ffa640`, up to 9 %). `tools/warmth.mjs`
  prints the average sky and snow colour at 0 to 5 deliveries. The first version moved the
  snow by 3 levels per house and nobody could see it; now the sky gains about 8 levels of
  brightness per house and the snow loses about 11 levels of blue cast.
- **Light things per delivery, not only at the end.** Each delivered house turns up the lamps
  near it and lights the bulbs on its eaves and wire in warm white. The finale then only has
  to give them colour.
- **No full-screen flash.** The star's moment is a big local bloom sprite at the star, alpha
  `(1 - u)² * 0.75` over 0.7 s. A flash over the whole frame just reads as the screen going
  white.

## 5. The character

- Under 20 pixels tall on a 180-pixel screen. Readability comes from: a one-pixel cream rim on
  the lit side, an outline in the palette's ink, a colour nothing else uses, and a silhouette
  with three clear masses (head, body, tail).
- **Frame-by-frame poses for the body, simulation for the soft parts.** Head, body and legs are
  authored per pose. Tail, scarf and the carried present are short chains on springs that follow
  the body, so they lag on a turn, lift on a fall and settle after a landing for free.
- Poses: idle (two-frame breath, random blink), six-frame run, jump
  (stretched), apex, fall (ears back), land (squashed), carry variants, drop (a hop and a toss),
  sit, happy sit with wag.
- **Squash and stretch is a scale on the sprite about the feet**, eased back to 1 with a spring:
  jump 0.78 x 1.26, land up to 1.3 x 0.7 scaled by fall speed, sit 1.2 x 0.82.
- **Check animation as a film strip**, not by watching it run. `tools/strip.mjs` lays 12 to 18
  consecutive frames side by side, zoomed. Pops and wrong frames are obvious in a strip and
  invisible at speed.

## 6. Game feel, in numbers

Units are internal pixels and seconds. The fox is about 12 px wide; a house is 80 to 110.

| Thing | Value |
| --- | --- |
| Top run speed | 96 px/s |
| Ground acceleration | 1050 px/s² (0 → top in 6 frames, 100 ms) |
| Ground friction | 1300 px/s² (stop in 5 frames, 83 ms, 3 px of slide) |
| Turn-around | 2000 px/s² (full reverse in 8 frames) |
| Air acceleration / drag | 820 / 420 px/s² |
| Jump velocity | 252 px/s |
| Gravity rising / falling | 760 / 1180 px/s² |
| Gravity when jump released early | 2100 px/s² |
| Apex hang | gravity x 0.55 while \|vy\| < 30 px/s |
| Terminal fall | 300 px/s |
| Full jump | 41 px high, 38 frames in the air, 61 px of travel at a run |
| Tap jump | 17 px high, 18 frames |
| Coyote time | 0.10 s (6 frames) |
| Jump buffer | 0.13 s (7 frames) |
| Camera follow | exponential, rate 7 /s; look-ahead 38 px, rate 2.2 /s (about 25 px on screen once the follow lag is taken off) |
| Screen shake | trauma model, offset = 2.2 px x trauma², decay 1.6 /s |

- **Lower gravity going up than coming down** plus a short hang at the top gives a jump that
  feels floaty at the apex and decisive on the way down.
- **Variable height by raising gravity on release**, not by zeroing velocity. It stays smooth.
- **Measure the feel.** `tools/feel.mjs` prints frames-to-top-speed, stop distance, jump heights,
  coyote and buffer windows from the running game. Numbers settle arguments that adjectives
  cannot.
- **Every action gets a sound and a small visual answer**: footstep puffs and prints, a puff and
  a squash on landing, a sparkle and chime on pickup, a thud and shake when a door opens.
  Shake only on impacts, and never above 2 px at this resolution.
- **No fail states in a cozy game.** Ground is a heightmap with no pits, platforms are one-way
  tops, nothing can trap the player. The level is always completable by construction, and the
  bot proves it every round.

### How long the level is

| Measure | Value |
| --- | --- |
| Street | 3822 px, about 12 screens, five houses 320 to 860 px apart |
| Bells | 21: 19 on the strings of lights between the first house and the last, 2 at the tips of pines |
| Clean run, start to end card | 59 s (41 s of play, then the finale) |
| Clean run that rings every bell | 76 s |
| First-time pace, no bells, start to end card | 89 s; the whole sitting 98 s |
| First-time pace, every bell, start to end card | 119 s; the whole sitting 128 s |

- **Size the level with a stopwatch, not by eye.** The first street was 2452 px. It felt
  full, and a clean run was over in 41 s: half the target. Nothing in a screenshot shows this.
- **Walking is cheap time and climbing is not.** At 96 px/s, 100 px of street is one second.
  An extra hop in a climb adds under a second. To add half a minute the street itself has to
  grow, so plan the length before dressing it.
- **Write the first-time pace down before measuring it.** `tools/pace.mjs` runs the level
  flat out and with fixed pauses (3 s reading the title, 2.5 s trying the controls,
  0.7 s looking at each climb, 0.3 s lining up each jump, one fall per climb, 3 s watching
  each delivery, 6 s on the end card). Fixing the pauses first stops them being tuned to
  flatter the result. It is a model: only people playing can say how long people take.
- **Set the pass window round the target, not round the result.** The first window was 90 to
  150 s, and a 98 s sitting passed a check that was meant to hold "about two minutes". It was
  redrawn as 120 s give or take 15, and the rule for the new content (the model rings every
  bell: stop under it, line up, jump) was written into the tool before the first timed run.
- **When a level is long enough to look at but short on the clock, add things to do, not
  ground.** Two reviews of the longer street said the same thing: no more street, more to do
  on it. Time in a platformer comes from distance, climbs, stops and misses. A hop taken at a
  run costs nothing, because the fox keeps its speed in the air. So a thing to do only adds
  time if it makes the player stop, aim or go out of the way.
- **Bells on the strings of lights** were the answer here. One hangs at the low point of each
  span of wire (two on a span of 150 px or more), 20 to 46 px above the snow: above the fox's
  head, inside a jump. Each costs under a second on a clean run and about a second and a half
  at a first-time pace; nineteen of them and two pine-top climbs add 30 s to a first play
  without a pixel of new street. They reuse what was already there (the wires, the jump, the
  bell sound) and they fix a second complaint at once: the pines that looked climbable and
  held nothing now hold a bell.
- **Place collectables by rule, then look.** The bell list is generated from the wires and
  filtered: reachable height, not over a present, a lamp head, a big pine or a roof the fox
  can stand on, at least 40 px apart, none before the first house or in the square. The rule
  keeps them right when the level changes; captures of every stretch catch what a rule cannot.
- **Optional things must cost nothing to ignore and say so.** Unrung bells are pale pewter and
  quiet, rung ones gold. The count appears for three seconds after a ring and then leaves.
  The end card mentions bells only if one was rung.
- **Lengthen by inserting stretches, not by rescaling.** Cut the street at a few x positions
  and move everything beyond each cut by a fixed amount, with a script that rewrites the
  level data, the hand-typed positions in the game code and the bot's route in one pass.
  Then fill the gaps with the props already drawn. Keep a pole every 250 px or the strings
  of lights break.

## 7. Sound without files

- Master → compressor → destination. Music and effects on their own buses, both with a send to
  a convolver whose impulse is generated noise with a decaying low-pass.
- Voices are a few sine partials with exponential envelopes: a music box (1, 3.01, 5.4), a bell
  (1, 2, 2.76, 5.4), a soft pad (triangle plus detuned saw through a low-pass), filtered noise
  for sleigh bells, footsteps and wind.
- **The song clock is advanced by the game clock**, scheduling notes a little ahead on the
  audio clock. That is what lets visuals land on the beat: the finale asks the sequencer for
  the next bar line and lights one tier of the tree per beat.
- **Arrangement as progress.** Six levels over a pad and a music-box melody; each delivery adds
  one thing (bass, a plucked arpeggio, sleigh bells, the melody doubled an octave up, then bells
  and a brighter pad for the finale) and opens the low-pass. The player hears the street warm up.
- **Meter it in the test.** An analyser on the final mix lets the check assert the game is
  neither silent nor clipping. Peaks measured 0.6 to 0.85 in the loudest part of the finale.

## 8. The payoff

The ending is sequenced, not just triggered.

1. Last door: the usual delivery, then a hold of 1.4 s.
2. The fox trots itself to the square at 1.25 times its run speed and sits; the music drops
   to almost nothing. The camera stays on the fox the whole way.
3. The sequencer is asked for the first beat after the fox's expected arrival, and the tree
   lights one tier per beat from there, bottom to top, each with a bell a step higher, a
   small shake and a burst of sparkles.
4. A run of sparks climbs to the star; the star lights on beat 7 with the song's first full
   chord, a bloom and the biggest shake in the game.
5. A wave of light travels out along every string of bulbs on the street, at 430 px/s, and
   presents pop up under the tree one by one.
6. Rockets climb and open on every beat and every off-beat, so two to four are in the air at
   once, each a ring of sparks with tails and a coloured flash; the snow glints gold; the fox
   wags.
7. The end card rises after twelve more beats (three bars, 7.5 s).

- Silence before the moment, then one new thing per beat. Each step is small; the order is
  what makes it land.
- **Time the gap between the player's last input and the payoff.** The first version took
  14.6 s from the last drop to the star, with 3.8 s of a sitting fox and nothing else. Now it
  is 9.4 to 9.8 s and something moves the whole time. The check prints this number.
- **Fill the whole frame at the climax.** A lit tree on the right with an empty left half
  looked unfinished. Garlands to the poles, a snowman, a lamp, presents and fireworks placed
  on the empty side fixed it.

## 9. The loop that found the problems

- **A bot plays the whole game every round** through the same input path as a player, with
  assertions on every simulated frame (position finite, never under the ground, never outside
  the level). It also plays the deliveries out of order and restarts from the end card.
- **Screenshots at fixed moments**, taken deterministically, so rounds can be compared.
- **A separate critic that cannot edit code** compares those frames with reference stills from
  shipped games and plays the level. Being unable to fix things keeps it honest about listing
  them.
- **Zoom in.** Most real defects (washed-out fox, a wrong sprite row, scratchy foreground) were
  only visible in an 8x crop, never in the full frame.
- **Assert the GPU in headless runs** and print the renderer string. A software rasteriser
  keeps working, just slower and slightly different, and nobody notices.
- **"It is in the code" is not "it is on the screen".** The footprints existed from the first
  build and failed the brief anyway, because nobody could see them at normal scale. For every
  line of the brief, find it in a screenshot at 1x, not in the source.
- **Measure what the brief measures.** "About two minutes", "60 fps" and "runs from the dev
  script" were each first reported from something nearby: a guess at the length, the cost of
  a frame, a server started another way. Each turned out to need its own tool, and one of the
  three claims was false.
- **Run the literal command.** The brief says `npm run dev`. The project uses pnpm, so the
  check ran `pnpm run dev` and the bare `vite` command and called it the same thing. It
  very nearly is, and "very nearly" is not what the line says. The check now runs the named
  command too, with npm's update notice switched off, and fails if the project folder's
  listing changed (npm must not leave a lock file behind).
- **Turn every written rule into an assertion.** The check presses the real H key and counts
  the HUD pixels that change, loads the page with a fake host SDK and checks it was called,
  and plays to the ending twice to prove the one-time prompt shows once.

## 10. Mistakes made here, so they need not be made again

| Mistake | What fixed it |
| --- | --- |
| Additive glows drawn over the hero washed it out at lit doors | Two glow passes, hero drawn after both |
| Mountains shaded per column looked like striped towers | Shade from the broad shape, lean the light/shade boundary |
| Finale glow summed to white and erased the tree | Lower alphas where lights cluster; lit sprite carries the brightness |
| Star flash filled the screen with near-white | No full-screen flash; a local bloom at the star with a squared falloff |
| Foreground boughs drawn as thin lines read as scratches on the lens | Solid masses in the darkest ink with a scalloped fringe and snow on top |
| Rocket tails made of plus-shaped sparkles drew ladders in the sky | Single fading pixels |
| A blinking prompt dipped to 44 % alpha and was unreadable half the time | Pulse between 84 % and 100 % |
| Hint text sat on top of foreground grass | Give UI text its own dark plate |
| A scripted screenshot overshot its mark | Closed-loop steps (`to:x`, `wait:<condition>`) instead of timed key holds |
| Fast-forwarded tests queued a whole song of audio at once | Do not start audio while stepping manually |
| The last present dropped at the first house meant a 30-second walk to the tree | Iris out and in when the last door is far from the square |
| Orange glow added over blue snow came out white | Re-light the painting (multiply, drain blue); draw halos source-over |
| Brick, red doors and orange curtains were the fox's own colour | Cool the walls, no red doors, rose curtains |
| The fox stood on the door slit, then in front of the waving family | Hop aside on the toss, always away from the family's window |
| 14.6 s of nothing between the last door and the star | Shorter hold, faster trot, first tier timed to the fox's arrival |
| The drop key did nothing when there was nothing to drop | Head shake, a "no" sound and a hint bubble: every input gets an answer |
| The street's warm-up was real but too small to see | Measure average sky and snow colour per delivery and make each step count |
| The film-strip tool skipped some script steps and filmed the wrong moment | One shared script runner for every tool |
| The street ran on for 330 px past the last thing worth seeing | End the level at a visible stop (a fence under pines) just past the set-piece |
| Fireworks made of scattered sparkles read as glitter | An even ring of sparks with tails, a bright heart, a coloured flash, several at once |
| Footprints were in the code and invisible on screen (2x1 px, the colour of every other shadow) | 3x2 dimples a row below the crest, dark upper wall, white lip, one every 7 px |
| Snow on every pine was one stripe down the lit edge of each tier | Lumps with gaps of green, along both upper edges |
| "Play again" went to the title and needed a second press | Start the new run directly |
| A screenshot taken mid-fade made finished text look faint | Take fixed-moment shots after the transition has settled |
| Foreground boughs ended in a straight vertical cut and read as a clipped box | Root them above the frame; tapered fronds; shallower than the moon |
| Wide dithered ramps read as a screen door at 4x | Flat colour with a narrow dithered edge |
| The level was built by eye and "about two minutes" was never timed. A clean run took 41 s and a first-time-paced run 71 s | Time the level with a bot early: a clean run, and a run with a written-down first-time pace. Then size the street to the target |
| "Runs at 60 fps" was reported from frame cost, and the reading of 200 fps was put down to an uncapped browser. The screen was a 200 Hz one | Ask the page what rate it is being drawn at, print it, count frames later than 16.7 ms, and run a second pass on a 60 Hz frame clock |
| The brief says "runs from npm run dev" and the check started Vite through its API, so the script itself was never run | Start the package script as a child process, open the address it prints, play a second, and stop the whole process tree on every way out |
| A measuring tool held a typed-in x. After the street grew, that x was a hillside, and the tool reported a coyote window of 13 frames for a game tuned to 6 | Tools read their spots from the level data and fail loudly if the fox is not standing where they think |
| A sled with a flat base was set down on a slope: one end sunk, the other in the air | Flat-based props go on a crest or on level ground. List the props whose ground varies more than a pixel across the base |
| A string of lights was tied to the middle of a birdhouse and crossed its face | Tie strings to a post or an edge, never across the thing people look at |
| At a door, the door's own "bring a present" bubble and the fox's "nothing to drop" bubble drew on top of each other | One bubble at a time: hide the standing hint while the reaction shows |
| Fireworks of single-pixel sparks were lost against the bright warm sky of the finale | The big ones are two rings of sparks drawn as 3 px crosses for the first half of their life, round a bright heart |
| Fixes made after the last review were reported as part of a reviewed build | A change made after a review has not been reviewed. Run another round, or say so |
| "About two minutes" was held to a 90 to 150 s window, and a 98 s sitting passed | Draw the window round the target (120 s give or take 15) before measuring |
| The answer to a short level was more street, twice, when what the walks lacked was something to do | Add an optional thing that makes the player stop and jump (bells on the wires), placed by rule along the stretches with nothing in them |
| `npm run dev` was "checked" with pnpm and with the bare command | Run the command the brief names, as well |
| A prop drawn round its centre had its platform written from its left edge, so the fox stood 14 px beside the roof. The bot knew the numbers and never noticed | Check every platform against its art in a capture; a player who has to look finds what a bot cannot |
| The moon halo was drawn in fixed colours and went darker than the warmed sky | Pick halo colours lighter than the sky they sit on, per sky |
| The star bloom was one dithered sprite scaled up over time and showed a seam | Seven pre-drawn sizes |
| A wall lantern sat right where the fox stands to deliver and warmed the wall to fox orange | Put lanterns on the other side of the door |
| The hero stood small in a corner of the title with a tree tip behind its head | Start it inside the first lamp's pool of light |
