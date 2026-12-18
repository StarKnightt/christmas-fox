// Tiny software pixel buffer. All static art in the game is painted into these at load
// time and converted to canvases once, so every pixel is placed by code and stays crisp.
import { u32 } from './pal.js';

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered-dither threshold in 0..1 for pixel (x, y). */
export const bayer = (x, y) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
/**
 * Dither test for a ramp, v = wanted density 0..1. The checker is kept to a narrow band in
 * the middle of the ramp and the rest is flat colour: a whole field of 1 px checker reads as
 * a screen door once the picture is scaled up.
 */
export const band = (v, x, y, k = 3.2) => (v - 0.5) * k + 0.5 > bayer(x, y);

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const easeOut = (t) => { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); };
export const easeIn = (t) => { t = clamp(t, 0, 1); return t * t * t; };
export const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeBack = (t) => { t = clamp(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const easeElastic = (t) => {
  t = clamp(t, 0, 1);
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -9 * t) * Math.sin((t * 8 - 0.75) * (2 * Math.PI) / 3) + 1;
};

export function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

const col = (c) => (typeof c === 'string' ? u32(c) : c);

export class Pix {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.d = new Uint32Array(w * h);
  }
  clear() { this.d.fill(0); return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  has(x, y) { return this.get(x, y) !== 0; }
  set(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = col(c);
  }
  rect(x, y, w, h, c) {
    c = col(c); x |= 0; y |= 0; w |= 0; h |= 0;
    const x0 = Math.max(0, x), y0 = Math.max(0, y);
    const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    for (let j = y0; j < y1; j++) this.d.fill(c, j * this.w + x0, j * this.w + Math.max(x0, x1));
  }
  hline(x, y, len, c) { this.rect(x, y, len, 1, c); }
  vline(x, y, len, c) { this.rect(x, y, 1, len, c); }
  line(x0, y0, x1, y1, c) {
    c = col(c);
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  /** Filled disc; fractional radii give the classic hand-placed pixel circles. */
  disc(cx, cy, r, c) {
    c = col(c);
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.set(x, y, c);
      }
  }
  ellipse(cx, cy, rx, ry, c) {
    c = col(c);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }
  /** Scanline polygon fill. pts = [[x,y],...] */
  poly(pts, c) {
    c = col(c);
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = [];
      const sy = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
          xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]);
        this.rect(xa, y, xb - xa, 1, c);
      }
    }
  }
  /** Draw an ASCII sprite. rows = ['..ab', ...], map = { a: '#hex' }. '.' and ' ' are empty. */
  sprite(rows, map, x, y, flip = false) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const ch = row[flip ? row.length - 1 - i : i];
        if (ch === '.' || ch === ' ') continue;
        const c = map[ch];
        if (c) this.set(x + i, y + j, c);
      }
    }
  }
  blit(src, x, y, flip = false) {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        const c = src.d[j * src.w + (flip ? src.w - 1 - i : i)];
        if (c) this.set(x + i, y + j, c);
      }
  }
  /** Paint c on every empty pixel that touches a filled one. */
  outline(c, diag = false) {
    c = col(c);
    const { w, h, d } = this;
    const out = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (d[y * w + x]) continue;
        let n = this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1);
        if (!n && diag) n = this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1);
        if (n) out.push(y * w + x);
      }
    for (const i of out) d[i] = c;
    return this;
  }
  /** Fill a rect with a dither pattern at the given density 0..1. */
  dither(x, y, w, h, c, density) {
    c = col(c);
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) if (bayer(i, j) < density) this.set(i, j, c);
  }
  /** Replace colour a with colour b everywhere (or inside a rect). */
  swap(a, b) {
    a = col(a); b = col(b);
    const d = this.d;
    for (let i = 0; i < d.length; i++) if (d[i] === a) d[i] = b;
    return this;
  }
  /** Only paint where the buffer is already filled. */
  over(x, y, c) { if (this.has(x, y)) this.set(x, y, c); }
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); return p; }
  toCanvas() {
    const [c, g] = mk(this.w, this.h);
    const img = new ImageData(new Uint8ClampedArray(this.d.buffer.slice(0)), this.w, this.h);
    g.putImageData(img, 0, 0);
    return c;
  }
  /** Write into an existing 2D context (used by the per-frame fox buffer). */
  put(g) {
    if (!this._img) this._img = new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h);
    g.putImageData(this._img, 0, 0);
  }
}

/**
 * Scale2x (EPX). Doubles a buffer and rounds its diagonals instead of leaving
 * staircase blocks, so big lettering can be authored small and still look drawn.
 */
export function scale2x(src) {
  const out = new Pix(src.w * 2, src.h * 2);
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const p = src.get(x, y);
      const a = src.get(x, y - 1), b = src.get(x + 1, y), c = src.get(x - 1, y), d = src.get(x, y + 1);
      let e0 = p, e1 = p, e2 = p, e3 = p;
      if (c === a && c !== d && a !== b) e0 = a;
      if (a === b && a !== c && b !== d) e1 = b;
      if (d === c && d !== b && c !== a) e2 = c;
      if (b === d && b !== a && d !== c) e3 = d;
      const i = y * 2 * out.w + x * 2;
      out.d[i] = e0; out.d[i + 1] = e1; out.d[i + out.w] = e2; out.d[i + out.w + 1] = e3;
    }
  return out;
}

/**
 * A soft pixel glow: radial falloff quantised into a few alpha steps and dithered at the
 * step edges, so it reads as painted light rather than a smooth web gradient.
 */
export function glowCanvas(r, hex, power = 1.6, peak = 1, steps = 6) {
  const size = r * 2;
  const [c, g] = mk(size, size);
  const img = g.createImageData(size, size);
  const n = parseInt(hex.slice(1), 16);
  const R = (n >> 16) & 255, G = (n >> 8) & 255, B = n & 255;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - r, dy = y + 0.5 - r;
      const dist = Math.sqrt(dx * dx + dy * dy) / r;
      let a = dist >= 1 ? 0 : Math.pow(1 - dist, power) * peak;
      const q = a * steps;
      const lo = Math.floor(q);
      a = (lo + (q - lo > bayer(x, y) ? 1 : 0)) / steps;
      const i = (y * size + x) * 4;
      img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  g.putImageData(img, 0, 0);
  return c;
}
