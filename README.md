# Christmas Eve Delivery

A tiny, cozy pixel-art platformer. A little fox in a red scarf delivers five presents along one
snowy village street at dusk. Every delivery lights a house, and when the last one is done the
big tree in the square lights up.

![The tree lighting up](media/stills/5-the-tree-lighting-up.png)

A first play takes about two minutes; a clean run takes one. Every pixel is drawn by code on a
canvas and every sound is synthesised in the browser: there are no image files, no audio files,
no game engine and no rendering library in it.

## Play

| Key | What it does |
| --- | --- |
| `A` `D` or arrow keys | run |
| `Space`, `W` or up arrow | jump (hold for a higher jump) |
| `E` or down arrow | leave the present at a door |
| `H` | recording mode: hides the HUD, hints and prompts |
| `M` | mute |

Find a present, carry it on your back to any door that is still dark, and drop it there. One
present at a time. Some presents sit up in a pine, on a birdhouse past the stall roof, on a
chimney and on a well, so there is a little climbing. There are no enemies, no timer and no
way to lose.

There are twenty-one small bells: nineteen hang from the strings of lights along the way and
one sits at the tip of each of two tall pines. Jump up under a bell to ring it: it turns gold
and stays gold, and bells rung one after another climb a scale. They are optional. The end card
says how many you rang.

## Run it

```
pnpm install
pnpm dev        # or: npm run dev
```

Then open the address it prints. To make the release build:

```
pnpm build      # writes one self-contained file: dist/index.html
```

`dist/index.html` has everything inlined and uses relative paths, so it works as a static page
anywhere, GitHub Pages included. If a `window.Wavedash` SDK is present on the page the game calls
`Wavedash.init()` at startup; otherwise that line does nothing.

## How it was made

The game renders at 320x180 and is scaled up by whole numbers with nearest-neighbour, so pixels
stay square and sharp.

- **Art is painted by code, once, at load.** `src/pix.js` is a small software pixel buffer with
  rectangles, lines, discs, ordered dithering and automatic outlines. `src/art.js` uses it to
  paint the five houses, every prop and the big tree; `src/bg.js` paints the sky and the parallax
  layers. The results are kept as off-screen canvases, so a frame is mostly a handful of image
  copies.
- **The fox** (`src/fox.js`) is drawn frame by frame from hand-authored head and body sprites and
  posed legs: idle with breathing and blinking, a six-frame run, jump, apex, fall, landing squash,
  carrying, dropping a present, sitting and wagging. Its tail, scarf and the present on its back
  follow on small springs, and a light rim around the sprite keeps it readable on any background.
- **Six depth layers**: sky with moon, stars and clouds; mountains; pine forest; a far village
  whose windows light up as you deliver; a back row of trees; the street; and dark foreground
  silhouettes that slide past the camera. Three layers of snow fall between them.
- **Light** is baked into the painting. Where a lamp, a lit window or an open door reaches the
  street, each pixel is re-lit (blue drained, red lifted) with a stepped, dithered falloff, so
  lamps throw gold pools on the snow and tint what stands near them. Each house's light is its
  own small overlay that fades in on delivery. The whole frame also leans warmer with each one.
- **Sound** (`src/audio.js`) is all Web Audio: a music-box tune in G major at 96 bpm that gains a
  layer with every house, plus soft effects for every action. The song clock is driven by the
  game clock, which is how the tree can light up tier by tier exactly on the beat.
- **Feel**: acceleration and friction instead of on/off movement, a variable-height jump with a
  little hang at the top, coyote time, jump buffering, squash and stretch, snow puffs, footprints
  and a camera that looks ahead. The numbers are in `LESSONS.md`.

It was built in rounds. After each pass a bot played the whole level and screenshots were taken
at fixed moments (`checks/round-N/`). A separate critic then compared those frames side by side
with reference stills from well-loved pixel-art games, drove the game itself to judge the
controls, and listed what was wrong. Everything it marked as major was fixed before the next
round. There were six rounds, the most the brief allows. The critic found five major problems
in the first, one in the second, one in the third and none in the fourth. After that the
street was made half as long again, because a timed run showed the game was only half the
length the brief asks for. A fifth round reviewed the longer street and a sixth reviewed the
fixes to what the fifth found; neither found anything major. The reports are kept next to the
screenshots (`checks/round-N/critic.md`).

The bells were added after the sixth round, so no critic has seen them. Both of the last two
reports said the same thing about the longer street: it did not need to be any longer, it needed
more to do on the walks between the houses. The bells are that. They were checked the same way
as everything else except for the critic: by the bot, by the timed runs and by looking at
captures (`checks/round-after-6/`). `PROGRESS.md` is the log of those rounds, `LESSONS.md` is what
was learned, and `PROMPT.md` is the brief the whole thing was built from.

### Checking it

```
node tools/check.mjs --round=x  # bot plays the whole game, measures frame time, listens for sound;
                                # screenshots go to checks/round-x/ (without --round: checks/round-0/)
node tools/check.mjs --built    # the same against the built dist/index.html
node tools/check.mjs --stills   # writes the six clean 1920x1080 stills in media/stills/
node tools/pace.mjs             # times four whole runs: clean, clean with every bell, and a
                                # first-time pace with every bell and with none
node tools/devscript.mjs        # runs "npm run dev", "pnpm run dev" and bare "vite" in turn and
                                # checks the game comes up from each
node tools/feel.mjs             # prints the measured handling numbers
node tools/warmth.mjs           # prints how much warmer the frame gets with each delivery
```

The check fails if the bot cannot deliver all five presents and reach the end card, if the fox
ever ends up under the ground or outside the street, if anything is logged to the console as an
error, if the game is silent or clipping, if the frame rate drops below 60 (measured at
1920x1080 at the screen's own rate, and again on a 60 Hz frame clock), if a bell rings without
a jump, hangs out of reach or counts twice, if `H` does not hide and restore the HUD, or if
the "star it on GitHub" line shows during play or more than once.

Timed on the game's own clock: a clean run that never stops reaches the end card 59 s after
pressing start, or 1:16 if it also rings every bell. At a first-time pace (reading the title,
trying the controls, looking at each climb, one fall per climb, watching each delivery) a whole
sitting, from the title screen to a settled end card, is 1:38 if every bell is walked past and
2:08 if every bell is rung. Those two are a model's figures, not a person's; a real first play
should land between them.

## Stills

| | |
| --- | --- |
| ![Title](media/stills/1-title.png) | ![Street at dusk](media/stills/2-street-at-dusk.png) |
| ![A delivery](media/stills/3-a-delivery-glow.png) | ![Rooftop jump](media/stills/4-rooftop-jump.png) |
| ![The tree lighting up](media/stills/5-the-tree-lighting-up.png) | ![End card](media/stills/6-end-card.png) |

## Credits

Design, code, art and sound: made for this project, all of it generated by the code in `src/`.

The look was held up against screenshots of these games, which were used as study references
only. Nothing from them is in the game or in this repository; the reference images are not
committed. Full list with sources in [`refs/CREDITS.md`](refs/CREDITS.md).

| Game | Developer |
| --- | --- |
| Celeste | Maddy Makes Games, Extremely OK Games |
| FOX n FORESTS | Bonus Level Entertainment |
| INMOST | Hidden Layer Games |
| Kingdom: New Lands | Noio |
| Kingdom Two Crowns | Fury Studios, Coatsink |
| Kitsune Tails | Kitsune Games |
| Owlboy | D-Pad Studio |
| Potion Permit | MassHive Media |
| Rain World | Videocult |
| REPLACED | Sad Cat Studios |
| A Space for the Unbound | Mojiken |
| Sea of Stars | Sabotage Studio |
| Shovel Knight: Treasure Trove | Yacht Club Games |
| Stardew Valley | ConcernedApe |
| Tails Noir | Eggnut |
