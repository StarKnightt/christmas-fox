# Christmas Eve Delivery — goal

Build a tiny, cozy, polished pixel-art platformer that runs in the browser: you are a little fox in a red scarf delivering presents along one snowy village street on Christmas Eve, at dusk.

This is one level done beautifully, not a big game. Think a short, perfect Mario-style level with the warmth of a Christmas card.

End state (the goal is met only when ALL are true):
- Runs from `npm run dev` and builds to a single static `index.html` (Vite) that works on GitHub Pages. 60 fps, no console errors.
- Pure code: no image files, no sprite sheets, no downloaded art, no game engine, no libraries for rendering. Every pixel is drawn by code on a canvas at a low internal resolution (around 320x180) scaled up crisp with nearest-neighbour. All sound and music synthesized with the Web Audio API, no audio files.
- The fox moves left/right with A/D or arrows and jumps with Space/W/Up, with good game feel: acceleration, coyote time, jump buffering, a little squash and stretch, snow puffs on landing, tail and scarf that swing.
- One street, five houses, about 2 minutes to play. Snowdrifts, fences, rooftops and chimneys to hop across, a sled or two, a few presents to collect (the fox carries the current present on its back). Drop a present at each door with E or Down.
- Each delivery: the door opens a crack, warm light spills out, the windows glow, a little family silhouette waves, a soft chime. The street gets warmer and brighter with every house.
- The payoff: after the fifth house, the big tree in the village square lights up from bottom to top on the beat of the music, then every string of lights along the street follows, fireworks of sparkles in the sky, snow glitters, the fox sits and its tail wags. Short end card: "Merry Christmas" and the presents count. This moment must be the most beautiful thing in the game.
- Atmosphere: dusk sky with a soft gradient of pixel colours and a few stars, slow falling snow in 2-3 parallax layers, distant mountains and pine forest, smoke from chimneys, footprints in the snow behind the fox.
- A title screen with the game name drawn in pixel lettering over the street, "press space to start".
- Cute and readable on a phone screen recording: the fox reads clearly at all times, nothing muddy, no dark or murky frames.

Method:
1. Download 15-25 reference stills of the best cozy pixel-art games (winter/snow scenes, warm window light, cute animal characters) into `refs/` with a credits file. They are only for the critic, never used in the game.
2. After each major pass, take screenshots at fixed moments (title, start of street, mid-jump, a delivery, house 3, the final tree moment, end card) into `checks/round-N/`.
3. Critic: a separate sub-agent compares each screenshot side by side with the reference stills and lists what looks cheap, muddy, generic or un-cozy as MAJOR or minor. It also plays the level and reports anything that feels bad to control. It never edits code.
4. Fix every MAJOR, then repeat. Stop when the critic finds 0 MAJOR issues or after 6 rounds, whichever comes first.
5. Write README.md (how to play, how it was made, credits for refs), PROMPT.md (this goal, verbatim), and LESSONS.md: what made the pixel art look good, palette, lighting tricks, game-feel numbers, mistakes fixed, written so it can later become a reusable skill file for 2D pixel builds.
6. Save 6 clean full-size stills with no UI into `media/stills/` (title, street at dusk, a delivery glow, rooftop jump, the tree lighting up, end card).
7. Commit with the repo's local git config. Do not push. Do not render any video.

Write progress to PROGRESS.md after each round so the work can resume if the PC shuts down. Write DONE.md as the very last step.

## Taste bar (most important, above everything else)
Prasen's words: the most important things are taste, polish, feel and animation. This must feel like a small game made by a great indie studio, never like a tech demo. Treat these as End state items too:
- Animation: the fox has real frame-by-frame animation (idle with breathing and blinking, run cycle, jump up, fall, land squash, carry, drop present, sit and wag at the end). Every character and object moves with ease-in/ease-out, anticipation and follow-through. Nothing pops or snaps.
- Polish: hand-tuned palette (no pure black, no random colours), soft pixel light glows around windows and lamps, subtle screen shake and particles on impacts, smooth camera with a little look-ahead, transitions between title, play and ending.
- Feel: controls must feel tight and joyful within the first 5 seconds of play. Every action has a sound and a tiny visual reaction.
- Taste: one consistent cute, cozy art style everywhere. If anything looks cheap, generic or programmer-made, the critic marks it MAJOR.
- It must not break: no softlocks, no falling through the ground, no stuck states, the full level is always completable start to end. Test a full playthrough every round.
## Reference bar from a pixel game that went viral (added while building)
Study what makes the best viral pixel platformer look expensive, and match that level of craft in our own cozy, brighter, Christmas style:
- Depth: 4-6 layers. Dark foreground silhouettes (fence posts, branches, snow banks) passing in front of the camera, the play layer, then 2-3 background layers fading into soft haze. Strong parallax.
- Atmosphere: light shafts, soft fog in the distance, glowing light sources that tint everything near them, particles in the air (snow, embers from chimneys, sparkles).
- A restrained, cohesive palette per scene with one warm accent colour (window gold) against cool blues. Everything feels painted from one palette, never default colours.
- Rich small details everywhere: icicles, wreaths on doors, ropes of lights, lanterns, snow on every ledge, smoke, little animals (a bird on a roof, a cat in a window).
- A small character in a big, detailed world, but always readable thanks to a light rim around the fox.
- An area title card when the level starts (like a game name card) and a clean minimal HUD (presents delivered as tiny icons).
## House rules for every game page (Prasen's standing rules)
- Recording mode: pressing H hides every piece of UI (HUD, hints, prompts) so Prasen can record clean gameplay; press H again to bring it back.
- A one-time, small, tasteful "star it on GitHub" prompt (link to github.com/StarKnightt/christmas-fox), shown once after the ending, never during play, remembered in localStorage (wrapped in try/catch).
- Wavedash-ready: call window.Wavedash.init() if window.Wavedash exists, so the same build can be published on Wavedash later.
- Bright and clean: never dark or murky, the first frame of the title screen must already look beautiful.
- 60 fps on an RTX 4060 at 1080p.
- Commits use the existing git config only (never set user.name/user.email, never --author). Never push, never create a GitHub repo.