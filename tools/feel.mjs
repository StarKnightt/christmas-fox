// Measures how the fox controls, in numbers, by driving the real game with real inputs.
//   node tools/feel.mjs
// Frames are 1/60 s. Distances are game pixels (the fox is about 20 px long).
import { harness } from './lib.mjs';
import { groundAt, GY, PROPS, HOUSES, W } from '../src/level.js';

// Where to measure. Both places are read from the level, never typed in: the street has been
// lengthened twice, and a typed-in x went on "measuring" on a hillside without complaint.
// 1. The longest run of dead-flat ground with nothing to land on.
const blocked = (x) => groundAt(x) !== GY
  || PROPS.some((p) => p.plat && x > p.x + p.plat[0] - 8 && x < p.x + p.plat[0] + p.plat[2] + 8)
  || HOUSES.some((hs) => x > hs.x - 12 && x < hs.x + hs.w + 12);
let flat = [0, 0];
for (let x = 0, s0 = -1; x <= W + 1; x++) {
  if (x <= W && !blocked(x)) { if (s0 < 0) s0 = x; } else { if (s0 >= 0 && x - s0 > flat[1] - flat[0]) flat = [s0, x]; s0 = -1; }
}
if (flat[1] - flat[0] < 220) { console.error(`[FAIL] no flat stretch of 220 px to measure on (longest: ${flat[1] - flat[0]} px)`); process.exit(1); }
// 2. A ledge to run off: the right-hand edge of the cocoa stall roof.
const stall = PROPS.find((p) => p.t === 'stall');
const where = {
  flat: flat[0] + 108,
  ledgeX: stall.x + stall.plat[0] + stall.plat[2] - 14,
  ledgeY: groundAt(stall.x) - stall.plat[1] - 16, // dropped from above: a one-way roof only catches a falling fox
};

const h = await harness({ width: 640, height: 360 });
await h.page.goto(h.url);
await h.page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
const out = await h.page.evaluate((where) => {
  const G = window.__game, g = G.game, fox = g.fox, T = G.tune;
  G.setManual(true);
  G.advance(30, {}); G.advance(1, { start: 1 }); G.advance(30, {});
  // put down in the air: a fox that still thinks it is standing snaps straight to the ground
  const place = (x, y) => { fox.x = x; fox.y = y; fox.vx = 0; fox.vy = 0; fox.onGround = false; fox.plat = null; g.cam.x = x - 160; };
  const settle = () => { let n = 0, i = G.advance(2, {}); while ((!i.onGround || Math.abs(i.vx) > 0.5) && n++ < 240) i = G.advance(1, {}); return i; };
  const R = {};
  const FLAT = where.flat;

  // --- run up
  place(FLAT, 152); settle();
  let x0 = G.info().x, n = 0, i;
  do { i = G.advance(1, { right: 1 }); n++; } while (i.vx < T.maxRun * 0.95 && n < 200);
  R.accel = { frames: n, px: +(i.x - x0).toFixed(1) };
  G.advance(20, { right: 1 });
  // --- stop
  x0 = G.info().x; n = 0;
  do { i = G.advance(1, {}); n++; } while (Math.abs(i.vx) > 1 && n < 200);
  R.stop = { frames: n, px: +(i.x - x0).toFixed(1) };
  // --- turn round at full speed
  G.advance(40, { right: 1 }); x0 = G.info().x; n = 0;
  let far = x0;
  do { i = G.advance(1, { left: 1 }); n++; far = Math.max(far, i.x); } while (i.vx > -T.maxRun * 0.95 && n < 200);
  R.turn = { frames: n, overshootPx: +(far - x0).toFixed(1) };

  // --- jumps
  const jump = (hold, keys = {}) => {
    settle();
    if (keys.right) G.advance(40, { right: 1 });
    const start = G.info();
    let top = start.y, f = 0, info;
    do {
      info = G.advance(1, { ...keys, jump: f < hold ? 1 : 0 });
      f++; top = Math.min(top, info.y);
    } while ((!info.onGround || f < 3) && f < 300);
    return { holdFrames: hold, height: +(start.y - top).toFixed(1), airFrames: f, distance: +(info.x - start.x).toFixed(1) };
  };
  place(FLAT, 152); R.tap = jump(1);
  place(FLAT, 152); R.short = jump(6);
  place(FLAT, 152); R.full = jump(60);
  place(FLAT - 100, 152); R.fullRunning = jump(60, { right: 1 });

  // --- coyote time: run off the stall roof, press jump N frames later
  R.coyoteFrames = 0;
  for (let late = 0; late <= 12; late++) {
    place(where.ledgeX, where.ledgeY); settle();
    let info = G.info(), guard = 0;
    if (info.plat !== 'stall') return { error: `the fox is not on the stall roof (on ${info.plat || 'the ground'} at x=${info.x}, y=${info.y})` };
    while (info.onGround && guard++ < 200) info = G.advance(1, { right: 1 });
    for (let k = 0; k < late; k++) info = G.advance(1, { right: 1 });
    info = G.advance(1, { right: 1, jump: 1 });
    info = G.advance(1, { right: 1, jump: 1 });
    if (info.vy < -100) R.coyoteFrames = late + 1; else break;
  }
  // --- jump buffering: press jump N frames before touching down
  place(FLAT, 152); const air = jump(60).airFrames;
  R.bufferFrames = 0;
  for (let early = 1; early <= 14; early++) {
    place(FLAT, 152); settle();
    let info;
    for (let f = 0; f < air - early; f++) info = G.advance(1, { jump: f < 30 ? 1 : 0 });
    let jumped = false;
    for (let f = 0; f < early + 6; f++) { info = G.advance(1, { jump: 1 }); if (info.onGround === false && info.vy < -150 && f >= early - 2) jumped = true; }
    if (jumped) R.bufferFrames = early; else break;
  }
  R.tune = T; R.where = where;
  return R;
}, where);
if (out.error) { console.error('[FAIL]', out.error); await h.bye(1, out.error); }
const p = (k, v) => console.log(k.padEnd(34), v);
console.log('--- how the fox handles (measured in the running game) ---');
p('measured at', `flat ground round x=${out.where.flat}; ledge = right edge of the stall roof`);
p('top speed', `${out.tune.maxRun} px/s  (crosses the 320 px screen in ${(320 / out.tune.maxRun).toFixed(1)} s)`);
p('standstill to top speed', `${out.accel.frames} frames (${(out.accel.frames / 60 * 1000).toFixed(0)} ms), ${out.accel.px} px`);
p('top speed to standstill', `${out.stop.frames} frames (${(out.stop.frames / 60 * 1000).toFixed(0)} ms), slides ${out.stop.px} px`);
p('full reverse at top speed', `${out.turn.frames} frames, carries ${out.turn.overshootPx} px before turning`);
p('tap jump (1 frame)', `${out.tap.height} px high, ${out.tap.airFrames} frames in the air`);
p('short hop (6 frames held)', `${out.short.height} px high, ${out.short.airFrames} frames in the air`);
p('full jump (held)', `${out.full.height} px high, ${out.full.airFrames} frames in the air`);
p('full jump at a run', `${out.fullRunning.height} px high, covers ${out.fullRunning.distance} px`);
p('coyote time', `${out.coyoteFrames} frames after leaving a ledge (${(out.coyoteFrames / 60 * 1000).toFixed(0)} ms)`);
p('jump buffer', `${out.bufferFrames} frames before landing (${(out.bufferFrames / 60 * 1000).toFixed(0)} ms)`);
if (h.errors.length) console.error('[console errors]', h.errors);
await h.bye(h.errors.length ? 1 : 0);
