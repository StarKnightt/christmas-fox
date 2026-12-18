// Particles, falling snow and light sprites.
import { P, rgba } from './pal.js';
import { Pix, mk, rng, glowCanvas, bayer, clamp } from './pix.js';
import { VW, VH } from './level.js';

const discCache = new Map();
function disc(r, color) {
  const key = r + color;
  let c = discCache.get(key);
  if (!c) {
    const s = Math.ceil(r * 2) + 1;
    const px = new Pix(s, s);
    px.disc((s - 1) / 2, (s - 1) / 2, r, color);
    c = px.toCanvas(); discCache.set(key, c);
  }
  return c;
}

const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];
const heartCache = new Map();
function heart(color) {
  let c = heartCache.get(color);
  if (!c) { const px = new Pix(7, 7); px.sprite(HEART, { '#': color }, 1, 1); px.set(2, 2, P.snow0); px.outline(P.snow0); c = px.toCanvas(); heartCache.set(color, c); }
  return c;
}

export class Particles {
  constructor() { this.list = []; this.wind = 0; }
  clear() { this.list.length = 0; }
  add(p) { p.age = 0; if (this.list.length < 900) this.list.push(p); return p; }

  puff(x, y, n, power = 1, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / Math.max(1, n - 1)) * Math.PI + (Math.random() - 0.5) * 0.5;
      const sp = (14 + Math.random() * 26) * power;
      this.add({ k: 'puff', x: x + (Math.random() - 0.5) * 4, y: y - 1, vx: Math.cos(a) * sp + dir * 14, vy: Math.sin(a) * sp * 0.55 - 6, life: 0.28 + Math.random() * 0.24, r: 1 + Math.random() * 1.6 * power });
    }
  }
  kick(x, y, dir) {
    for (let i = 0; i < 2; i++) this.add({ k: 'bit', x, y: y - 1, vx: -dir * (10 + Math.random() * 24), vy: -18 - Math.random() * 26, life: 0.3 + Math.random() * 0.15 });
  }
  sparkle(x, y, color, life = 0.5, vx = 0, vy = 0) {
    this.add({ k: 'spark', x, y, vx, vy, life, color, g: 0 });
  }
  /** A single fading pixel: rocket tails and other fine dust. */
  dot(x, y, color, life = 0.3, vx = 0, vy = 0) {
    this.add({ k: 'dot', x, y, vx, vy, life, color });
  }
  burst(x, y, n, colors, speed = 60) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3, sp = speed * (0.45 + Math.random() * 0.75);
      this.add({ k: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.9 + Math.random() * 0.9, color: colors[i % colors.length], g: 26, drag: 2.2, tw: Math.random() * 6 });
    }
  }
  /** A firework: an even ring of sparks that fly out, hang and fall, each trailing a short tail. */
  ring(x, y, n, colors, speed = 60, fat = false) {
    const off = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2, sp = speed * (0.93 + Math.random() * 0.14);
      this.add({ k: 'fw', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 + Math.random() * 0.5, color: colors[i % colors.length], g: 24, drag: 2.5, tw: Math.random() * 6, fat });
    }
  }
  smoke(x, y, rich) {
    this.add({ k: 'smoke', x: x + (Math.random() - 0.5) * 3, y, vx: (Math.random() - 0.5) * 3, vy: -9 - Math.random() * 6, life: 2.4 + Math.random() * 1.4, r: 1.2, rich });
  }
  ember(x, y) {
    this.add({ k: 'ember', x: x + (Math.random() - 0.5) * 4, y, vx: (Math.random() - 0.5) * 8, vy: -16 - Math.random() * 14, life: 1.1 + Math.random() * 1.2, ph: Math.random() * 6 });
  }
  heart(x, y, color) {
    this.add({ k: 'heart', x, y, vx: (Math.random() - 0.5) * 6, vy: -13 - Math.random() * 5, life: 1.5, color, ph: Math.random() * 6 });
  }

  update(dt, wind) {
    this.wind = wind;
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.age += dt;
      if (p.age >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
      switch (p.k) {
        case 'puff': p.vx *= 1 - 3.5 * dt; p.vy = p.vy * (1 - 3 * dt) - 8 * dt; break;
        case 'bit': p.vy += 220 * dt; break;
        case 'fw':
        case 'star': p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * dt) + p.g * dt; break;
        case 'smoke': p.vx += (wind * 9 - p.vx) * 0.8 * dt; p.vy *= 1 - 0.25 * dt; break;
        case 'ember': p.vx += (wind * 14 - p.vx) * dt + Math.sin(p.age * 9 + p.ph) * 22 * dt; p.vy *= 1 - 0.5 * dt; break;
        case 'heart': p.vx = Math.sin(p.age * 5 + p.ph) * 7; break;
        case 'spark': p.vy += (p.g || 0) * dt; break;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  /** layer: 'back' (smoke, embers: behind the fox) or 'front'. ox: add back when the context is already scrolled. */
  draw(g, camX, layer, ox = 0) {
    for (const p of this.list) {
      const back = p.k === 'smoke' || p.k === 'ember';
      if ((layer === 'back') !== back) continue;
      const sx = Math.round(p.x - camX), y = Math.round(p.y);
      if (sx < -12 || sx > VW + 12) continue;
      const x = sx + ox;
      const t = p.age / p.life;
      switch (p.k) {
        case 'puff': {
          const r = Math.max(0.5, p.r * (1 - t * 0.7));
          const c = disc(Math.round(r * 2) / 2, t > 0.6 ? P.snow2 : P.snow0);
          g.globalAlpha = t > 0.7 ? 0.6 : 1;
          g.drawImage(c, x - (c.width >> 1), y - (c.height >> 1));
          g.globalAlpha = 1;
          break;
        }
        case 'bit': g.fillStyle = t > 0.6 ? P.snow2 : P.snow0; g.fillRect(x, y, 1, 1); break;
        case 'fw': {
          // a bright head with a tail one step behind; late in its life it flickers out
          if (t > 0.72 && Math.sin(p.age * 44 + p.tw) < 0) break;
          g.globalAlpha = t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1;
          const tx = Math.round(p.x - p.vx * 0.05 - camX) + ox, ty = Math.round(p.y - p.vy * 0.05);
          g.fillStyle = p.color;
          if (tx !== x || ty !== y) g.fillRect(tx, ty, 1, 1);
          g.fillStyle = t < 0.3 ? P.snow0 : p.color; g.fillRect(x, y, 1, 1);
          if (p.fat && t < 0.5) { g.fillStyle = p.color; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = t < 0.3 ? P.snow0 : p.color; g.fillRect(x, y, 1, 1); }
          if (t < 0.12) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
          g.globalAlpha = 1;
          break;
        }
        case 'dot': g.globalAlpha = 1 - t; g.fillStyle = p.color; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; break;
        case 'smoke': {
          const r = 1.2 + t * 3.2;
          const c = disc(Math.round(r * 2) / 2, p.rich ? '#d9cfe6' : '#bdb8de');
          g.globalAlpha = (p.rich ? 0.5 : 0.36) * (t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88);
          g.drawImage(c, x - (c.width >> 1), y - (c.height >> 1));
          g.globalAlpha = 1;
          break;
        }
        case 'ember': {
          g.globalAlpha = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;
          g.fillStyle = t < 0.3 ? P.lit1 : t < 0.65 ? P.lit3 : P.lit4;
          g.fillRect(x, y, 1, 1);
          g.globalAlpha = 1;
          break;
        }
        case 'heart': {
          g.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
          g.drawImage(heart(p.color), x - 3, y - 3);
          g.globalAlpha = 1;
          break;
        }
        case 'spark':
        case 'star': {
          const tw = p.k === 'star' ? 0.5 + 0.5 * Math.sin(p.age * 18 + p.tw) : Math.sin(t * Math.PI);
          const s = p.k === 'star' ? (t > 0.75 ? 0 : tw > 0.6 ? 2 : 1) : tw > 0.8 ? 2 : tw > 0.35 ? 1 : 0;
          drawSparkle(g, x, y, s, p.color, t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1);
          break;
        }
      }
    }
  }
}

/** Four-point twinkle. size 0: a pixel, 1: a small plus, 2: a long-armed star. */
export function drawSparkle(g, x, y, size, color, alpha = 1) {
  g.globalAlpha = alpha;
  g.fillStyle = color;
  if (size <= 0) g.fillRect(x, y, 1, 1);
  else if (size === 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  else { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); g.fillStyle = P.snow0; g.fillRect(x, y, 1, 1); }
  if (size >= 1) { g.fillStyle = P.snow0; g.fillRect(x, y, 1, 1); }
  g.globalAlpha = 1;
}

/** Three depths of falling snow. Each layer scrolls with its own parallax and wraps. */
export class Snowfall {
  constructor() {
    const r = rng(1225);
    const mkLayer = (n, f, vy, size, color, sway) => {
      const fl = [];
      for (let i = 0; i < n; i++) fl.push({ x: r() * (VW + 40), y: r() * (VH + 20), vy: vy * (0.7 + r() * 0.6), ph: r() * 6.28, sw: sway * (0.5 + r()), s: size, tw: r() });
      return { fl, f, color, size };
    };
    this.layers = [
      mkLayer(70, 0.35, 9, 1, P.snow3, 3),
      mkLayer(60, 0.8, 17, 1, P.snow1, 6),
      mkLayer(16, 1.45, 31, 2, P.snow0, 10),
    ];
    this.t = 0;
  }
  update(dt, wind) {
    this.t += dt;
    for (const L of this.layers)
      for (const f of L.fl) {
        f.y += f.vy * dt;
        f.x += (wind * 16 * (0.4 + L.f) + Math.sin(this.t * 1.3 + f.ph) * f.sw) * dt;
        if (f.y > VH + 4) { f.y = -4; f.x = Math.random() * (VW + 40); }
      }
  }
  /** cones: [{ x, y0, y1 }] in screen space; flakes falling through a lamp's light catch it. */
  draw(g, i, camX, glitter, cones) {
    const L = this.layers[i];
    const span = VW + 40;
    for (const f of L.fl) {
      let x = (f.x - camX * L.f) % span;
      if (x < 0) x += span;
      x = Math.round(x - 20);
      const y = Math.round(f.y);
      if (glitter > 0 && f.tw < glitter * 0.5 && Math.sin(this.t * 7 + f.ph * 3) > 0.55) {
        drawSparkle(g, x, y, i === 0 ? 0 : 1, f.tw < 0.12 ? P.gold0 : P.snow0);
        continue;
      }
      if (cones) {
        let inLight = false;
        for (const c of cones) if (y > c.y0 && y < c.y1 && Math.abs(x - c.x) < 3 + (y - c.y0) * 0.5) { inLight = true; break; }
        if (inLight) { g.fillStyle = P.lit0; g.fillRect(x, y, 1, 1); g.fillStyle = P.lit2; g.fillRect(x, y + 1, 1, 1); continue; }
      }
      g.fillStyle = L.color;
      if (L.size === 2) { g.fillRect(x, y, 2, 2); if (f.tw < 0.4) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y - 1, 1, 1); } }
      else g.fillRect(x, y, 1, 1);
    }
  }
}

/** Dithered wedge of warm light, for door spill, window shafts and lamp cones. */
function wedge(w0, w1, h, skew, peak) {
  const W2 = Math.max(w0, w1) + Math.abs(skew) + 2;
  const [c, g] = mk(W2, h);
  const img = g.createImageData(W2, h);
  const x0 = skew < 0 ? -skew : 0;
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    const half = (w0 + (w1 - w0) * t) / 2, cx = x0 + Math.max(w0, w1) / 2 + skew * t;
    for (let x = 0; x < W2; x++) {
      const d = Math.abs(x + 0.5 - cx) / half;
      if (d >= 1) continue;
      let a = peak * (1 - t * 0.75) * (1 - d * d);
      const q = a * 5, lo = Math.floor(q);
      a = (lo + (q - lo > bayer(x, y) ? 1 : 0)) / 5;
      const i = (y * W2 + x) * 4;
      img.data[i] = 255; img.data[i + 1] = 196; img.data[i + 2] = 104; img.data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return { c, ox: x0 + Math.max(w0, w1) / 2 };
}

/**
 * A halo painted in rings of warm colour and drawn normally, not added: light added to a
 * blue dusk only turns it pale, while rings of gold and amber keep it warm.
 * stops: [radius 0..1, opacity, colour], inside to outside.
 */
function halo(r, stops, steps = 5) {
  const size = r * 2;
  const [c, g] = mk(size, size);
  const img = g.createImageData(size, size);
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const st = stops.map(([d, a, col]) => [d, a, rgb(col)]);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d >= 1) continue;
      let k = 0;
      while (k < st.length - 2 && d > st[k + 1][0]) k++;
      const [d0, a0, c0] = st[k], [d1, a1, c1] = st[k + 1];
      const u = clamp((d - d0) / (d1 - d0), 0, 1);
      let a = a0 + (a1 - a0) * u;
      const q = a * steps, lo = Math.floor(q);
      a = (lo + (q - lo > bayer(x, y) ? 1 : 0)) / steps;
      // colour steps too, so the rings stay distinct
      const cu = u > bayer(x + 2, y + 1) ? 1 : 0;
      const i = (y * size + x) * 4;
      img.data[i] = cu ? c1[0] : c0[0]; img.data[i + 1] = cu ? c1[1] : c0[1]; img.data[i + 2] = cu ? c1[2] : c0[2];
      img.data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  g.putImageData(img, 0, 0);
  return c;
}

export function buildLights() {
  return {
    // drawn normally: the warm air round lamps, windows and lanterns
    lamp: halo(26, [[0, 1, '#fff7d6'], [0.16, 1, '#ffe59a'], [0.3, 0.62, '#ffc56a'], [0.6, 0.26, '#f9a65c'], [1, 0, '#ee8a5e']]),
    window: halo(15, [[0, 0.42, '#ffd98a'], [0.55, 0.26, '#ffb860'], [1, 0, '#f39a5c']]),
    small: halo(9, [[0, 0.9, '#fff1c0'], [0.3, 0.6, '#ffcf7a'], [0.65, 0.25, '#f9a65c'], [1, 0, '#ee8a5e']]),
    shaft: wedge(15, 40, 34, 14, 0.34),
    cone: wedge(7, 52, 44, 0, 0.6),
    // drawn additively: small coloured lights against the dark, where adding is what light does
    star: glowCanvas(46, '#ffd873', 1.5, 1),
    starCore: glowCanvas(14, '#fff7d0', 1.1, 1),
    blooms: [48, 56, 64, 72, 80, 88, 96].map((r) => glowCanvas(r, '#ffe2a0', 1.25, 1, 8)),
    flash: ['#ffd873', '#ff9ad6', '#8fc8ff', '#8ff0a8'].map((c) => glowCanvas(44, c, 1.7, 0.85)),
    flashBig: ['#ffd873', '#ff9ad6', '#8fc8ff', '#8ff0a8'].map((c) => glowCanvas(84, c, 1.5, 0.8)),
    fox: glowCanvas(18, '#ffe2b0', 1.8, 0.55),
    warmBulb: glowCanvas(5, '#ffc45e', 1.3, 1),
    warmBulbBig: glowCanvas(9, '#ffd070', 1.5, 0.9),
    bulbs: [['#ff5d5d'], ['#ffc94a'], ['#5cc2ff'], ['#6fe08a'], ['#ff86d2']].map(([c]) => glowCanvas(6, c, 1.3, 1)),
    bulbsBig: [['#ff5d5d'], ['#ffc94a'], ['#5cc2ff'], ['#6fe08a'], ['#ff86d2']].map(([c]) => glowCanvas(10, c, 1.5, 0.9)),
  };
}

export { rgba };
