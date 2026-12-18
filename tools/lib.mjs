// Shared headless harness: a Vite dev server plus Chromium on the discrete GPU.
// Teardown is installed before anything can throw, so no server or browser is ever
// left running, and the run fails loudly if it lands on a software rasteriser.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function harness({ width = 1280, height = 720, built = false, noServer = false } = {}) {
  const allowSoftware = process.argv.includes('--allow-software');
  let server = null, browser = null;
  const bye = async (code = 0, why) => {
    if (why) console.error('[teardown]', why);
    try { await browser?.close(); } catch { /* already gone */ }
    try { await server?.close(); } catch { /* already gone */ }
    try { server?.httpServer?.close(); } catch { /* already gone */ }
    process.exit(code);
  };
  process.on('SIGINT', () => bye(130, 'interrupted'));
  process.on('SIGTERM', () => bye(143, 'terminated'));
  process.on('uncaughtException', (e) => bye(1, e));
  process.on('unhandledRejection', (e) => bye(1, e));

  let url;
  if (noServer) {
    url = null;
  } else if (built) {
    server = await preview({ root: ROOT, logLevel: 'error', preview: { port: 4319, strictPort: false } });
    url = server.resolvedUrls.local[0];
  } else {
    server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5319, strictPort: false } });
    await server.listen();
    url = server.resolvedUrls.local[0];
  }

  const launch = (extra) => chromium.launch({
    headless: true,
    ...extra,
    args: [
      '--use-angle=d3d11',
      '--use-gl=angle',
      '--enable-gpu',
      '--enable-gpu-rasterization',
      '--ignore-gpu-blocklist',
      '--force_high_performance_gpu',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  // Prefer the installed Chrome (no download needed); fall back to Playwright's own build.
  try { browser = await launch({ channel: 'chrome' }); } catch { browser = await launch({}); }
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('about:blank');
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    return { renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown' };
  });
  console.log('[gpu]', gpu.renderer);
  if (!allowSoftware && /swiftshader|llvmpipe|software|basic render|unknown/i.test(gpu.renderer)) {
    await bye(1, `CPU rasteriser: ${gpu.renderer}`);
  }
  return { page, url, errors, bye, browser, gpu };
}

/**
 * Plays an input script against the page, deterministically.
 * Steps are joined with ";":
 *   keys:frames      hold keys (joined with +; "none" = nothing) for that many 1/60 s frames
 *   to:243           run along to world x=243 and let go
 *   warp:2300        test hook: drop the fox onto the street at world x
 *   wait:<expr>      advance until a JS expression over the info object `i` is true
 *   finale:1         test hook: skip straight to the last delivery
 *   shot:name.png    calls onShot(name) so the caller can save a frame
 * Returns the last info object.
 */
export async function runScript(page, script, onShot) {
  let info = null;
  for (const step of script.split(';').map((s) => s.trim()).filter(Boolean)) {
    const at = step.indexOf(':');
    const k = at < 0 ? step : step.slice(0, at), v = at < 0 ? '1' : step.slice(at + 1);
    if (k === 'shot') { if (onShot) await onShot(v); continue; }
    if (k === 'finale') { await page.evaluate(() => window.__game.skipToFinale()); continue; }
    if (k === 'warp') {
      // test hook: put the fox down somewhere along the street (it lands on the snow there)
      info = await page.evaluate((x) => {
        const G = window.__game, g = G.game;
        g.fox.x = x; g.fox.y = 100; g.fox.vx = 0; g.fox.vy = 0;
        g.cam.x = Math.max(0, x - 160);
        return G.advance(90, {});
      }, Number(v));
      continue;
    }
    if (k === 'to') {
      info = await page.evaluate((x) => {
        const G = window.__game;
        let i = G.info(), n = 0;
        while (Math.abs(i.x - x) > 2 && n++ < 900) i = G.advance(1, i.x < x ? { right: 1 } : { left: 1 });
        n = 0;
        while ((Math.abs(i.vx) > 1 || !i.onGround) && n++ < 120) i = G.advance(1, {});
        return i;
      }, Number(v));
      continue;
    }
    if (k === 'wait') {
      info = await page.evaluate((src) => {
        const G = window.__game, fn = new Function('i', `return ${src}`);
        let i = G.info(), n = 0;
        while (!fn(i) && n++ < 6000) i = G.advance(1, {});
        return i;
      }, v);
      continue;
    }
    const keys = {};
    for (const key of k.split('+')) if (key !== 'none') keys[key] = true;
    info = await page.evaluate(([n, ks]) => window.__game.advance(n, ks), [Number(v), keys]);
  }
  return info;
}

/**
 * The bot: lives in the page and plays through the same inputs a player has (left, right,
 * jump, drop), one 1/60 s frame at a time. On every frame it checks that the fox is a real
 * number, not under the snow and not outside the street.
 */
export const installBot = (page) => page.evaluate(() => {
  const G = window.__game;
  G.setManual(true);
  const bot = {
    frames: 0, bad: [], log: [],
    step(keys = {}) {
      const i = G.advance(1, keys);
      this.frames++;
      if (!Number.isFinite(i.x) || !Number.isFinite(i.y)) this.bad.push(`NaN at frame ${this.frames}`);
      if (i.y > i.ground + 0.6) this.bad.push(`under ground at x=${i.x} y=${i.y} ground=${i.ground}`);
      if (i.x < G.level.minX - 0.5 || i.x > G.level.maxX + 0.5) this.bad.push(`outside street at x=${i.x}`);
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
