// Baked light. Additive glows on a cool scene only ever make things paler: orange added to
// blue is white. Real light multiplies what it lands on, so here the finished street painting
// is re-lit pixel by pixel wherever a lamp, a window or an open door reaches it: blue drains
// out, red and green lift, and the falloff is stepped and dithered like the rest of the art.
// Lamps are baked straight into the street; windows, doors, brighter lamps and the big tree
// become small overlay paintings that are faded in when they come on.
import { bayer, clamp, mk } from './pix.js';
import { GY, groundAt, DOOR_W, DOOR_H } from './level.js';

const STEPS = 6;

/** One pixel of the painting under warm light of strength k (0..1). */
function lit(d, o, r, g, b, k) {
  const m = 1 + k * 0.2;
  d[o] = Math.min(255, r * m + k * 30);
  d[o + 1] = Math.min(255, g * m * (1 - 0.15 * k) + k * 16);
  d[o + 2] = Math.min(255, b * m * (1 - 0.46 * k) + k * 4);
  d[o + 3] = 255;
}

/**
 * Re-light a rectangle of the street.
 * field(x, y): total light there. own(x, y), when given, limits the result to the pixels this
 * particular light reaches, so the overlay can be faded in over the street by itself.
 */
export function relight(src, x0, y0, w, h, field, own) {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0));
  w = Math.min(w, src.width - x0); h = Math.min(h, src.height - y0);
  const [c, g] = mk(w, h);
  const out = g.createImageData(w, h);
  const s = src.data, d = out.data, W = src.width;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wx = x0 + x, wy = y0 + y;
      const i = (wy * W + wx) * 4;
      if (s[i + 3] < 200) continue;
      const o = (y * w + x) * 4;
      if (own && own(wx, wy) <= 0.03) continue;
      let k = clamp(field(wx, wy), 0, 1);
      const q = k * STEPS, lo = Math.floor(q);
      k = (lo + (q - lo > bayer(wx, wy) ? 1 : 0)) / STEPS;
      if (k <= 0) { if (!own) { d[o] = s[i]; d[o + 1] = s[i + 1]; d[o + 2] = s[i + 2]; d[o + 3] = 255; } continue; }
      lit(d, o, s[i], s[i + 1], s[i + 2], k);
    }
  }
  g.putImageData(out, 0, 0);
  return { c, x: x0, y: y0 };
}

/** A street lamp: a soft ball of light round the glass and a wide pool on the snow below. */
export function lampLight(l) {
  return (x, y) => {
    const dx = x - l.x;
    if (dx < -52 || dx > 52) return 0;
    const dy = y - (l.y + 3);
    const d = Math.sqrt(dx * dx + dy * dy);
    let a = d < 44 ? Math.pow(1 - d / 44, 1.25) * 0.8 : 0;
    if (dy < -5) a *= 0.4; // the cap shades what is above it
    if (y >= groundAt(x) - 1) {
      const ex = dx / 46, ey = (y - (l.gy + 4)) / 14;
      const e = Math.sqrt(ex * ex + ey * ey);
      if (e < 1) a = Math.max(a, Math.pow(1 - e, 0.85));
    }
    return a;
  };
}

/** A lit house: warm wall round each window, a pool under it on the snow, the porch lantern. */
export function houseLight(a) {
  // brick is the one wall close to the fox's own colour once it is lit, so it takes less light
  const wallK = a.spec.wall === 'brick' ? 0.28 : 0.5;
  return (x, y) => {
    let k = 0;
    for (const wn of a.wins) {
      const dx = Math.max(wn.x - x, 0, x - (wn.x + wn.w - 1)), dy = Math.max(wn.y - y, 0, y - (wn.y + wn.h - 1));
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 8) k = Math.max(k, Math.pow(1 - d / 8, 1.4) * wallK);
      if (y >= GY - 1) {
        const ex = (x - (wn.x + wn.w / 2)) / (wn.w * 1.5), ey = (y - (GY + 6)) / 11;
        const e = Math.sqrt(ex * ex + ey * ey);
        if (e < 1) k = Math.max(k, Math.pow(1 - e, 0.9) * 0.85);
      }
    }
    const d2 = Math.hypot(x - (a.lantern.x + 1), y - (a.lantern.y + 2));
    if (d2 < 10) k = Math.max(k, Math.pow(1 - d2 / 10, 1.2) * 0.5);
    return k;
  };
}

/** An open door: a wedge of light across the step and the snow, and a glow round the frame. */
export function doorLight(a) {
  const x0 = a.door.x, x1 = a.door.x + DOOR_W, top = GY - DOOR_H;
  return (x, y) => {
    let k = 0;
    if (y >= GY - 1 && y < GY + 26) {
      const t = (y - GY + 1) / 27;
      const half = 8 + t * 26, d = Math.abs(x - (x0 + x1) / 2) / half;
      if (d < 1) k = (1 - t * 0.75) * (1 - d * d);
    }
    const dx = Math.max(x0 - x, 0, x - (x1 - 1)), dy = Math.max(top - y, 0, y - (GY - 1));
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < 4) k = Math.max(k, (1 - d / 4) * 0.4);
    return k;
  };
}

/** The big tree once it is lit: it warms the whole square and lays a broad pool on the snow. */
export function treeLight(tx, top) {
  return (x, y) => {
    let k = 0;
    const d = Math.hypot(x - tx, (y - (GY - 44)) * 0.9);
    if (d < 120) k = Math.pow(1 - d / 120, 1.5) * 0.55;
    if (y >= groundAt(x) - 1) {
      const ex = (x - tx) / 96, ey = (y - (GY + 5)) / 20;
      const e = Math.sqrt(ex * ex + ey * ey);
      if (e < 1) k = Math.max(k, Math.pow(1 - e, 0.8) * 0.9);
    }
    return y < top - 6 ? k * 0.5 : k;
  };
}
