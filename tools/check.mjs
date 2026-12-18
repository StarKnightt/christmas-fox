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
import { harness, ROOT, installBot as installBotIn } from './lib.mjs';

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

// ---- the bot, living in the page (tools/lib.mjs) ---------------------------------------
const installBot = () => installBotIn(page);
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

// ---- house 2: the present up in the big pine: crates, then two boughs ---------------
await bot('to', 776);
await bot('hop', 793, 13);
await snap('3-mid-jump', null);
await bot('land', 793);
await expect((await info()).plat === 'crates', 'did not land on the crates');
await bot('hop', 818);
await bot('hop', 826);
await expect((await info()).carry === 1, 'present 2 was not picked up');
await bot('to', 927);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 2, 'house 2 not delivered');

// ---- house 3: barrel, crate, the stall roof, and one more hop to the birdhouse -------
await bot('to', 1004);
await bot('hop', 1018);
await bot('hop', 1037);
await bot('hop', 1064);
await expect((await info()).plat === 'stall', 'did not land on the stall roof');
await bot('to', 1100);
await bot('hop', 1139);
await expect((await info()).carry === 2, 'present 3 was not picked up');
await bot('to', 1655);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 3, 'house 3 not delivered');
await bot('hold', {}, 190);
await snap('5-house-3', null);

// ---- house 4: over the shed and across the rooftops to the chimney ------------------
await bot('to', 2188);
await bot('hop', 2216);
await expect((await info()).plat === 'shed', 'did not land on the shed roof');
await bot('to', 2240);
await bot('hop', 2294, 20);
await snap(null, '4-rooftop-jump');
await bot('land', 2294);
await expect((await info()).plat === 'roof', 'did not land on the house roof');
await bot('to', 2328);
await bot('hop', 2342);
await expect((await info()).carry === 3, 'present 4 was not picked up');
await bot('to', 2380);
await bot('to', 2341);
await bot('drop');
await waitFor('i.dropT < 0');
await expect((await info()).delivered === 4, 'house 4 not delivered');

// ---- house 5: barrel, crates, well roof ---------------------------------------------
await bot('to', 2956);
await bot('hop', 2970);
await bot('hop', 2987);
await bot('hop', 3012);
await bot('to', 3021);
await expect((await info()).carry === 4, 'present 5 was not picked up');
await bot('to', 3181);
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
await expect(again.bells === 0 && (await page.evaluate(() => window.__game.game.bells.every((b) => !b.rung && !b.gold))), 'play again did not reset the bells');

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
  await bot('to', 927);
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
  await bot('to', 776);
  await bot('hop', 793);
  await bot('hop', 818);
  await bot('hop', 826);
  await expect((await info()).carry === 1, 'second present was not picked up');
  await bot('to', 243);
  await bot('drop');
  await expect((await info()).delivered === 5, 'last present not delivered at the first house');
  const far = await waitFor('i.state === "end"', 3000);
  await expect(far.state === 'end', 'a last delivery far from the square never reached the end card');
  await expect(far.x > 3470, 'the fox did not end up at the tree');
  console.log('[bot] any-order run: empty-pawed drop ignored, present accepted at another house, far-away last delivery still ends at the tree');
  const r2 = await page.evaluate(() => window.__bot.bad);
  if (r2.length) await fail('invariants broken in the any-order run: ' + r2.slice(0, 5).join(' | '));

  // ---- bells: a jump from underneath rings one, walking under it does not ---------------
  await page.reload();
  await page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  await installBot();
  await bot('hold', {}, 30);
  await bot('hold', { start: 1 }, 1);
  await bot('hold', {}, 40);
  const bells = await page.evaluate(() => {
    const G = window.__game;
    return G.game.bells.map((b) => ({ x: b.x, top: !!b.top, lip: G.level.groundAt(b.x) - (b.y + 7) }));
  });
  await expect(bells.length >= 12, `only ${bells.length} bells on the street`);
  // every bell on a string hangs above the fox's head (15 px) and inside a full jump (41 px more)
  const outOfReach = bells.filter((b) => !b.top && (b.lip < 18 || b.lip > 50));
  await expect(outOfReach.length === 0, 'bells out of reach or low enough to walk into: ' + JSON.stringify(outOfReach));
  const b1 = bells.find((b) => !b.top && b.lip >= 30);
  await bot('to', b1.x + 24);
  await expect((await info()).bells === 0, 'a bell rang without a jump');
  await bot('to', b1.x);
  await bot('hop', b1.x);
  await expect((await info()).bells === 1, `a jump under the bell at x=${b1.x} did not ring it`);
  await expect(await page.evaluate(() => window.__game.game.bellShow > 0), 'the bell count did not come up');
  await bot('hop', b1.x);
  await expect((await info()).bells === 1, 'the same bell counted twice');
  await bot('hold', {}, 200);
  await expect(await page.evaluate(() => window.__game.game.bellShow <= 0), 'the bell count did not go away again');
  console.log(`[bells] ${bells.length} on the street (${bells.filter((b) => b.top).length} at the top of a pine); walking under one does nothing, a jump rings it once, the count comes up and goes away`);
  const r3 = await page.evaluate(() => window.__bot.bad);
  if (r3.length) await fail('invariants broken in the bells run: ' + r3.slice(0, 5).join(' | '));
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
  const f = (s) => `${s.fps} fps (p95 frame ${s.p95} ms, worst ${s.worst} ms, ${s.late} of ${s.n} frames later than a 60 Hz frame, cpu ${s.cpuAvg} ms avg / ${s.cpuMax} ms max)`;
  fpsLine = `play: ${f(playStats)}\n        finale: ${f(finaleStats.stats)} with ${finaleStats.info.particles} particles alive`;
  // The browser draws in step with the screen, so this is the screen's own rate; say what it is.
  const screenHz = await page.evaluate(() => new Promise((res) => {
    const ts = []; const tick = (t) => { ts.push(t); if (ts.length < 61) requestAnimationFrame(tick); else res(Math.round(60000 / (ts[60] - ts[0]))); };
    requestAnimationFrame(tick);
  }));
  console.log(`[fps] measured in real time at 1920x1080; this screen refreshes at about ${screenHz} Hz, so that is the ceiling`);
  console.log('[fps] ' + fpsLine);
  if (playStats.fps < 59 || finaleStats.stats.fps < 59) await fail(`frame rate below 60: ${fpsLine}`);
  if (playStats.late > 3 || finaleStats.stats.late > 3) await fail(`frames arrived late: ${fpsLine}`);

  // c) The same two moments on a 60 Hz frame clock, which is what a 60 Hz screen gives the
  //    game: one callback every 1/60 s, two simulation steps in each. The clock is a
  //    drift-free timer, so single frames wobble by a millisecond; what counts is that the
  //    average is 60 and that no frame's own work comes near the 16.7 ms it has.
  const p60 = await h.browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p60.on('console', (m) => { if (m.type() === 'error') h.errors.push(m.text()); });
  p60.on('pageerror', (e) => h.errors.push(String(e)));
  await p60.addInitScript(() => {
    const t0 = performance.now(), q = [];
    let n = 0;
    window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
    const tick = () => {
      n++;
      const now = performance.now();
      for (const cb of q.splice(0)) cb(now);
      setTimeout(tick, Math.max(0, t0 + (n + 1) * (1000 / 60) - performance.now()));
    };
    setTimeout(tick, 1000 / 60);
  });
  await p60.goto(h.url);
  await p60.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  await p60.waitForTimeout(400);
  await p60.locator('#game').focus();
  await p60.keyboard.press('Space');
  await p60.waitForTimeout(600);
  await p60.keyboard.down('ArrowRight');
  for (let k = 0; k < 7; k++) { await p60.waitForTimeout(650); await p60.keyboard.down('Space'); await p60.waitForTimeout(160); await p60.keyboard.up('Space'); }
  await p60.keyboard.up('ArrowRight');
  const play60 = await p60.evaluate(() => ({ s: window.__game.stats(), i: window.__game.info() }));
  await p60.reload();
  await p60.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  const fin60 = await p60.evaluate(async () => {
    const G = window.__game, g = G.game;
    G.setManual(true);
    G.advance(30, {}); G.advance(1, { start: 1 }); G.advance(20, {});
    G.skipToFinale();
    let n = 0;
    while ((!g.fin || g.fin.phase !== 'tiers') && n++ < 3000) G.advance(1, {});
    G.setManual(false);
    await new Promise((r) => setTimeout(r, 9000));
    return { s: G.stats(), i: G.info() };
  });
  await p60.close();
  const f60 = (s) => `${s.fps} fps, cpu ${s.cpuAvg} ms avg / ${s.cpuMax} ms max per frame, ${s.cpuLate} of ${s.n} frames over the 16.7 ms budget`;
  console.log(`[fps] on a 60 Hz frame clock: play ${f60(play60.s)}\n        finale ${f60(fin60.s)} with ${fin60.i.particles} particles alive`);
  if (!(play60.i.state === 'play' && play60.i.x > 300)) await fail('the 60 Hz run did not play');
  if (!(fin60.i.starT > 0)) await fail('the 60 Hz finale did not run');
  if (play60.s.fps < 59 || fin60.s.fps < 59) await fail(`below 60 fps on a 60 Hz clock: play ${play60.s.fps}, finale ${fin60.s.fps}`);
  if (play60.s.cpuLate || fin60.s.cpuLate) await fail('a frame took longer than 16.7 ms to compute');
  fpsLine += `\n        60 Hz clock: play ${play60.s.fps} fps, finale ${fin60.s.fps} fps`;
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
