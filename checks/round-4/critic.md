# Critic report, round 4

Judged fresh, the game sits comfortably beside the reference stills: layered dusk, one gold accent against indigo and violet, a fox that reads everywhere, tight controls, and a finale that is clearly the best thing in it. The round-3 MAJOR (boughs reading as a clipped dark box) is fixed, none of the six earlier MAJORs has come back, and I found no new MAJOR. What remains is a list of minors, the most useful being the well-roof collision offset, the hint bar that lingers, and the short play length.

I changed nothing in `F:\christmas-fox`. Every run whose renderer line I kept printed the NVIDIA RTX 4060 D3D11 renderer; no run reported a teardown or a console error, and afterwards no node process or listener was left. My captures are in `C:\Users\prase\AppData\Local\Temp\claude\s\882348567954\scratchpad\critic-r4\` (file names below are in that folder).

## Earlier MAJORs

**Round 3: the foreground boughs read as a clipped dark box — FIXED.**
- Each bough is now rooted above the top edge and spreads down as two tapering arms with feathered needle tips and snow clumps. There is no straight-cut end anywhere.
- Zoomed at 8x on the top 45 px while running: `c-moon-bough-96.png`, `c-moon-bough-108.png`, `c-moon-bough-120.png`, `c-moon-bough-132.png`, `c2-moon-bough-700.png`, `c2-moon-bough-716.png`, `c2-bough-800.png`, `c2-bough-wide-400.png`.
- The shapes vary along the street (mirrored and differently proportioned), so it is not one repeated stamp.
- The moon is no longer blotted: boughs pass above the disc, and only a needle tip brushes the halo (`c2-moon-bough-716.png`).
- Remaining notes, all minor:
  - A bough still slides behind the HUD row for about half a second, and the dark empty slots merge slightly with it (`c-hud-bough-204.png`, `c-hud-bough-216.png`).
  - When the player stops at house 3 or 4, a bough parks at top centre (`f-h3-f120.png`, `i-h4-f120.png`). At phone size it could be taken for a dark wing shape.

**(1) Fox readable at the delivery moment at every house — FIXED.** I delivered at all five houses with real inputs.
- 8x crops: house 1 blue siding `o-h1-8x.png`, house 2 cream half-timber `o-h2-8x.png`, house 3 brick `o-h3-8x.png`, house 5 pink half-timber `o-h5-8x.png`.
- House 4 green siding at 4x: `i-h4-f20.png`, `i-h4-f120.png`.
- The cream rim and tail tip carry it everywhere. The weakest is house 5 (orange on salmon pink), still clear at 2x.

**(2) Warm lighting that tints nearby things, with pools — FIXED.**
- The lamp at 8x is a gold lantern with a dithered halo, a warm pool on the snow and a tint on the pine beside it: `p-lamp-8x.png`.
- Each delivery throws a gold wedge from the door onto the snow and lights the windows, the eave bulbs and a door lantern: `d-h1-f120.png`, `e-h2-f120.png`.

**(3) Street visibly warmer with each delivered house — FIXED.**
- Same view of house 1 with 0, 1 and 4 real deliveries: `d-h1-before.png`, `q-h1-after1.png`, `q-h1-after4.png`. It goes from cool indigo to a broad orange horizon with warm pools.
- `warmth.mjs`: average sky goes from rgb(67,62,136) to rgb(137,99,144) in even steps over 0 to 5 houses; snow from rgb(161,174,226) to rgb(184,176,194).

**(4) No dead hold between the last delivery and the tree lighting — FIXED.** Timed on a real full run:

| Event | Time after last drop |
| --- | --- |
| Fox sets off | 1.39 s |
| Fox sits by the tree | 4.62 s |
| First tier lit | between 5.2 and 5.8 s |
| Star lights | 9.67 s |
| End card | 14.67 s |

The fox is on screen and moving throughout (`m-f090.png`, `m-f150.png`, `m-f210.png`, `m-f280.png`, `m-f310.png`).

**(5) Visible reaction when the deliver key can do nothing — FIXED.**
- Empty paws away from a door: a bubble with a present and an arrow fades in within about 4 frames (`r-emptydrop-strip.png`).
- Carrying, away from a door: a bubble with an arrow and a door icon, pointing the correct way (`h-roofdrop.png`).
- Carrying at a door already served: the same bubble pointing to the next door (`y-redeliver.png`).

**(6) Footprints visible at normal 4x scale — FIXED.** A row of blue-violet dimples follows the fox from door 1 over the mound (`s-prints-4x.png`, 8x in `s-prints-8x.png`). They still read as an evenly dashed line (minor).

## The nine screenshots

I viewed 17 of the 22 reference stills.

**1-title.png** — compared with `celeste-00.jpg`, `celeste-01.jpg`, `kitsune-tails-03.jpg`, `sea-of-stars-sunset-edition-12.jpg`, `shovel-knight-treasure-trove-12.jpg`.
Holds up: seven readable depth layers, a snow-capped gold logo that reads at 2x (`u-title-2x.png`), the lamp as the single warm accent. The very first rendered frame is already complete (`u-title-f1.png`). The round-3 "pine behind the fox's head" tangent is gone.
- minor: the cloud undersides are 1 px dotted lines that look mechanical next to the hand-shaped mountains. Suggestion: give them 2–3 px irregular clusters.
- minor: the haze band and lamp halo are still 1 px checker. It is consistent, but `celeste-01.jpg` and `kingdom-new-lands-01.jpg` use flat clusters. Suggestion: narrow the checker band further.

**2-start-of-street.png** — compared with `kitsune-tails-03.jpg`, `kingdom-new-lands-01.jpg`, `fox-n-forests-08.jpg`.
Holds up: the "SNOWY LANE" card with rule and subtitle, five tidy empty slots, key-cap hint bar. Control is live under the card.
- minor: the hint bar stays about 7 s whatever the player does. It was still up at 6.1 s of play, over my first delivery (`d-h1-f120.png`). Suggestion: fade it once move and jump have both been used.

**3-mid-jump.png** — compared with `shovel-knight-treasure-trove-12.jpg`, `owlboy-00.jpg`, `fox-n-forests-08.jpg`, `inmost-09.jpg`.
Holds up: a clean airborne silhouette against the hazy forest, pickup sparkles, the robin on the chimney, the lamp tinting pine and snow.
- minor: a bough tip leaving the frame shows as a small dark scratch behind the first HUD slot. Suggestion: keep boughs out of the HUD strip (x under about 70), or give the slots a 1 px light edge.

**4-a-delivery.png** — compared with `celeste-00.jpg`, `potion-permit-07.jpg`, `stardew-valley-08.jpg`.
Holds up: door open a crack, gold wedge on the snow, family in the window, eave bulbs and the next string lit, footprints bottom left.
- minor: the family is about 10 px tall and the wave is a 2 px arm change (`y-family-strip.png`); it is not readable at phone size. Suggestion: a wider arm swing with a light hand pixel.
- minor: the pine beside the lit lamp turns grey-khaki under the tint. Suggestion: add gold highlights on the lit side.

**5-house-3.png** — compared with `a-space-for-the-unbound-10.jpg`, `a-space-for-the-unbound-06.jpg`, `potion-permit-07.jpg`, `tails-noir-01.jpg`.
Holds up: peach horizon after three houses, fully lit house, robin on the birdhouse, strung pine and sled.
- minor: the bough parked at top centre, as noted above. Suggestion: space the boughs so none rests over a door's stopping point.

**6a-tree-lighting.png** — compared with `kingdom-two-crowns-00.jpg`, `stardew-valley-08.jpg`, `tails-noir-01.jpg`.
Holds up: the fox sits and looks up, lower tiers glow while upper ornaments stay dim. The round-3 dark comb under the moon is gone (`w-moon-warm-8x.png`).
- minor: snow on the back pines is still diagonal strokes that read as stripes.

**6b-star-flash.png** — compared with `replaced-05.jpg`, `replaced-10.jpg`, `inmost-09.jpg`.
Holds up: a smooth radial bloom, the fox not bleached. I saw no seam on the first frames of the flash (`w-star-f0-full.png`, `w-star-f2-full.png`).
- No issues.

**6-final-tree-moment.png** — compared with `stardew-valley-08.jpg`, `tails-noir-01.jpg`, `replaced-10.jpg`, `sea-of-stars-sunset-edition-12.jpg`.
Holds up: the most beautiful frame in the game. Star rays, two five-colour strings with soft halos, presents under the tree, gold snow, the fox wagging.
- minor: fireworks are small rings of single-pixel sparks, and one burst opens behind the HUD icons (`m-f756.png`). Suggestion: one larger burst with a brief sky tint, kept clear of the top-left.

**7-end-card.png** — compared with `kitsune-tails-03.jpg`, `celeste-01.jpg`, `stardew-valley-08.jpg`.
Holds up: gold letters that drop in one by one (`m-f946.png`), icon row and count, HUD hidden, text clear of the tree.
- minor: the GitHub line sits 2–3 px from the bottom-left corner, at the same size as the play-again prompt (`m-f1366.png`). Suggestion: one size smaller or dimmer, with a few pixels more margin.

## Playing it

**First 5 seconds.** Control is live the moment start is pressed; the title dissolves letter by letter while the fox already runs (`a-t05.png`). The first present hops onto its back with sparkles at about 1 s (`aa-pickup.png`), and a present bubble appears over door 1. It feels tight straight away.

**Numbers (`feel.mjs`).**

| Measure | Value |
| --- | --- |
| Top speed | 96 px/s |
| Standstill to top speed | 6 frames |
| Top speed to standstill | 5 frames, 3.2 px slide |
| Full reverse | 8 frames |
| Tap jump | 16.7 px high |
| Short hop | 27.7 px high |
| Full jump | 41 px high, 60.8 px long, 38 frames in the air |
| Coyote time | 6 frames |
| Jump buffer | 7 frames |

Camera look-ahead is 25 px each way and swaps side over about 1.5 s after a reversal (measured from `camX`).

**Animation.** Idle breathes and blinks (`t-idle.png`). The run is a proper gallop with the present bobbing and the scarf trailing (`t-run.png`). The jump stretches, tucks at the apex and lands with a squash and a puff (`t-jump.png`). Reversing gives a skid pose with a puff (`aa-turn.png`). Nothing popped in any strip.

**Delivering.** The fox rears with the present overhead, hops aside and tosses it onto the step; the door eases open, light spills, the windows fade up, the family rises into view and hearts float (`y-door-strip.png`, `y-family-strip.png`).

**Route.** Every present was reached with real inputs: sled, crates, stall roof, shed to roof to chimney, and barrel/crate to well roof. Fences are one-way platforms and can be stood on (`ad-fence-top.png`).

**Finale.** Pacing is in the table above. Tiers flash bottom to top, the star blooms, the strings follow, presents appear under the tree, the tail wags (`m-f350.png` to `m-f846.png`). On the end card the play-again prompt fades in at about 3 s; the GitHub line is absent at 3.1 s and present at 8.1 s.

**Restart.** Start pressed 0.33 s into the end card is ignored. Pressed at 5 s, a mid-violet iris closes on the fox and reopens at the start with everything reset (`n-r22.png`, `n-r37.png`, `n-r57.png`).

**Robustness.**
- Full in-order run: complete.
- Out-of-order run (house 1 served last): the iris closes at house 1 and opens in the square; tiers start 3.9 s after the drop, end card at 14.1 s (`ac-ooo-140.png`, `ac-ooo-190.png`).
- Mashing every key through the whole finale broke nothing (`v-mash-end.png`).
- No softlock, fall-through or stuck state in any run.

**Minors from play.**
- **Well roof collision is offset from the art.** The visible roof spans about x=1617–1651, but walking left the fox falls off at x≈1628. Jumping straight up from the crates (x=1624.8) rises through the visible roof to y=86 and drops back onto the crate (`ae-well-vert.png`). A first-time player will fail that jump once. Suggestion: extend the platform left to match the art.
- The fox overlaps the snowmen; for a moment the snowman's top hat sits on the fox's present (`x-snowman-8x.png`, `b-run-31.png`).
- At the right end the fox stops in the middle of the closing fence, drawn behind it, instead of in front of it (`u-farright.png`).
- The door prompt flips between the E key and a present icon while the fox hops near a door (`t-jump.png`).
- The light pulse that runs along the strings after a delivery is a coarse dithered blob in stills (`m-f090.png`).
- **Length.** My clean scripted run reached the last drop at 30.3 s of play and the end card 14.7 s later. I estimate a first-time player at 70–100 s, so "about 2 minutes" is generous.

## Checklist against PROMPT.md

**End state**
- Verified:
  - Movement, jump, acceleration, coyote time, buffer, squash and stretch, landing puffs, swinging tail and scarf.
  - One street, five houses, drifts, fences, rooftops, chimneys and sleds to hop on; presents carried on the back and dropped at doors.
  - Door crack, spilled light, glowing windows and a family on each delivery; the street warming per house.
  - Tree lit bottom to top, then the strings, fireworks, glittering snow, sit and wag; end card with "Merry Christmas" and the count.
  - Dusk gradient, stars, layered snow, mountains, pine forest, chimney smoke, footprints.
  - Title screen with pixel lettering and "press space to start"; the fox readable throughout; no dark or murky frame, including the iris.
- Weak: play length is short of 2 minutes; the family wave is too small to read on a phone (both minor).
- Not verified: `npm run dev`, the single-file build and GitHub Pages; 60 fps; all sound and music, including the chime and the beat sync.

**Taste bar**
- Verified: frame-by-frame idle with blink, run, jump, fall, land squash, carry, drop, sit and wag; easing on the title, card, door, windows and bubbles; palette with no pure black; soft glows; particles on impacts; a small camera shake on the star; look-ahead camera; transitions between title, play and ending; a visual reaction on every action I tried.
- Missing or weak: nothing at MAJOR level. The well-roof offset is the one control blemish.
- Not verified: a sound on every action.

**Reference bar**
- Verified: six or more layers with strong parallax and dark foreground posts, grass and boughs; a haze band; glows that tint pines and snow; snow, sparkles and chimney smoke in the air; gold against cool blues; icicles, wreaths, light ropes, lanterns, a robin, a mailbox, snowmen; the light rim on the fox; the area card and a minimal icon HUD.
- Weak: light shafts exist only as star rays and door wedges, with no cone under the lamps; chimneys give smoke but no embers (both minor).

**House rules**
- Verified: the GitHub prompt is small, appears only on the end card, never during play; the first title frame is bright and complete.
- Not verified: the real H key, the once-only localStorage memory, Wavedash init, 60 fps, git identity.

MAJOR COUNT: 0
