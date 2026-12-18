// Full automated check of the game.
//   node tools/check.mjs [--round=N] [--built] [--stills]
//
// 1. A bot plays the whole street with the same inputs a player has (left, right, jump,
//    drop), stepping the simulation deterministically. It must pick up and deliver all
//    five presents and reach the end card. Every frame it asserts the fox is not under
//    the ground, not outside the street and not NaN.
// 2. Along the way it saves screenshots at fixed moments into checks/round-N/
//    (or, with --stills, clean 1920x1080 frames with no UI into media/stills/).
// 3. It then lets the game run in real time and measures the frame rate, during play and
//    again during the finale, the heaviest moment.
// Any console error, page error or failed assertion makes the run fail.
import fs from 'node:fs';
import path from 'node:path';
import { harness, ROOT } from './lib.mjs';

const flags = process.argv.slice(2);
const flag = (name, def) => { const f = flags.find((a) => a.startsWith(`--${name}=`)); return f ? f.split('=')[1] : def; };
const stills = flags.includes('--stills');
const built = flags.includes('--built');
const round = flag('round', '0');
const outDir = stills ? path.join(ROOT, 'media', 'stills') : path.join(ROOT, 'checks', `round-${round}`);
fs.mkdirSync(outDir, { recursive: true });

const scale = stills ? 6 : 4; // 1920x1080 for stills, 1280x720 for checks
const h = await harness({ width: 320 * scale, height: 180 * scale, built });
const { page } = h;
const fail = async (why) => { console.error('[FAIL]', why); await h.bye(1, why); };

await page.goto(h.url + (stills ? '?clean=1' : ''));
await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });

// ---- the bot, living in the page ------------------------------------------------
const installBot = () => page.evaluate(() => {
  const G = window.__game;
  G.setManual(true);
  const bot = {
    frames: 0, bad: [], log: [],
    step(keys = {}) {
      const i = G.advance(1, keys);
      this.frames++;
      if (!Number.isFinite(i.x) || !Number.isFinite(i.y)) this.bad.push(`NaN at frame ${this.frames}`);
      if (i.y > i.ground + 0.6) this.bad.push(`under ground at x=${i.x} y=${i.y} ground=${i.ground}`);
      if (i.x < 9 || i.x > 2571) this.bad.push(`outside street at x=${i.x}`);
      return i;
    },
    hold(keys, n) { let i; for (let k = 0; k < n; k++) i = this.step(keys); return i; },
    /** Run along to x (works in the air too), then let go. */
    to(x, tol = 2) {
      let i = G.info(), n = 0;
      while (Math.abs(i.x - x) > tol && n++ < 900) i = this.step(i.x < x ? { right: 1 } : { left: 1 });
      if (n >= 900) this.bad.push(`could not reach x=${x} (stuck at ${i.x})`);
      n = 0;
      while ((Math.abs(i.vx) > 1 || !i.onGround) && n++ < 120) i = this.step({});
      return i;
    },
    /** Jump and steer in the air to come down at x. Optionally stop after `pause` frames. */
    hop(x, pause = 0) {
      let i = G.info(), n = 0;
      const y0 = i.y;
      const steer = () => { const dx = x - G.info().x; return dx > 1.5 ? { right: 1 } : dx < -1.5 ? { left: 1 } : {}; };
      i = this.step({ ...steer(), jump: 1 });
      while (n++ < 150) {
        if (pause && n === pause) return i;
        i = this.step({ ...steer(), jump: i.vy < 0 ? 1 : 0 });
        if (i.onGround && n > 3) break;
      }
      this.log.push(`hop to ${x}: landed x=${i.x} y=${i.y} (from y=${y0}) on ${i.plat || 'ground'}`);
      return i;
    },
    /** Finish a hop that was paused for a screenshot. */
    land(x) {
      let i = G.info(), n = 0;
      while (!i.onGround && n++ < 150) { const dx = x - i.x; i = this.step({ ...(dx > 1.5 ? { right: 1 } : dx < -1.5 ? { left: 1 } : {}), jump: i.vy < 0 ? 1 : 0 }); }
      return i;
    },
    drop() { this.step({ drop: 1 }); return this.hold({}, 2); },
    waitFor(fn, max = 3600) { let i = G.info(), n = 0; while (!fn(i) && n++ < max) i = this.step({}); return i; },
  };
  window.__bot = bot;
});
await installBot();

const bot = (fn, ...args) => page.evaluate(([f, a]) => window.__bot[f](...a), [fn, args]);
const info = () => page.evaluate(() => window.__game.info());
const waitFor = (src, max = 3600) => page.evaluate(([s, m]) => window.__bot.waitFor(new Function('i', `return ${s}`), m), [src, max]);
const shots = [];
const shot = async (name) => {
  const file = path.join(outDir, `${name}.png`);
  await page.locator('#game').screenshot({ path: file });
  shots.push(name);
};
const expect = async (cond, msg) => { if (!cond) await fail(`${msg} :: ${JSON.stringify(await info())}`); };
// the names differ between the two modes; a null name means "not wanted in this mode"
const snap = async (checkName, stillName) => { const n = stills ? stillName : checkName; if (n) await shot(n); };

// ---- title ------------------------------------------------------------------------
await bot('hold', {}, 90);
await snap('1-title', '1-title');
await bot('hold', { start: 1 }, 1);
await bot('hold', {}, 110); // the area card and its subtitle are fully in by now
await expect((await info()).state === 'play', 'game did not start');
await snap('2-start-of-street', null);

// ---- house 1: the present on the sled ----------------------------------------------
await bot('to', 161);
await expect((await info()).carry === 0, 'present 1 was not picked up');
await bot('hold', {}, 150); // let the area card clear
await snap(null, '2-street-at-dusk');
await bot('to', 243);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 1, 'house 1 not delivered');
await bot('hold', {}, 150);
await snap('4-a-delivery', '3-a-delivery-glow');

// ---- house 2: the present on the crates --------------------------------------------
await bot('to', 462);
await bot('hop', 481, 13);
await snap('3-mid-jump', null);
await bot('land', 481);
await expect((await info()).carry === 1, 'present 2 was not picked up');
await bot('to', 587);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 2, 'house 2 not delivered');

// ---- house 3: up the little staircase to the stall roof ----------------------------
await bot('to', 664);
await bot('hop', 678);
await bot('hop', 697);
await bot('hop', 724);
await bot('to', 742);
await expect((await info()).carry === 2, 'present 3 was not picked up');
await bot('to', 975);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 3, 'house 3 not delivered');
await bot('hold', {}, 190);
await snap('5-house-3', null);

// ---- house 4: over the shed and across the rooftops to the chimney ------------------
await bot('to', 1158);
await bot('hop', 1186);
await expect((await info()).plat === 'shed', 'did not land on the shed roof');
await bot('to', 1210);
await bot('hop', 1264, 20);
await snap(null, '4-rooftop-jump');
await bot('land', 1264);
await expect((await info()).plat === 'roof', 'did not land on the house roof');
await bot('to', 1298);
await bot('hop', 1312);
await expect((await info()).carry === 3, 'present 4 was not picked up');
await bot('to', 1350);
await bot('to', 1311);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 4, 'house 4 not delivered');

// ---- house 5: barrel, crates, well roof ---------------------------------------------
await bot('to', 1586);
await bot('hop', 1600);
await bot('hop', 1617);
await bot('hop', 1642);
await bot('to', 1651);
await expect((await info()).carry === 4, 'present 5 was not picked up');
await bot('to', 1811);
const beforeLast = await info();
await bot('drop');
await expect((await info()).delivered === 5, 'house 5 not delivered');

// ---- the finale ----------------------------------------------------------------------
const sat = await waitFor('i.fin === "tiers"', 2400);
await expect(sat.fin === 'tiers', 'the tree never started lighting');
await bot('hold', {}, 170);
await snap('6a-tree-lighting', null);
const starred = await waitFor('i.starT >= 0', 1200);
// pacing of the payoff: nothing may stand still for long between the last door and the star
console.log(`[finale] last present dropped at t=${beforeLast.t}s; fox sat down ${(sat.t - beforeLast.t).toFixed(1)}s later; star lit ${(starred.t - beforeLast.t).toFixed(1)}s after the drop`);
await expect(starred.t - beforeLast.t < 11.5, 'the finale takes too long to reach the star');
await bot('hold', {}, 2);
await snap('6b-star-flash', null);
await waitFor('i.starT >= 3.9', 600);
await snap('6-final-tree-moment', '5-the-tree-lighting-up');
await waitFor('i.state === "end"', 1800);
await expect((await info()).state === 'end', 'never reached the end card');
await bot('hold', {}, 300);
await snap('7-end-card', '6-end-card');
const end = await info();

const report = await page.evaluate(() => ({ frames: window.__bot.frames, bad: window.__bot.bad, log: window.__bot.log }));
console.log('[bot] hops:\n  ' + report.log.join('\n  '));
console.log(`[bot] play time on the clock when the last present was dropped: ${beforeLast.playT}s (bot never hesitates; a person takes longer)`);
console.log(`[bot] finished: state=${end.state} delivered=${end.delivered} sim frames=${report.frames}`);
if (report.bad.length) await fail(`invariants broken: ${report.bad.slice(0, 5).join(' | ')}`);

// ---- restart works --------------------------------------------------------------------
await bot('hold', { start: 1 }, 1);
await bot('hold', {}, 120);
const again = await info();
await expect(again.state === 'play' && again.delivered === 0 && again.carry === -1 && Math.abs(again.x - 100) < 3 && again.fin === null, 'play again did not start a clean new run');

// ---- any order works, and a far-away last delivery still gets to the tree ----------------
if (!stills) {
  await page.reload();
  await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  await installBot();
  await bot('hold', {}, 30);
  await bot('hold', { start: 1 }, 1);
  await bot('hold', {}, 40);
  // first present goes to the SECOND house
  await bot('to', 161);
  await bot('to', 587);
  await bot('drop');
  await waitFor('i.dropT < 0');
  await expect((await info()).delivered === 1, 'a present was refused at a different house');
  // nothing happens when the drop key is pressed with empty paws at a door
  await bot('to', 243);
  await bot('drop');
  await bot('hold', {}, 30);
  await expect((await info()).delivered === 1 && (await info()).dropT < 0, 'delivered with no present');
  // pretend the three far houses are done, then bring the last present back to the FIRST door
  await page.evaluate(() => {
    const g = window.__game.game;
    for (const hs of g.level.houses) if (hs.id >= 2) { hs.delivered = true; hs.t = 9; hs.order = g.level.delivered++; g.slots[hs.order].on = true; }
    for (const p of g.level.presents) if (p.id >= 2) p.state = 'done';
  });
  await bot('to', 462);
  await bot('hop', 481);
  await expect((await info()).carry === 1, 'second present was not picked up');
  await bot('to', 243);
  await bot('drop');
  await expect((await info()).delivered === 5, 'last present not delivered at the first house');
  const far = await waitFor('i.state === "end"', 3000);
  await expect(far.state === 'end', 'a last delivery far from the square never reached the end card');
  await expect(far.x > 2100, 'the fox did not end up at the tree');
  console.log('[bot] any-order run: empty-pawed drop ignored, present accepted at another house, far-away last delivery still ends at the tree');
  const r2 = await page.evaluate(() => window.__bot.bad);
  if (r2.length) await fail('invariants broken in the any-order run: ' + r2.slice(0, 5).join(' | '));
}

let fpsLine = 'skipped (stills run)';
if (!stills) {
  // ---- frame rate, in real time --------------------------------------------------------
  // a) ordinary play from a fresh page, driven through real key events, at 1920x1080
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.reload();
  await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  await page.locator('#game').focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(600);
  await page.keyboard.down('ArrowRight');
  // while it plays, listen to the final mix: there must be sound, and it must not clip
  const heard = { peak: 0, rms: 0, samples: 0, running: false };
  const listen = async () => {
    const m = await page.evaluate(() => window.__game.audio());
    if (m) { heard.running = true; heard.samples++; heard.peak = Math.max(heard.peak, m.peak); heard.rms = Math.max(heard.rms, m.rms); }
  };
  for (let k = 0; k < 7; k++) {
    await page.waitForTimeout(325); await listen(); await page.waitForTimeout(325); await listen();
    await page.keyboard.down('Space'); await page.waitForTimeout(160); await listen(); await page.keyboard.up('Space');
  }
  await page.keyboard.up('ArrowRight');
  console.log(`[audio] context ${heard.running ? 'running' : 'NOT running'}, loudest peak ${heard.peak.toFixed(3)}, loudest rms ${heard.rms.toFixed(3)} over ${heard.samples} samples`);
  if (!heard.running) await fail('the audio context never started');
  if (heard.rms < 0.003) await fail('the game is silent');
  if (heard.peak > 0.98) await fail(`audio is clipping (peak ${heard.peak.toFixed(3)})`);
  const playStats = await page.evaluate(() => window.__game.stats());
  const playInfo = await info();
  await expect(playInfo.state === 'play' && playInfo.x > 300, 'real keyboard input did not move the fox');

  // b) the finale: fast-forward a fresh run to the lit tree, then run it live
  await page.reload();
  await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  const finaleStats = await page.evaluate(async () => {
    const G = window.__game, g = G.game;
    G.setManual(true);
    G.advance(30, {}); G.advance(1, { start: 1 }); G.advance(20, {});
    // hand over all five presents the quick way: this part is a render-load test, the bot run above is the gameplay test
    G.skipToFinale();
    let n = 0;
    while ((!g.fin || g.fin.phase !== 'tiers') && n++ < 3000) G.advance(1, {});
    G.setManual(false);
    const heard = { peak: 0, rms: 0 };
    for (let k = 0; k < 90; k++) {
      await new Promise((r) => setTimeout(r, 100));
      const m = G.audio();
      if (m) { heard.peak = Math.max(heard.peak, m.peak); heard.rms = Math.max(heard.rms, m.rms); }
    }
    return { stats: G.stats(), info: G.info(), heard };
  });
  await expect(finaleStats.info.starT > 0, 'finale did not run live');
  console.log(`[audio] finale: loudest peak ${finaleStats.heard.peak.toFixed(3)}, loudest rms ${finaleStats.heard.rms.toFixed(3)}`);
  if (finaleStats.heard.peak > 0.98) await fail(`finale audio is clipping (peak ${finaleStats.heard.peak.toFixed(3)})`);
  if (finaleStats.heard.rms < 0.003) await fail('the finale is silent');
  const f = (s) => `${s.fps} fps (p95 frame ${s.p95} ms, worst ${s.worst} ms, cpu ${s.cpuAvg} ms avg / ${s.cpuMax} ms max, n=${s.n})`;
  fpsLine = `play: ${f(playStats)}\n        finale: ${f(finaleStats.stats)} with ${finaleStats.info.particles} particles alive`;
  console.log('[fps] ' + fpsLine);
  if (playStats.fps < 58 || finaleStats.stats.fps < 58) await fail(`frame rate below 60: ${fpsLine}`);
}

// ---- house rules: recording mode, the one-time star nudge, the optional host SDK ---------
if (!stills) {
  await page.addInitScript(() => { window.Wavedash = { init() { window.__wavedashInit = (window.__wavedashInit || 0) + 1; } }; });
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* none */ } });
  await page.reload();
  await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  // H is a real key, so press it for real: it hides every piece of UI, and again brings it back
  await page.locator('#game').focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(3200);
  const hud = () => page.evaluate(() => Array.from(document.getElementById('game').getContext('2d').getImageData(6, 4, 56, 14).data));
  const diff = (p, q) => { let n = 0; for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n++; return n; };
  const hudOn = await hud();
  await page.keyboard.press('KeyH'); await page.waitForTimeout(120);
  const hudOff = await hud();
  await page.keyboard.press('KeyH'); await page.waitForTimeout(120);
  const hudBack = await hud();
  const hid = { hudPixelsHidden: diff(hudOn, hudOff), hudPixelsBack: diff(hudOff, hudBack) };
  const rules = await page.evaluate(() => {
    const G = window.__game, star = document.getElementById('star');
    const shown = () => getComputedStyle(star).display !== 'none';
    const toEnd = () => { G.skipToFinale(); let n = 0; while (G.info().state !== 'end' && n++ < 6000) G.advance(1, {}); G.advance(450, {}); };
    const out = { wavedash: window.__wavedashInit === 1 };
    out.starDuringPlay = shown();
    G.setManual(true);
    G.advance(30, {});
    // the star nudge: once, after the ending, remembered
    toEnd();
    out.starAtEnd = shown();
    out.link = star.getAttribute('href');
    let stored = null; try { stored = Object.keys(localStorage).map((k) => k + '=' + localStorage.getItem(k)).join(','); } catch { /* none */ }
    out.stored = stored;
    G.advance(1, { start: 1 }); G.advance(120, {});
    out.starInSecondRun = shown();
    out.secondRun = G.info().state;
    toEnd();
    out.starSecondEnding = shown();
    return out;
  });
  Object.assign(rules, hid);
  console.log('[rules] ' + JSON.stringify(rules));
  await expect(rules.wavedash, 'Wavedash.init() was not called when the SDK is present');
  await expect(rules.hudPixelsHidden > 150 && rules.hudPixelsBack > 150, 'H did not hide and restore the HUD');
  await expect(!rules.starDuringPlay, 'the star prompt showed during play');
  await expect(rules.starAtEnd && rules.link === 'https://github.com/StarKnightt/christmas-fox', 'the star prompt did not show after the ending');
  await expect(rules.secondRun === 'play' && !rules.starInSecondRun && !rules.starSecondEnding, 'the star prompt showed more than once');
}

if (h.errors.length) await fail(`console errors: ${h.errors.join(' | ')}`);
console.log(`[shots] ${shots.length} saved to ${path.relative(ROOT, outDir)}: ${shots.join(', ')}`);
console.log('[PASS] full playthrough, all five presents delivered, end card reached, restart clean, house rules hold, no console errors');
await h.bye(0);
