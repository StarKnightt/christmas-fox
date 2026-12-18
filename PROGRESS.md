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
