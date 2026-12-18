// Measures how much warmer and brighter the frame gets with each delivery.
//   node tools/warmth.mjs
// Samples the average colour of the sky (top of the frame) and of the open snow (bottom of
// the frame) at the same spot on the street with 0..5 houses lit, and prints them.
import { harness } from './lib.mjs';

const h = await harness({ width: 640, height: 360 });
await h.page.goto(h.url + '?clean=1');
await h.page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
const rows = await h.page.evaluate(() => {
  const G = window.__game, g = G.game;
  G.setManual(true);
  G.advance(30, {}); G.advance(1, { start: 1 }); G.advance(60, {});
  const cv = document.getElementById('game');
  const avg = (x, y, w, hh) => {
    const d = cv.getContext('2d').getImageData(x, y, w, hh).data;
    let r = 0, gg = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4;
    return [Math.round(r / n), Math.round(gg / n), Math.round(b / n)];
  };
  const out = [];
  for (let n = 0; n <= 5; n++) {
    g.warmTarget = n / 5; g.warmth = n / 5;
    G.advance(2, {});
    out.push({ n, sky: avg(0, 0, 320, 40), snow: avg(0, 166, 320, 12) });
  }
  return out;
});
const lum = (c) => Math.round(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]);
for (const r of rows) console.log(`[warmth] ${r.n} lit: sky rgb(${r.sky}) lum ${lum(r.sky)} warm ${r.sky[0] - r.sky[2]} | snow rgb(${r.snow}) lum ${lum(r.snow)} warm ${r.snow[0] - r.snow[2]}`);
await h.bye(h.errors.length ? 1 : 0);
