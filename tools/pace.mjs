// How long does the game take to play?
//   node tools/pace.mjs [--built]
//
// Four complete runs through the same inputs a player has, timed on the game's own clock:
//
//   1. The quickest clean run: never stops, never misses a jump, ignores the bells.
//   2. A clean run that also rings every bell, without stopping to line one up.
//   3. A run paced like somebody playing for the first time, who rings every bell.
//   4. The same first-time pace from a player who walks past every bell.
// A real first play lands somewhere between the last two.
//
// The third and fourth are a model, not a person. Its assumptions are the PACE table below, and they
// were fixed before the run was measured:
//   - the player reads the title, then tries the controls for a moment;
//   - stops to look at each climb before starting it, and lines up every jump;
//   - falls off each climb once and goes round again;
//   - rings every bell on the way: stops under it, lines up the jump, jumps. The two bells
//     at the top of a pine are climbs like any other: a look, and one fall;
//   - stands and watches every delivery (door, light, the family waving);
//   - reads the end card until the "play again" line has settled.
// The bell rule was written, with the PACE numbers left as they were, before the first run
// with bells in the game was timed.
// Only a person playing can say how long a person takes. This gives a repeatable figure
// to hold the level's length to, and the run fails if that figure drifts out of range.
import { harness, installBot } from './lib.mjs';

const built = process.argv.includes('--built');
const PACE = {
  readTitle: 3.0,   // s on the title before pressing start
  tryControls: 2.5, // s of stepping left and right and two test jumps
  look: 0.7,        // s standing in front of each new climb
  aim: 0.3,         // s lining up each jump
  watch: 3.0,       // s watching each delivery
  endCard: 6.0,     // s on the end card
};

const h = await harness({ width: 1280, height: 720, built });
const { page } = h;
const fail = async (why) => { console.error('[FAIL]', why); await h.bye(1, why); };

async function run(paced, bells = paced) {
  await page.goto(h.url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  await installBot(page);
  const bot = (fn, ...args) => page.evaluate(([f, a]) => window.__bot[f](...a), [fn, args]);
  const info = () => page.evaluate(() => window.__game.info());
  const frames = () => page.evaluate(() => window.__bot.frames);
  const sec = (s) => bot('hold', {}, Math.max(1, Math.round(s * 60)));
  const expect = async (cond, msg) => { if (!cond) await fail(`${paced ? 'paced' : 'quick'} run: ${msg} :: ${JSON.stringify(await info())}`); };
  const hop = async (x) => { if (paced) await sec(PACE.aim); return bot('hop', x); };
  const look = async () => { if (paced) await sec(PACE.look); };
  // ---- bells ----
  const spots = await page.evaluate(() => window.__game.game.bells.map((b, i) => ({ i, x: b.x, top: !!b.top })));
  const rung = () => page.evaluate(() => window.__game.game.bells.map((b) => b.rung));
  /** Ring every bell on a string between here and x, from the snow. */
  const ringTo = async (x) => {
    if (!bells) return;
    const done = await rung();
    for (const b of spots) {
      if (b.top || done[b.i] || b.x > x) continue;
      await bot('to', b.x);
      await hop(b.x);
      await expect((await rung())[b.i], `the bell at x=${b.x} did not ring`);
    }
  };
  /** Run to x, ringing on the way. */
  const go = async (x) => { await ringTo(x); return bot('to', x); };
  /** The bell at the tip of a big pine: up onto something low, onto the lower bough, then jump. */
  const pineBell = async (pineX, stepX, from) => {
    if (!bells) return;
    const b = spots.find((q) => q.top && q.x === pineX);
    const side = stepX < pineX ? -1 : 1;                    // which side the step is on
    await go(from);
    await look();
    if (paced) { await hop(stepX); await bot('to', pineX + side * 20); await bot('to', from); } // walks off the step, goes round
    await hop(stepX);
    await hop(pineX + side * 9);
    await expect((await info()).plat === 'bigpine', `did not reach the lower bough of the pine at x=${pineX}`);
    await bot('to', pineX);
    await hop(pineX);
    await expect((await rung())[b.i], `the bell on the pine at x=${pineX} did not ring`);
  };
  const deliver = async (doorX, n) => {
    await bot('to', doorX);
    await bot('drop');
    await page.evaluate(() => window.__bot.waitFor((i) => i.dropT < 0));
    await expect((await info()).delivered === n, `house ${n} not delivered`);
    if (paced && n < 5) await sec(PACE.watch);
  };

  // ---- title ----
  await sec(paced ? PACE.readTitle : 0.5);
  await bot('hold', { start: 1 }, 1);
  const f0 = await frames();
  await expect((await info()).state === 'play', 'game did not start');
  if (paced) {
    // trying the controls: a step each way and two jumps on the spot
    await bot('hold', { left: 1 }, 18); await sec(0.25);
    await bot('hold', { right: 1 }, 18); await sec(0.25);
    await bot('hop', (await info()).x); await sec(0.2);
    await bot('hop', (await info()).x);
    const spent = ((await frames()) - f0) / 60;
    if (spent < PACE.tryControls) await sec(PACE.tryControls - spent);
  }

  // ---- house 1: the present on the sled ----
  await bot('to', 161);
  await expect((await info()).carry === 0, 'present 1 not picked up');
  await deliver(243, 1);

  // ---- house 2: the present up in the big pine: crates, then two boughs ----
  await go(776);
  await look();
  if (paced) { await hop(782); await bot('to', 772); }      // jumps too early, lands in front of the crates
  await hop(793); await hop(818); await hop(826);
  await expect((await info()).carry === 1, 'present 2 not picked up');
  await deliver(927, 2);

  // ---- house 3: barrel, crate, stall roof, birdhouse ----
  await go(1004);
  await look();
  if (paced) { await hop(1018); await hop(1037); await bot('to', 1047); await bot('to', 1004); } // steps off the crate, goes round
  await hop(1018); await hop(1037); await hop(1064);
  await bot('to', 1100);
  await hop(1139);
  await expect((await info()).carry === 2, 'present 3 not picked up');
  await ringTo(1655);
  await deliver(1655, 3);

  // ---- house 4: shed, roof, chimney ----
  await pineBell(2142, 2181, 2160);   // from the sled on its right
  await go(2188);
  await look();
  if (paced) { await hop(2216); await bot('to', 2240); await hop(2268); await bot('to', 2188); } // falls short of the roof
  await hop(2216);
  await bot('to', 2240);
  await hop(2294);
  await expect((await info()).plat === 'roof', 'did not reach the roof');
  await bot('to', 2328);
  await hop(2342);
  await expect((await info()).carry === 3, 'present 4 not picked up');
  await bot('to', 2380);
  await deliver(2341, 4);

  // ---- house 5: barrel, crates, well roof ----
  await pineBell(2642, 2608, 2588);   // from the bench on its left
  await go(2956);
  await look();
  if (paced) { await hop(2970); await hop(2987); await bot('to', 2998); await bot('to', 2956); } // steps off the crates
  await hop(2970); await hop(2987); await hop(3012);
  await bot('to', 3021);
  await expect((await info()).carry === 4, 'present 5 not picked up');
  await ringTo(3181);
  await bot('to', 3181);
  await bot('drop');
  await expect((await info()).delivered === 5, 'house 5 not delivered');
  const fDrop = await frames();

  // ---- the finale, to the end card ----
  await page.evaluate(() => window.__bot.waitFor((i) => i.state === 'end', 3000));
  await expect((await info()).state === 'end', 'never reached the end card');
  const fEnd = await frames();
  await sec(paced ? PACE.endCard : 0.5);
  const fAll = await frames();
  const bad = await page.evaluate(() => window.__bot.bad);
  if (bad.length) await fail(`invariants broken: ${bad.slice(0, 5).join(' | ')}`);
  const end = await info();
  if (bells) await expect(end.bells === end.bellsAll, `rang ${end.bells} of ${end.bellsAll} bells`);
  return { toLastDrop: (fDrop - f0) / 60, toEndCard: (fEnd - f0) / 60, sitting: fAll / 60, bells: end.bells, bellsAll: end.bellsAll };
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const quick = await run(false);
const ringer = await run(false, true);
const paced = await run(true);
const plain = await run(true, false);
console.log(`[pace] quickest clean run:   last present ${mmss(quick.toLastDrop)} after pressing start, end card at ${mmss(quick.toEndCard)} (${quick.toEndCard.toFixed(1)} s), ${quick.bells} of ${quick.bellsAll} bells rung in passing`);
console.log(`[pace] clean, every bell:    last present ${mmss(ringer.toLastDrop)} after pressing start, end card at ${mmss(ringer.toEndCard)} (${ringer.toEndCard.toFixed(1)} s), ${ringer.bells} of ${ringer.bellsAll} bells`);
console.log(`[pace] first-time pace:      last present ${mmss(paced.toLastDrop)} after pressing start, end card at ${mmss(paced.toEndCard)} (${paced.toEndCard.toFixed(1)} s), ${paced.bells} of ${paced.bellsAll} bells`);
console.log(`[pace] first-time, no bells:  last present ${mmss(plain.toLastDrop)} after pressing start, end card at ${mmss(plain.toEndCard)} (${plain.toEndCard.toFixed(1)} s), ${plain.bells} of ${plain.bellsAll} bells; the sitting ${mmss(plain.sitting)} (${plain.sitting.toFixed(1)} s)`);
console.log(`[pace] one sitting at the first-time pace with every bell, title screen to a settled end card: ${mmss(paced.sitting)} (${paced.sitting.toFixed(1)} s)`);
if (h.errors.length) await fail('console errors: ' + h.errors.slice(0, 3).join(' | '));
// "About two minutes": 120 s, give or take 15. (This was 90 to 150 before the bells; it was
// tightened, before the first run with bells was timed, because 98 s passed it and is not
// about two minutes.)
if (paced.sitting < 105 || paced.sitting > 135) await fail(`a first-time sitting takes ${paced.sitting.toFixed(1)} s, outside 105 to 135 s`);
console.log(`[PASS] all four runs complete; a clean run takes ${mmss(quick.toEndCard)}; a first sitting takes ${mmss(plain.sitting)} with no bells rung and ${mmss(paced.sitting)} with all ${paced.bellsAll}`);
await h.bye(0);
