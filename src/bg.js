// Sky and the parallax layers behind and in front of the street. All of it is painted
// once at load: a dithered dusk gradient, mountains, a pine forest, a far village,
// a back row of trees, and dark foreground silhouettes that pass in front of the camera.
import { P, mix } from './pal.js';
import { Pix, rng, bayer, band, clamp, lerp, mk } from './pix.js';
import { VW, VH, W, GY } from './level.js';
import { paintPine, PINE_BACK, tint } from './art.js';

const SKY = [P.sky0, P.sky1, P.sky2, P.sky3, P.sky4, P.sky5, P.sky6, P.sky7, P.sky8, P.sky9];
const tri = (x) => 1 - Math.abs(((x % 1) + 1) % 1 * 2 - 1);

function paintSky(stops) {
  const px = new Pix(VW, VH);
  for (let y = 0; y < VH; y++) {
    let k = 0;
    while (k < stops.length - 2 && y >= stops[k + 1][0]) k++;
    const [y0, i0] = stops[k], [y1, i1] = stops[k + 1];
    const f = clamp((y - y0) / (y1 - y0), 0, 1);
    // flat bands with a narrow dithered seam between them
    const t = clamp((f - 0.28) / 0.44, 0, 1);
    for (let x = 0; x < VW; x++) {
      const idx = t > bayer(x, y) ? i1 : i0;
      px.set(x, y, SKY[Math.min(SKY.length - 1, idx)]);
    }
  }
  return px;
}

function paintMoon(px, cx, cy, r, inner = P.sky4, outer = P.sky3) {
  // faint halo rings, dithered
  for (let y = cy - r - 9; y <= cy + r + 9; y++)
    for (let x = cx - r - 9; x <= cx + r + 9; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r && d < r + 8) {
        const a = 1 - (d - r) / 8;
        if (a * 0.6 > bayer(x, y)) px.set(x, y, d < r + 3 ? inner : outer);
      }
    }
  px.disc(cx, cy, r, '#fff3df');
  px.disc(cx - 1, cy - 1, r - 1.6, '#fffaf0');
  px.set(cx + 2, cy + 1, P.snowPink); px.set(cx + 3, cy + 1, P.snowPink); px.set(cx + 2, cy + 2, P.snowPink);
  px.set(cx - 3, cy + 3, P.snowPink); px.set(cx - 2, cy - 3, P.snowPink); px.set(cx + 1, cy - 2, P.snowPink);
  // soft terminator on the lower right
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy), e = Math.hypot(x - cx + 2.5, y - cy + 2.5);
      if (d <= r && e > r + 0.8) px.set(x, y, '#f1d8d6');
    }
}

function paintClouds() {
  const w = VW * 2, px = new Pix(w, 90);
  const r = rng(31);
  const bands = [[40, 22, 46, 5, 3], [150, 34, 60, 6, 4], [270, 28, 38, 4, 3], [390, 44, 70, 6, 5], [520, 26, 52, 5, 3], [600, 52, 44, 4, 6]];
  for (const [cx, cy, hw, hh, tone] of bands) {
    const body = SKY[tone], lit = SKY[Math.min(9, tone + 2)], top = SKY[Math.max(0, tone - 1)];
    for (let k = 0; k < 7; k++) {
      const ox = (r() - 0.5) * hw * 1.5, rw = hw * (0.3 + r() * 0.4), rh = hh * (0.5 + r() * 0.5);
      px.ellipse(cx + ox, cy - r() * 2, rw, rh, body);
    }
    for (let x = cx - hw * 1.4; x < cx + hw * 1.4; x++) {
      let first = -1, last = -1;
      for (let y = cy - hh * 2; y < cy + hh * 2; y++) if (px.has(x, y)) { if (first < 0) first = y; last = y; }
      if (first < 0) continue;
      // flat warm underside, cooler crown
      px.set(x, last, lit);
      if (last - first > 2) px.set(x, last - 1, bayer(x, last) < 0.5 ? lit : body);
      px.set(x, first, top);
    }
  }
  return px.toCanvas();
}

function paintMountains(width) {
  const px = new Pix(width, VH);
  // broad shapes decide which way a face looks; the small term only roughens the skyline
  const hs = (x) => 30 * tri(x / 168 + 0.12) + 16 * tri(x / 71 + 0.55);
  const h = (x) => hs(x) + 5 * tri(x / 29 + 0.3);
  const base = 96;
  for (let x = 0; x < width; x++) {
    const top = Math.round(base - h(x));
    for (let y = top; y < 140; y++) {
      const d = y - top;
      // ridges lean as they come down the mountain, so faces are wedges and not stripes
      const xs = x - d * 0.55 + 2.5 * tri(y / 7 + x / 90);
      const facingLight = hs(xs + 3) < hs(xs - 3); // slope falls away to the right: catches the afterglow
      let c = facingLight ? P.mtnFar : P.mtnFarSh;
      // snow fields near the summits, brighter on the lit faces
      const snowLine = clamp((h(x) - 10) * 0.42, 0, 15) + 3 * tri(x / 13);
      if (d < snowLine) c = facingLight ? P.mtnFarLit : (d < snowLine * 0.5 ? '#b89ac6' : P.mtnFar);
      if (d === 0) c = facingLight ? '#f0c3cf' : P.mtnFarLit;
      // haze swallowing the foothills
      const hz = clamp((y - 100) / 34, 0, 1);
      if (band(hz, x, y)) c = band(hz - 0.42, x + 2, y + 1) ? P.sky7 : P.sky6;
      px.set(x, y, c);
    }
  }
  return px.toCanvas();
}

function paintForest(width) {
  const px = new Pix(width, VH);
  const r = rng(12);
  const h = (x) => 13 * tri(x / 230 + 0.4) + 7 * tri(x / 97 + 0.8) + 3 * tri(x / 43);
  const base = 119;
  // canopy silhouette: packed conifer tips
  const tip = new Float32Array(width);
  for (let x = 0; x < width; x++) tip[x] = base - h(x);
  let x = 0;
  while (x < width) {
    const tw = 3 + Math.floor(r() * 4), th = 4 + r() * 7;
    for (let i = 0; i < tw; i++) {
      if (x + i >= width) break;
      const f = 1 - Math.abs(i - (tw - 1) / 2) / (tw / 2);
      tip[x + i] -= th * f;
    }
    x += tw - 1;
  }
  for (let xx = 0; xx < width; xx++) {
    const top = Math.round(tip[xx]);
    for (let y = top; y < 150; y++) {
      const d = y - top;
      let c = d < 3 ? P.forestFar : P.forestFar2;
      if (d < 2 && bayer(xx, y) < 0.3) c = '#7477b8';
      const hz = clamp((y - 122) / 26, 0, 1);
      if (band(hz, xx, y)) c = '#8c79b6';
      px.set(xx, y, c);
    }
  }
  return px.toCanvas();
}

function paintVillage(width) {
  const px = new Pix(width, VH);
  const r = rng(808);
  const top = (x) => Math.round(134 - 7 * tri(x / 310 + 0.2) - 3 * Math.sin(x / 41) - 2 * Math.sin(x / 17 + 2));
  for (let x = 0; x < width; x++) {
    const t = top(x);
    for (let y = t; y < VH; y++) {
      const d = y - t;
      let c = P.hillSnow;
      if (d === 0) c = P.hillSnowLit;
      else if (d < 3 && bayer(x, y) < 0.4) c = P.hillSnowLit;
      else if (d > 6 && band(clamp((d - 6) / 12, 0, 1), x, y)) c = P.hillSnowSh;
      px.set(x, y, c);
    }
  }
  const windows = [];
  const hazy = (c, a = 0.42) => mix(c, P.hillSnowSh, a);
  const tinyHouse = (hx, bw, bh, wall, roofC) => {
    const by = top(hx + bw / 2) + 2;
    px.rect(hx, by - bh, bw, bh, hazy(wall));
    px.rect(hx + bw - 2, by - bh, 2, bh, hazy(wall, 0.6));
    const rh = Math.round(bw * 0.42);
    for (let k = 0; k < rh; k++) {
      const half = Math.round((bw / 2 + 1) * ((k + 1) / rh));
      px.rect(Math.round(hx + bw / 2 - half), by - bh - rh + k, half * 2, 1, k < rh * 0.55 ? P.hillSnowLit : hazy(roofC, 0.3));
    }
    px.rect(hx - 1, by - bh - 1, bw + 2, 1, P.hillSnowLit);
    const n = bw > 10 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const wx = hx + 2 + i * Math.floor((bw - 4) / Math.max(1, n - 1 || 1)) - (n === 1 ? -Math.floor(bw / 2) + 3 : 0);
      px.rect(wx, by - bh + 2, 2, 3, P.backPine2);
      windows.push({ x: wx, y: by - bh + 2, w: 2, h: 3, order: r() });
    }
    if (r() < 0.6) { px.rect(hx + 2, by - bh - rh - 2, 2, 4, hazy(P.brick2)); px.rect(hx + 2, by - bh - rh - 3, 2, 1, P.hillSnowLit); }
  };
  let x = 18;
  let churchDone = false;
  while (x < width - 30) {
    const kind = r();
    if (!churchDone && x > width * 0.42) {
      // the church
      const by = top(x + 8) + 2;
      px.rect(x, by - 13, 17, 13, hazy(P.cream2)); px.rect(x + 15, by - 13, 2, 13, hazy(P.cream3, 0.5));
      for (let k = 0; k < 6; k++) px.rect(x - 1 + k, by - 19 + k, 19 - k * 2 < 0 ? 0 : 19 - k * 2, 1, 0);
      for (let k = 0; k < 6; k++) { const half = Math.round(9.5 * ((k + 1) / 6)); px.rect(Math.round(x + 8.5 - half), by - 19 + k, half * 2, 1, k < 4 ? P.hillSnowLit : hazy(P.plum2, 0.3)); }
      px.rect(x - 7, by - 24, 7, 24, hazy(P.cream2)); px.rect(x - 2, by - 24, 2, 24, hazy(P.cream3, 0.5));
      for (let k = 0; k < 10; k++) { const half = Math.max(0.5, 4.2 * ((k + 1) / 10)); px.rect(Math.round(x - 3.5 - half), by - 34 + k, Math.max(1, Math.round(half * 2)), 1, k < 7 ? P.hillSnowLit : hazy(P.plum2, 0.3)); }
      px.rect(x - 4, by - 37, 1, 3, hazy(P.gold2, 0.2)); px.rect(x - 5, by - 36, 3, 1, hazy(P.gold2, 0.2));
      px.rect(x - 5, by - 20, 3, 4, P.backPine2); windows.push({ x: x - 5, y: by - 20, w: 3, h: 4, order: 0.05 });
      for (const wx of [x + 3, x + 8, x + 12]) { px.rect(wx, by - 9, 2, 5, P.backPine2); windows.push({ x: wx, y: by - 9, w: 2, h: 5, order: r() * 0.5 }); }
      churchDone = true;
      x += 44;
      continue;
    }
    if (kind < 0.62) {
      const bw = 9 + Math.floor(r() * 6);
      tinyHouse(x, bw, 6 + Math.floor(r() * 3), [P.cream2, P.brick1, P.sage1, P.rose2, P.must1][Math.floor(r() * 5)], [P.plum2, P.teal2, P.brick2][Math.floor(r() * 3)]);
      x += bw + 6 + Math.floor(r() * 26);
    } else {
      const ph = 10 + Math.floor(r() * 12);
      const by = top(x) + 2;
      const pal = { d: mix(P.backPine3, P.hillSnowSh, 0.3), m: mix(P.backPine2, P.hillSnowSh, 0.3), l: mix(P.backPine, P.hillSnowSh, 0.3), h: mix(P.backPine, P.hillSnowSh, 0.3), t: P.backPine3, td: P.backPine3, s0: P.hillSnowLit, s1: P.hillSnow, s2: P.hillSnowSh };
      paintPine(px, x, by, ph, Math.round(ph * 0.6), pal, r, 0.5);
      x += 7 + Math.floor(r() * 16);
    }
  }
  return { canvas: px.toCanvas(), windows };
}

function paintBackPines(width) {
  const px = new Pix(width, VH);
  const r = rng(555);
  // low bank of snow the trees stand in
  const bank = (x) => Math.round(146 - 3 * Math.sin(x / 61) - 2 * Math.sin(x / 23 + 1));
  let x = -6;
  const trees = [];
  while (x < width + 10) {
    const big = r() < 0.4;
    const h = big ? 44 + Math.floor(r() * 22) : 22 + Math.floor(r() * 16);
    trees.push([x, h]);
    x += big ? 20 + Math.floor(r() * 34) : 12 + Math.floor(r() * 26);
    if (r() < 0.18) x += 40 + Math.floor(r() * 50);
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [tx, h] of trees) paintPine(px, tx, bank(tx) + 3, h, Math.round(h * 0.56), PINE_BACK, r, 0.55);
  for (let xx = 0; xx < width; xx++) {
    const t = bank(xx);
    for (let y = t; y < VH; y++) {
      const d = y - t;
      px.set(xx, y, d === 0 ? P.hillSnowLit : d < 4 ? (bayer(xx, y) < 0.5 ? P.hillSnowLit : P.snow2) : P.snow2);
    }
  }
  return px.toCanvas();
}

/**
 * One frond of a fir bough: a feather of dark needles that swells a third of the way along
 * and tapers to a point, leaning toward its tip, with lumps of snow lying on top.
 */
function frond(px, x0, y0, dir, L, drop, wid, r) {
  // snow: lens-shaped lumps with bare needles between them
  const lump = new Array(L + 1).fill(0);
  for (let i = 3; i < L - 3;) {
    const len = 5 + Math.floor(r() * 5), peak = 2 + Math.floor(r() * 2);
    for (let q = 0; q < len && i + q < L - 2; q++) lump[i + q] = Math.max(1, Math.round(peak * Math.sin(((q + 0.5) / len) * Math.PI)));
    i += len + 2 + Math.floor(r() * 3);
  }
  for (let i = 0; i <= L; i++) {
    const u = i / L;
    const y = Math.round(y0 + drop * u + Math.sin(u * Math.PI) * 2); // sagging a little under the snow
    const env = u < 0.3 ? 0.75 + 0.25 * (u / 0.3) : Math.pow(1 - (u - 0.3) / 0.7, 0.8);
    const below = Math.round(wid * env * [1, 0.76, 0.9][i % 3]);
    const above = Math.round(wid * 0.4 * env);
    for (let j = -above; j <= below; j++) {
      if (j === below && below > 1 && (i & 1)) continue; // needle tips
      let c = P.ink;
      if (j > 0 && j < below - 1 && (i * 3 + j * 5) % 7 === 0) c = P.fg0; // needles catching a little light
      px.set(x0 + dir * (i + Math.round(j * 0.4)), y + j, c);
    }
    const sn = env > 0.12 ? lump[i] : 0;
    for (let k = 0; k < sn; k++) px.set(x0 + dir * (i + Math.round(-above * 0.4)), y - above - k, k === sn - 1 ? P.fgSnow2 : P.fgSnow);
  }
}

function paintForeground(width, keepClear) {
  const px = new Pix(width, VH);
  const r = rng(2024);
  const clear = (x) => keepClear.some(([a, b]) => x > a && x < b);
  // Fir boughs reaching down into the top of the frame. Each is rooted above the frame, so its
  // thick end is never on screen, and it never hangs low enough to cross the moon.
  for (let bx = 520; bx < width - 200; bx += 430 + Math.floor(r() * 260)) {
    if (clear(bx)) continue;
    const dir = r() < 0.5 ? 1 : -1;
    frond(px, bx, -5, dir, 30 + Math.floor(r() * 8), 19, 6, r);    // behind: shorter and steeper
    frond(px, bx, -5, -dir, 22 + Math.floor(r() * 8), 16, 5, r);   // a small one reaching the other way
    frond(px, bx, -5, dir, 50 + Math.floor(r() * 14), 17, 7, r);   // the long one in front
  }
  // fence posts with a rail, close to the lens
  for (let fx = 430; fx < width - 300; fx += 360 + Math.floor(r() * 300)) {
    if (clear(fx)) continue;
    const n = 2 + Math.floor(r() * 2);
    const base = 180, hgt = 20 + Math.floor(r() * 4); // never taller than the snow line: posts must not cover the fox
    px.rect(fx - 6, base - hgt + 8, n * 26, 3, P.fg1); px.rect(fx - 6, base - hgt + 10, n * 26, 1, P.fg0);
    for (let i = 0; i < n * 26; i++) if (r() < 0.7) px.set(fx - 6 + i, base - hgt + 7, P.fgSnow);
    for (let k = 0; k < n; k++) {
      const pxx = fx + k * 26, ph = hgt + (k % 2) * 3;
      px.rect(pxx, base - ph, 6, ph, P.fg0); px.rect(pxx, base - ph, 2, ph, P.fg1); px.rect(pxx + 1, base - ph, 1, ph, P.fg2);
      px.rect(pxx - 1, base - ph - 2, 8, 2, P.fgSnow2); px.rect(pxx, base - ph - 3, 6, 1, P.fgSnow2); px.rect(pxx - 1, base - ph, 8, 1, P.fgSnow);
    }
  }
  // rolling bank of shadowed snow along the bottom edge
  const top = (x) => Math.round(172 - 4 * Math.sin(x / 67) - 3 * Math.sin(x / 29 + 1) - 2 * Math.sin(x / 11 + 2));
  for (let x = 0; x < width; x++) {
    const t = top(x);
    for (let y = t; y < VH; y++) {
      const d = y - t;
      let c = P.fgSnow;
      if (d === 0) c = P.fgSnow2;
      else if (d < 3 && bayer(x, y) < 0.35) c = P.fgSnow2;
      else if (d > 3 && band(clamp((d - 3) / 7, 0, 1), x, y)) c = P.fgSnow3;
      px.set(x, y, c);
    }
  }
  // dry grass poking through
  for (let gx = 60; gx < width; gx += 70 + Math.floor(r() * 150)) {
    if (clear(gx)) continue;
    for (let k = 0; k < 5; k++) {
      const x0 = gx + k * 2, t = top(x0), len = 5 + Math.floor(r() * 7), lean = (r() - 0.5) * 5;
      px.line(x0, t + 1, x0 + lean, t - len, P.fg1);
    }
  }
  return px.toCanvas();
}

export function buildBackground() {
  const stops = [[0, 0], [16, 1], [32, 2], [46, 3], [58, 4], [68, 5], [78, 6], [89, 7], [101, 8], [115, 9], [VH, 9]];
  const warmStops = [[0, 2], [14, 3], [27, 4], [39, 5], [50, 6], [61, 7], [74, 8], [90, 9], [VH, 9]];
  const sky = paintSky(stops), skyWarm = paintSky(warmStops);
  const moon = { x: 291, y: 23, r: 7 };
  paintMoon(sky, moon.x, moon.y, moon.r); paintMoon(skyWarm, moon.x, moon.y, moon.r, P.sky6, P.sky5);
  const rs = rng(99);
  const stars = [];
  while (stars.length < 52) {
    const x = Math.floor(rs() * VW), y = Math.floor(rs() * rs() * 74);
    if (Math.hypot(x - moon.x, y - moon.y) < 18) continue;
    stars.push({ x, y, ph: rs() * 6.28, sp: 0.6 + rs() * 2.2, big: rs() < 0.16, a: 0.45 + rs() * 0.55 });
  }
  const span = W - VW;
  const village = paintVillage(Math.ceil(VW + span * 0.26) + 4);
  // foreground is kept clear over the title view and the finale so nothing hides the fox there
  const fgF = 1.55;
  const fg = paintForeground(Math.ceil(VW + span * fgF) + 4, [[0, 420], [(W - 492) * fgF, (W - 492) * fgF + 900]]);
  return {
    sky: sky.toCanvas(), skyWarm: skyWarm.toCanvas(), moon, stars,
    clouds: paintClouds(),
    mountains: { canvas: paintMountains(Math.ceil(VW + span * 0.05) + 4), f: 0.05 },
    forest: { canvas: paintForest(Math.ceil(VW + span * 0.12) + 4), f: 0.12 },
    village: { canvas: village.canvas, windows: village.windows, f: 0.26 },
    backPines: { canvas: paintBackPines(Math.ceil(VW + span * 0.55) + 4), f: 0.55 },
    fg: { canvas: fg, f: fgF },
  };
}

export { tint, mk };
