# Critic report, round 1

Written by the separate critic sub-agent (it does not edit code). Saved as it was returned.
"R1" = the screenshots in this folder. "MINE" = captures the critic took itself while playing.

Overall: a strong round 1. Layering, palette, the fox's jump, turn and delivery animation, and
the string-light sweep are at or near the reference bar. The gaps are lighting, fox readability
at the delivery moment, the per-delivery warm-up, and finale pacing.

## 1. The nine screenshots

### 1-title.png — vs celeste-00, shovel-knight-treasure-trove-12, sea-of-stars-sunset-edition-12, kitsune-tails-03
Holds up: six readable depth layers, cohesive violet/pink palette, logo lettering at the level of the references.
- **MAJOR (lighting, counted once, see 2-start)**: the lamp at centre-left is the only light source and it is a cold white-lilac dither blob that tints nothing.
- minor: "PRESS SPACE TO START" is lavender on lavender mountains and will be faint at phone size. Use the cream fill and dark outline of the key-hint font.
- minor: the moon is cut by a cloud band into a squashed half-disc with a hard line, and reads as a glitch. Keep the disc and put a soft wisp in front.
- minor: the fox is about 26 px wide at far left under a huge logo, smaller than the signpost, lamp and pines. Put it on a mound in the lamp's light pool or have it trot in.
- minor: the bottom third is a flat dithered snow band with nothing in it. owlboy-08 sculpts snow with shadow shapes.

### 2-start-of-street.png — vs kingdom-new-lands-01, celeste-00, potion-permit-07, tails-noir-01
Holds up: house 1's detail (icicles, wreath, shutters, snow lip, mailbox, wire) matches a-space-for-the-unbound-10 for detail per house at this resolution.
- **MAJOR — lighting falls well short of the reference bar.** Lamps are near-white blobs with a lilac dither halo. The pines next to the lamp stay the same blue and the snow only gets a pale patch. In potion-permit-07 the lamp throws an amber pool that recolours cobbles and barrels. celeste-00 and tails-noir-01 use warm lamps against cool surroundings. There is no light cone or shaft anywhere in the game (inmost-09, replaced-05). Better: warm-gold lamp cores, a shaped pool on the snow, warm tint on nearby trunks, fence tops and the fox when it passes; a dithered cone under each lamp with snowflakes brightening inside it; a wedge of door light on the snow at deliveries.
- minor: the "SNOWY LANE" card stays about 4.5–5 s over live play. Cut it to about 2.5 s.
- minor: the key-hint bar stays until the first jump (still up at 40 s in a run that never jumped) and is in the official delivery shot. Fade it after about 6 s or after the first move and jump.
- minor: with HUD, area card, hint bar and E prompt, the first 5 seconds are the most cluttered footage in the game.
- minor: empty HUD slots are thin lavender outlines on purple, near invisible at phone size.

### 3-mid-jump.png — vs shovel-knight-treasure-trove-12, kitsune-tails-03, fox-n-forests-00
Holds up: the pose (tuck, trailing tail, present on back) and the cream rim keep the fox readable over the forest band.
- minor: while the hint bar fades, foreground grass tufts and a fence post show on and through it. Looks like a draw-order glitch.
- minor: the bough in the top-left corner: pale streaks that read as scratches in R1; in the current source it is dark but sits as a squarish navy patch right behind the first HUD icon. Keep boughs out of the HUD corner and give them a needle silhouette.
- minor: the present is glued to the back with no 1 px lag or bounce on take-off and landing.

### 4-a-delivery.png — vs celeste-00, fox-n-forests-08, potion-permit-07, stardew-valley-08
Holds up: the delivery choreography is studio-level: crouch, hop-toss, the present arcing to the step, landing squash, door crack, sparkles, hearts and chimney smoke.
- **MAJOR — the fox does not read at the delivery moment.** It is an orange fox on an orange-red brick wall under a uniform warm wash, with the yellow door slit directly behind its head. At 10x only the cream rim separates it and the tail melts into the bricks. At 1x (320x180) the fox could not be picked out of the house. Same while carrying a red present, and on the red doors of houses 2 and 4. fox-n-forests-08 keeps its fox on blue snow and grey stone. Better: keep walls cool and darker behind the fox line, with light only in windows, the door slit and a pool on the snow; or cool wall colours (the green house reads fine), no red doors, and a stronger rim when overlapping warm surfaces.
- **MAJOR (lighting, same item as 2-start)**: the lit wall is a flat orange tint over the whole facade, not light falling off from sources, and the door light does not spill as a wedge.
- minor: the "family" is a 12 px dark blob in the right window with a 2–3 px wave. It will not read on a phone. Use one clear figure with a raised arm moving 3–4 px, or a figure in the doorway.
- minor: the hint bar is in this hero shot.

### 5-house-3.png — vs a-space-for-the-unbound-06, kingdom-new-lands-01, stardew-valley-08
Holds up: good composition, with lamp left, house centre, birdhouse and big pine right.
- **MAJOR (readability, same item as 4)**: red brick again, with the fox's head over the door slit and porch lantern.
- **MAJOR — "the street gets warmer and brighter with every house" is not perceptible.** By eye, sky bands, snow and lamp colour look the same at 0, 3 and 5 deliveries. Only the delivered house and perhaps a few far windows change. (Judged by eye; verify by sampling sky and snow colour.) Better: each delivery should visibly light that stretch of bulbs on the wire, warm the nearest lamps, add far-village windows and step the grade up, with a short warm sweep so the viewer sees it happen.
- minor: the door speech-bubble icon is a generic present whose colours do not match the one carried.

### 6a-tree-lighting.png — vs kingdom-two-crowns-00, sea-of-stars-sunset-edition-12, stardew-valley-08
- **MAJOR — dead hold before the payoff.** The fox sits about 5.7 s after the last delivery and the first tier lights at about 9.5 s: about 3.8 s of a static frame. The star lights at about 14.6 s. During the walk the camera runs ahead and the fox is off-screen for about 2.7 s. Watched muted, the game looks stopped. Better: at most a 1–1.5 s beat, and fill it (ears perk, the fox looks up, bulbs tick or pre-glow). Aim for 8–9 s from the last delivery to the star.
- minor: the hero tree is drawn less convincingly than the background pines. Its snow is diagonal white stripes across the tiers, where the small green pine has snow sitting on the tier tops.
- minor: the left 40% of the frame is two bare poles and a lamp. None of the five houses is in view. Add a lit house edge or stall at left, presents under the tree, and more strings overhead.

### 6b-star-flash.png — vs replaced-05, inmost-09
- minor: the whole frame is bleached, the fox goes pale and nearly vanishes, and the HUD stays as a hard unbleached strip. Brief (on at 0.05 s, gone by 0.35 s). Make it a radial bloom from the star, capped near 60%, with the fox excluded.

### 6-final-tree-moment.png — vs stardew-valley-08, tails-noir-01, replaced-05
Holds up: the light wave running out along the strings is the best frame in the game and stands beside tails-noir-01's string lights.
- minor: the "fireworks" are single scatterings of plus-sparkles, one at a time about 0.8 s apart, with no rise, ring or sky tint. They read as glitter. Overlap 2–3, add a rising streak, and tint the sky for a few frames.
- minor: the tree bulbs are 1–2 px specks, so the lit tree reads as lighter green with confetti. Use 2x2 bulbs with a 1 px halo twinkling out of phase, and cast warm light on the snow and the fox.
- minor: the fox is small, three-quarters back view, and not tinted by the tree.

### 7-end-card.png — vs kitsune-tails-03, celeste-00
Holds up: the lettering matches the title and drops in letter by letter.
- minor: "PRESS SPACE TO PLAY AGAIN" crosses the lit string and mountain edge at low contrast.
- minor: four different left edges (MERRY, CHRISTMAS, icon row, prompt). Put them on one axis.
- minor: sparkle bursts draw over the lettering and pile up around the moon.
- minor: the "STAR IT ON GITHUB" slab is about 35% of frame width in heavy navy. Halve it and fade it in a second or two after the card.

## 2. Animation
At the level of the references, with nothing to fix: jump, apex, fall and land; the turn at full speed; pickup; the delivery toss.
- minor: idle is two frames plus a blink with tail sway; the legs are two dark posts, so the fox stands like a table. Add a weight shift or ear flick.
- minor: the run legs are thin and dark and vanish at phone size, so the body appears to glide. Lighten the paws or add small snow kicks.
- minor: the scarf end in the fall pose is a straight red line with a white outline and reads as a stick.
- minor: carrying uses the same run with the present rigidly attached.
- minor (trace only): the finale goes from run to sit with no state in between.

## 3. Control feel
Measured with `node tools/feel.mjs`: top speed 96 px/s; 0 → top in 6 frames (5.6 px); stop in 5 frames (3.2 px); full reverse 8 frames; tap jump 16.7 px / 18 frames; short hop 27.7 px / 24 frames; full jump 41 px / 38 frames, 60.8 px of travel; coyote 6 frames; buffer 7 frames. Gravity about 760 rising and 1180 falling: snappy, not floaty.

First five seconds: tight. Response is instant with no ice, the turn has a tail whip, the first present is 85 px away and hops onto the back in under 1.5 s, and the first door is about 2.6 s of running. The only thing in the way is the UI clutter. Nothing felt floaty, stiff, late or unfair.

- Walking the whole street on the ground with no jump: nothing blocks.
- Presents 2–5 all need jumps; the shed roof needs a near-full jump (5 px margin), which is fair.
- Jumping over a present while already carrying does not swap or drop.
- **MAJOR — no visual reaction when the deliver key can do nothing.** At a delivered door with no present, and while carrying away from a door, the fox stays in idle with no particle and no prompt. PROMPT: "Every action has a sound and a tiny visual reaction." Better: a 6–8 frame head shake or ear droop and a soft blip; when carrying, a brief arrow toward the nearest undelivered door.
- minor: past the tree there are about 330 px of empty street ending in an invisible wall. Stop the camera at the tree or put a snowbank there.
- minor: the fox is drawn in front of the snowman at x≈400 with the top hat showing above it.

## 4. Broken / softlocks / errors
- `check.mjs` passed: all five presents delivered, end card reached, clean restart, no console errors.
- No softlock, stuck state or fall-through found; no console error in any tool run.
- Tool fault: `tools/strip.mjs` did not handle `finale:1` or `wait:` in its lead-in (silently filmed the fox idling).
- Not tested: mid-air steering and reversal, head-bonk under platforms, the sit and tail-wag close up, long idle, the H key, whether the star prompt shows only once, and all audio (the critic cannot hear).

## MAJOR COUNT: 5
1. Fox unreadable at the delivery moment: orange fox on warm-washed red brick and red doors.
2. Lighting below the reference bar: cold white lamp blobs that tint nothing, a flat orange wash on lit walls, no light pools, cones or shafts.
3. The street does not visibly get warmer and brighter with each house.
4. Dead hold before the payoff: about 3.8 s static between the fox sitting and the first tier, about 14.6 s from last delivery to star, fox off-screen about 2.7 s of the walk.
5. No visual reaction when the deliver key can do nothing.
