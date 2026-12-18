// Every static thing on the street, painted by code into pixel buffers at load time:
// houses, props, pines and the big tree. Nothing here is loaded from a file.
import { P, u32, rgb } from './pal.js';
import { Pix, rng, mk, bayer, clamp, lerp } from './pix.js';
import { DOOR_W, DOOR_H, GY } from './level.js';
import { paintPresent } from './fox.js';

// ---------------------------------------------------------------- helpers
/** Mix the filled pixels of a rect toward a colour (cel-shade bands, not gradients). */
export function tint(px, x, y, w, h, hex, amt) {
  const [tr, tg, tb] = rgb(hex);
  for (let j = Math.max(0, y); j < Math.min(px.h, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(px.w, x + w); i++) {
      const c = px.d[j * px.w + i];
      if (!c) continue;
      const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
      const nr = Math.round(r + (tr - r) * amt), ng = Math.round(g + (tg - g) * amt), nb = Math.round(b + (tb - b) * amt);
      px.d[j * px.w + i] = ((255 << 24) | (nb << 16) | (ng << 8) | nr) >>> 0;
    }
}

/** A slab of settled snow with a flat top (so it is honest to stand on) and a soft lumpy underside. */
export function snowSlab(px, x, y, w, thick, rnd, { lump = 1, shade = true } = {}) {
  const ph = rnd() * 6.28;
  for (let i = 0; i < w; i++) {
    const edge = Math.min(i, w - 1 - i);
    let t = thick + Math.round(lump * 0.5 * (Math.sin(i * 0.55 + ph) + Math.sin(i * 1.3 + ph * 2) * 0.6));
    let top = 0;
    if (edge === 0) { top = 1; t = Math.max(1, t - 1); }
    t = Math.max(1, t);
    for (let k = top; k < top + t; k++) {
      let c = P.snow0;
      if (k >= top + t - 1 && shade && t > 1) c = P.snow2;
      else if (k >= top + t - 2 && shade && t > 2) c = P.snow1;
      px.set(x + i, y + k, c);
    }
  }
}

export function icicles(px, x0, x1, y, rnd, density = 0.3, maxLen = 4) {
  for (let x = x0; x < x1; x++) {
    if (rnd() > density) continue;
    const len = 1 + Math.floor(rnd() * maxLen);
    for (let k = 0; k < len; k++) px.set(x, y + k, k === len - 1 ? P.snow3 : k === 0 ? P.snow1 : P.snow2);
    x++;
  }
}

const ROOFS = {
  teal: [P.teal0, P.teal1, P.teal2, P.teal3],
  red: [P.brick0, P.brick1, P.brick2, P.brick3],
  plum: [P.plum0, P.plum1, P.plum2, P.plum3],
  brown: [P.wood0, P.wood1, P.wood2, P.wood3],
};
const TONES = {
  red: [P.brick0, P.brick1, P.brick2, P.brick3],
  cream: [P.cream0, P.cream1, P.cream2, P.cream3],
  brick: [P.brick0, P.brick1, P.brick2, P.brick3],
  sage: [P.sage0, P.sage1, P.sage2, P.sage3],
  pink: [P.rose0, P.rose1, P.rose2, P.rose3],
  blue: [P.wallBlue0, P.wallBlue1, P.wallBlue2, P.wallBlue3],
};
const ACCENT = {
  teal: [P.teal0, P.teal1, P.teal2, P.teal3],
  red: [P.red0, P.red1, P.red2, P.red3],
  sage: [P.sage0, P.sage1, P.sage2, P.sage3],
  plum: [P.plum0, P.plum1, P.plum2, P.plum3],
  navy: [P.navy0, P.navy1, P.navy2, P.navy3],
};

function wreath(px, cx, cy) {
  const ring = [[-2, -3], [-1, -3], [0, -3], [1, -3], [2, -2], [3, -1], [3, 0], [3, 1], [2, 2], [1, 3], [0, 3], [-1, 3], [-2, 2], [-3, 1], [-3, 0], [-3, -1], [-2, -2]];
  for (const [dx, dy] of ring) px.set(cx + dx, cy + dy, (dx + dy) & 1 ? P.leaf2 : P.leaf1);
  px.set(cx - 2, cy - 2, P.leaf0); px.set(cx + 3, cy + 1, P.leaf3); px.set(cx + 2, cy + 2, P.leaf3);
  px.set(cx - 1, cy - 3, P.snow0); px.set(cx, cy - 3, P.snow0);
  // bow
  px.set(cx - 1, cy + 3, P.red1); px.set(cx + 1, cy + 3, P.red1); px.set(cx, cy + 3, P.gold1);
  px.set(cx - 1, cy + 4, P.red2); px.set(cx + 1, cy + 4, P.red2);
  px.set(cx + 2, cy - 1, P.red1); px.set(cx - 3, cy + 1, P.red1);
}

function paintDoor(open, acc, frameC, frameD) {
  // open: 0 closed, 1..3 = crack widening. The door swings inward on its right hinge.
  const px = new Pix(DOOR_W, DOOR_H);
  const w = DOOR_W, h = DOOR_H;
  px.rect(0, 0, w, h, frameC);
  px.rect(w - 1, 0, 1, h, frameD);
  px.rect(1, 0, w - 2, 1, frameC);
  const gap = [0, 1, 2, 4][open];
  const iw = w - 2, ih = h - 1;
  // warm interior behind the door
  if (gap) {
    for (let j = 0; j < ih; j++)
      for (let i = 0; i < gap; i++) {
        const c = i === gap - 1 && gap > 1 ? P.lit2 : j < 2 ? P.lit2 : P.lit1;
        px.set(1 + i, 1 + j, c);
      }
    if (gap > 2) px.rect(1, 1 + ih - 2, gap, 2, P.lit3);
  }
  const dw = iw - gap, dx = 1 + gap;
  const [a0, a1, a2, a3] = acc;
  const body = open ? a2 : a1;
  px.rect(dx, 1, dw, ih, body);
  px.rect(dx, 1, 1, ih, open ? a1 : a0);
  px.rect(dx + dw - 1, 1, 1, ih, a3);
  // two recessed panels
  const pw = dw - 4;
  if (pw >= 2) {
    px.rect(dx + 2, 3, pw, 6, a2); px.rect(dx + 2, 3, pw, 1, a3); px.rect(dx + 2, 3, 1, 6, a3);
    px.rect(dx + 2, 11, pw, 5, a2); px.rect(dx + 2, 11, pw, 1, a3); px.rect(dx + 2, 11, 1, 5, a3);
    if (open) { tint(px, dx, 1, dw, ih, P.ink2, 0.12); }
  }
  // knob and wreath travel with the door
  px.set(dx + dw - 2, 10, P.gold1); px.set(dx + dw - 2, 11, P.gold3);
  if (dw >= 9) wreath(px, dx + Math.floor(dw / 2), 6);
  else if (dw >= 6) wreath(px, dx + Math.floor(dw / 2) + 1, 6);
  return px;
}

function paintWindow(px, x, y, w, h, o) {
  const fc = o.frame, fd = o.frameD;
  if (o.shutters) {
    const [s0, s1, s2, s3] = o.acc;
    for (const sx of [x - 4, x + w]) {
      px.rect(sx, y, 4, h, s1);
      px.rect(sx, y, 1, h, s0); px.rect(sx + 3, y, 1, h, s3);
      for (let j = y + 2; j < y + h - 1; j += 2) px.rect(sx + 1, j, 2, 1, s2);
      px.rect(sx, y + h - 1, 4, 1, s3);
    }
  }
  px.rect(x, y, w, h, fc);
  px.rect(x + w - 1, y, 1, h, fd); px.rect(x, y + h - 1, w, 1, fd);
  // cold glass reflecting the dusk sky
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      const d = i + j;
      let c = P.glass2;
      if (d < (w + h) * 0.3) c = P.glass1;
      if (d > (w + h) * 0.62) c = P.glass3;
      if (d === Math.floor((w + h) * 0.3) || d === Math.floor((w + h) * 0.3) + 3) c = P.glass0;
      px.set(x + i, y + j, c);
    }
  // curtains gathered at the top corners
  for (let k = 0; k < 3; k++) {
    px.rect(x + 1, y + 1 + k, 3 - k, 1, P.glass0);
    px.rect(x + w - 1 - (3 - k), y + 1 + k, 3 - k, 1, P.glass1);
  }
  const mx = x + Math.floor(w / 2), my = y + Math.floor(h * 0.42);
  px.rect(mx, y + 1, 1, h - 2, fc); px.rect(x + 1, my, w - 2, 1, fc);
  // sill with a little drift of snow
  px.rect(x - 1, y + h, w + 2, 1, fd);
  px.rect(x - 1, y + h - 1, w + 2, 1, P.snow0);
  px.set(x - 1, y + h - 1, P.snow1); px.set(x + w, y + h - 1, P.snow2);
  if (o.box) {
    px.rect(x, y + h + 1, w, 2, P.wood2); px.rect(x, y + h + 2, w, 1, P.wood3);
    for (let i = 0; i < w; i++) {
      const r = o.rnd();
      if (r < 0.5) px.set(x + i, y + h, r < 0.15 ? P.red1 : r < 0.32 ? P.leaf1 : P.leaf2);
      else if (r < 0.7) px.set(x + i, y + h, P.snow0);
    }
  }
}

/** The glowing version of a window's glass, and the bars that sit in front of whoever is inside. */
function paintWindowLit(w, h, frame) {
  const lit = new Pix(w - 2, h - 2), over = new Pix(w - 2, h - 2);
  const gw = w - 2, gh = h - 2;
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const dx = (i - (gw - 1) / 2) / (gw / 2), dy = (j - (gh - 1) * 0.55) / (gh / 2);
      const d = Math.sqrt(dx * dx + dy * dy) + (bayer(i, j) - 0.5) * 0.16;
      lit.set(i, j, d < 0.6 ? P.lit0 : d < 1.05 ? P.lit1 : P.lit2);
    }
  // drawn-back curtains
  for (let k = 0; k < gh; k++) {
    const cw = k < 2 ? 4 : k < 5 ? 3 : k < gh - 2 ? 1 : 2;
    for (let i = 0; i < cw; i++) {
      // rose curtains: orange ones were the fox's own colour, right where it stands
      lit.set(i, k, i === cw - 1 ? '#f2a6a2' : '#d57b8a');
      lit.set(gw - 1 - i, k, i === cw - 1 ? '#f2a6a2' : '#d57b8a');
    }
  }
  lit.rect(0, 0, gw, 1, '#d57b8a');
  const mx = Math.floor(w / 2) - 1, my = Math.floor(h * 0.42) - 1;
  over.rect(mx, 0, 1, gh, frame); over.rect(0, my, gw, 1, frame);
  return { lit: lit.toCanvas(), over: over.toCanvas() };
}

// ---------------------------------------------------------------- houses
export function paintHouse(h) {
  const OV = 5;
  const chimH = h.chimney.h;
  const BW = h.w + OV * 2 + 4, BH = h.wallH + h.roofH + chimH + 8;
  const px = new Pix(BW, BH);
  const rnd = rng(100 + h.id * 37);
  const ox = OV + 2, yb = BH, ye = yb - h.wallH, yr = ye - h.roofH;
  const w = h.w, wallH = h.wallH;
  const T = TONES[h.tone], R = ROOFS[h.roof], A = ACCENT[h.door.c];
  const timber = h.wall === 'timber';
  const frame = timber ? P.wood2 : P.cream0, frameD = timber ? P.wood4 : P.cream3;

  // --- chimney first, the roof overlaps its foot
  const cx = ox + h.chimney.x, cw = h.chimney.w, cTop = yr - chimH;
  for (let j = cTop + 4; j < yr + 6; j++)
    for (let i = 0; i < cw; i++) {
      const row = j - cTop, off = (Math.floor(row / 2) % 2) * 2;
      let c = P.brick1;
      if (row % 2 === 1) c = P.brick2;
      if ((i + off) % 4 === 0) c = P.brick2;
      if (i === 0) c = P.brick0;
      if (i >= cw - 2) c = P.brick3;
      px.set(cx + i, j, c);
    }
  px.rect(cx - 1, cTop + 2, cw + 2, 2, P.stone1); px.rect(cx - 1, cTop + 2, cw + 2, 1, P.stone0); px.rect(cx + cw - 1, cTop + 2, 2, 2, P.stone2);
  snowSlab(px, cx - 1, cTop, cw + 2, 2, rnd, { lump: 0 });

  // --- wall
  px.rect(ox, ye, w, wallH, T[1]);
  if (h.wall === 'plank') {
    for (let j = ye; j < yb - 4; j++) {
      const r = (j - ye) % 4;
      if (r === 3) px.rect(ox, j, w, 1, T[2]);
      if (r === 0) for (let i = 0; i < w; i++) if (rnd() < 0.3) px.set(ox + i, j, T[0]);
    }
    for (let k = 0; k < 9; k++) {
      const jx = ox + 4 + Math.floor(rnd() * (w - 8)), jy = ye + Math.floor(rnd() * ((wallH - 6) / 4)) * 4;
      px.rect(jx, jy, 1, 3, T[2]);
    }
    px.rect(ox, ye, 2, wallH, P.cream0); px.rect(ox + w - 2, ye, 2, wallH, P.cream2);
    px.rect(ox + 1, ye, 1, wallH, P.cream1);
  } else if (h.wall === 'timber') {
    for (let k = 0; k < 26; k++) {
      const jx = ox + 3 + Math.floor(rnd() * (w - 9)), jy = ye + 3 + Math.floor(rnd() * (wallH - 9));
      px.rect(jx, jy, 2 + Math.floor(rnd() * 3), 1, jy > ye + wallH * 0.5 ? T[2] : T[0]);
    }
    const beam = (x, y, bw, bh) => { px.rect(x, y, bw, bh, P.wood2); if (bw > bh) px.rect(x, y + bh - 1, bw, 1, P.wood3); else px.rect(x + bw - 1, y, 1, bh, P.wood3); };
    const mid = ye + Math.round(wallH * 0.5);
    for (const fx of [0.34, 0.66]) {
      const bx = ox + Math.round(w * fx);
      beam(bx, ye, 2, wallH - 4);
    }
    // braces in the outer panels
    px.line(ox + 2, yb - 6, ox + Math.round(w * 0.34) - 1, mid + 2, P.wood2);
    px.line(ox + w - 3, yb - 6, ox + Math.round(w * 0.66) + 2, mid + 2, P.wood2);
    px.line(ox + 2, mid - 1, ox + Math.round(w * 0.34) - 1, ye + 3, P.wood2);
    px.line(ox + w - 3, mid - 1, ox + Math.round(w * 0.66) + 2, ye + 3, P.wood2);
    beam(ox, mid, w, 2);
    beam(ox, ye, w, 2);
    beam(ox, yb - 6, w, 2);
    beam(ox, ye, 2, wallH); beam(ox + w - 2, ye, 2, wallH);
  } else {
    // brick
    for (let j = ye; j < yb - 4; j++) {
      const row = j - ye, course = Math.floor(row / 3), off = (course % 2) * 3;
      for (let i = 0; i < w; i++) {
        let c = T[1];
        if (row % 3 === 2) c = T[2];
        else if ((i + off) % 6 === 0) c = T[2];
        px.set(ox + i, j, c);
      }
    }
    for (let k = 0; k < 46; k++) {
      const course = Math.floor(rnd() * Math.floor((wallH - 4) / 3)), off = (course % 2) * 3;
      const bi = Math.floor(rnd() * Math.floor(w / 6)) * 6 - off + 1;
      const c = rnd() < 0.55 ? T[0] : P.brick3;
      if (bi > 0 && bi + 5 < w) px.rect(ox + bi, ye + course * 3, 5, 2, c === P.brick3 ? T[2] : c);
    }
    px.rect(ox, ye, 2, wallH, P.cream1); px.rect(ox + w - 2, ye, 2, wallH, P.cream3);
    for (let j = ye + 1; j < yb; j += 4) { px.rect(ox, j, 2, 1, P.cream3); px.rect(ox + w - 2, j, 2, 1, P.cream4); }
  }
  // foundation
  px.rect(ox - 1, yb - 4, w + 2, 4, P.stone1);
  px.rect(ox - 1, yb - 4, w + 2, 1, P.stone0);
  for (let i = 0; i < w + 2; i++) if ((i * 7 + 3) % 6 === 0 || rnd() < 0.06) px.rect(ox - 1 + i, yb - 3, 1, 3, P.stone2);
  px.rect(ox - 1, yb - 1, w + 2, 1, P.stone2);

  // light and shade on the wall: eave shadow above, cool bounce from the snow below
  tint(px, ox, ye, w, 3, P.ink2, 0.36);
  tint(px, ox, ye + 3, w, 2, P.ink2, 0.16);
  tint(px, ox + w - 5, ye, 5, wallH, P.ink2, 0.1);
  tint(px, ox, yb - 8, w, 8, P.snow3, 0.12);

  // --- windows
  const wins = [];
  for (const win of h.wins) {
    const wx = ox + win.x, wy = ye + win.y;
    paintWindow(px, wx, wy, win.w, win.h, { frame, frameD, shutters: win.shutters, box: win.box, acc: A, rnd });
    const { lit, over } = paintWindowLit(win.w, win.h, timber ? P.wood3 : P.wood2);
    wins.push({ x: h.x + win.x + 1, y: GY - h.wallH + win.y + 1, w: win.w - 2, h: win.h - 2, lit, over, main: !!win.main, cat: !!win.cat });
  }

  // --- door, step, awning
  const dx = ox + h.door.x, dy = yb - 2 - DOOR_H;
  const doorFrames = [0, 1, 2, 3].map((o) => paintDoor(o, A, timber ? P.wood3 : P.cream0, timber ? P.wood4 : P.cream3));
  px.blit(doorFrames[0], dx, dy);
  px.rect(dx - 2, yb - 2, DOOR_W + 4, 2, P.stone0); px.rect(dx - 2, yb - 1, DOOR_W + 4, 1, P.stone2);
  px.set(dx - 2, yb - 2, P.snow0); px.set(dx - 1, yb - 2, P.snow0); px.set(dx + DOOR_W + 1, yb - 2, P.snow0);
  if (h.awning) {
    const ay = yb - 26, ax = dx - 5, aw = DOOR_W + 10;
    px.rect(ax + 1, ay + 2, aw - 2, 2, R[1]); px.rect(ax, ay + 3, aw, 1, R[2]);
    px.rect(ax + 2, ay + 4, aw - 4, 1, P.wood4);
    for (let i = 2; i < aw - 2; i += 3) px.set(ax + i, ay + 3, R[3]);
    // brackets
    px.line(ax + 2, ay + 5, ax + 2, ay + 8, P.wood3); px.set(ax + 3, ay + 5, P.wood3);
    px.line(ax + aw - 3, ay + 5, ax + aw - 3, ay + 8, P.wood3); px.set(ax + aw - 4, ay + 5, P.wood3);
    snowSlab(px, ax, ay, aw, 2, rnd, { lump: 0 });
    icicles(px, ax + 1, ax + aw - 1, ay + 4, rnd, 0.22, 2);
  }
  // wall lantern (glass is switched on by the game)
  const lx = ox + h.lantern, ly = ye + 11;
  px.rect(lx - 1, ly - 2, 4, 1, P.ink2); px.set(lx + 1, ly - 3, P.ink2);
  px.rect(lx, ly - 1, 3, 1, P.ink3); px.rect(lx, ly, 3, 4, P.glass2); px.set(lx, ly, P.glass0);
  px.rect(lx, ly + 4, 3, 1, P.ink2); px.set(lx - 1, ly - 3, P.snow0); px.set(lx, ly - 3, P.snow0);

  // --- roof
  const xl = (y) => Math.round(lerp(ox + h.inset, ox - OV, (y - yr) / h.roofH));
  const xr = (y) => Math.round(lerp(ox + w - h.inset, ox + w + OV, (y - yr) / h.roofH));
  const s1 = rnd() * 6.28, s2 = rnd() * 6.28;
  const depth = (x) => clamp(Math.round(h.roofH * 0.4 + 1.5 * Math.sin(x * 0.29 + s1) + 1.0 * Math.sin(x * 0.77 + s2)), 6, Math.round(h.roofH * 0.56));
  for (let y = yr; y < ye; y++) {
    const a = xl(y), b = xr(y);
    for (let x = a; x < b; x++) {
      const row = y - yr, band = Math.floor(row / 3), ib = row % 3;
      let c = ib === 2 ? R[2] : R[1];
      if ((x + (band % 2) * 3) % 6 === 0 && ib !== 2) c = R[2];
      if (ib === 0 && ((x * 13 + band * 7) % 11) < 2) c = R[0];
      const d = depth(x);
      if (row < d) {
        c = row >= d - 1 ? P.snow3 : row >= d - 2 ? P.snow2 : row > d * 0.5 && bayer(x, y) < 0.42 ? P.snow1 : P.snow0;
        if (row === 0) c = P.snow0;
      } else if (row === d) c = R[3];
      else if (row === d + 1 && bayer(x, y) < 0.5) c = R[3];
      px.set(x, y, c);
    }
    // snow piled along the hips
    px.set(a, y, P.snow1); px.set(a + 1, y, P.snow0);
    px.set(b - 1, y, P.snow2); px.set(b - 2, y, P.snow0);
  }
  // soft shading on the snow cap toward the right-hand hip
  tint(px, ox + w - h.inset - 8, yr + 1, 12, 6, P.snow3, 0.18);

  let dormerWin = null;
  if (h.dormer != null) {
    const dxw = ox + h.dormer, dby = ye - 4;
    px.rect(dxw, dby - 8, 11, 8, T[1]);
    tint(px, dxw, dby - 8, 11, 2, P.ink2, 0.3);
    px.rect(dxw + 3, dby - 6, 5, 5, frame); px.rect(dxw + 4, dby - 5, 3, 3, P.glass2); px.set(dxw + 4, dby - 5, P.glass0);
    for (let k = 0; k < 6; k++) {
      px.rect(dxw + 5 - k, dby - 13 + k, 1 + k * 2, 1, k < 2 ? P.snow0 : R[1]);
      px.set(dxw + 5 - k, dby - 13 + k, P.snow0); px.set(dxw + 5 + k, dby - 13 + k, P.snow1);
      if (k > 0) px.set(dxw + 5 - k + 1, dby - 13 + k, P.snow0);
    }
    px.rect(dxw - 1, dby - 8, 13, 1, R[3]);
    dormerWin = { x: h.x + h.dormer + 4, y: GY - h.wallH - 4 - 5, w: 3, h: 3 };
  }

  // eave: thick lip of snow with icicles, and the fascia line beneath
  const ea = ox - OV - 1, eb = ox + w + OV + 1;
  px.rect(ea + 1, ye - 1, eb - ea - 2, 1, R[3]);
  snowSlab(px, ea, ye - 4, eb - ea, 3, rnd, { lump: 1.2 });
  icicles(px, ea + 2, eb - 2, ye, rnd, 0.3, 4);
  // ridge: flat, bright, with rounded ends
  px.rect(ox + h.inset - 1, yr, w - h.inset * 2 + 2, 1, P.snow0);
  px.set(ox + h.inset - 2, yr + 1, P.snow0); px.set(ox + w - h.inset + 1, yr + 1, P.snow1);

  return {
    canvas: px.toCanvas(), wx: h.x - ox, wy: GY - BH,
    wins, dormerWin,
    door: { x: h.x + h.door.x, y: GY - 2 - DOOR_H, frames: doorFrames.map((f) => f.toCanvas()) },
    chimney: { x: h.x + h.chimney.x + cw / 2, y: GY - h.wallH - h.roofH - chimH },
    eave: { x0: h.x - OV, x1: h.x + w + OV, y: GY - h.wallH },
    lantern: { x: h.x + h.lantern, y: GY - h.wallH + 11 },
  };
}

// ---------------------------------------------------------------- pines
const PINE_PLAY = { d: P.pine0, m: P.pine1, l: P.pine2, h: P.pine3, t: P.trunk, td: P.trunkD, s0: P.snow0, s1: P.snow1, s2: P.snow3 };
export const PINE_BACK = { d: P.backPine3, m: P.backPine2, l: P.backPine, h: P.backPine, t: P.backPine3, td: P.backPine3, s0: P.backSnow, s1: P.backSnow, s2: P.hillSnowSh };

/**
 * A layered conifer. Boughs are drawn tier by tier from the top with a shadowed
 * underside, a lit left flank and snow resting on each shelf.
 */
/**
 * Snow on one tier of a conifer, as a thickness per row for its two upper edges: lumps with
 * gaps of green between them, heavier on the side the light comes from.
 */
function tierSnow(th, rnd, big) {
  const A = new Array(th).fill(0), B = new Array(th).fill(0);
  const lay = (T, reach, more, gap) => {
    let r = 0;
    while (r < th * reach) {
      const len = 3 + Math.floor(rnd() * (big ? 5 : 3)), thick = 2 + Math.floor(rnd() * more);
      for (let q = 0; q < len && r + q < th - 2; q++) T[r + q] = Math.max(1, Math.round(thick * Math.sin(((q + 0.5) / len) * Math.PI)));
      r += len + gap + Math.floor(rnd() * 2);
    }
  };
  lay(A, big ? 0.62 : 0.4, big ? 4 : 2, 2);
  lay(B, big ? 0.4 : 0.25, big ? 2 : 1, 2);
  return [A, B];
}

export function paintPine(px, cx, baseY, h, wMax, pal = PINE_PLAY, rnd = Math.random, snow = 1) {
  const trunkH = Math.max(2, Math.round(h * 0.09));
  px.rect(cx - 1, baseY - trunkH - 1, 3, trunkH + 1, pal.t); px.rect(cx + 1, baseY - trunkH - 1, 1, trunkH + 1, pal.td);
  const n = Math.max(3, Math.round(h / 8));
  const top = baseY - h, bodyH = h - trunkH;
  const tierH = (bodyH / n) * 1.5;
  for (let k = 0; k < n; k++) {
    const t0 = top + (bodyH - tierH) * (k / (n - 1));
    const hw = lerp(wMax * 0.2, wMax * 0.5, (k + 0.6) / n);
    const th = Math.round(tierH);
    const [snL, snR] = tierSnow(th, rng(cx * 31 + baseY * 17 + h * 7 + k * 101), false);
    for (let r = 0; r < th; r++) {
      const y = Math.round(t0) + r;
      const f = Math.pow((r + 1) / th, 0.85);
      const half = Math.max(0.6, hw * f);
      for (let x = Math.ceil(cx - half); x <= Math.floor(cx + half); x++) {
        const edge = half - Math.abs(x - cx);
        let c = pal.m;
        if (x < cx - half * 0.25) c = pal.l;
        if (x < cx - half * 0.55 && bayer(x, y) < 0.5) c = pal.h;
        if (x > cx + half * 0.35) c = pal.d;
        if (r >= th - 2) c = pal.d;
        // ragged bough tips
        if (r === th - 1 && ((x + k) % 3 === 0 || edge < 1)) continue;
        if (r === th - 2 && edge < 0.6) continue;
        px.set(x, y, c);
      }
      // snow on the upper slope of each tier
      if (snow) {
        const sl = Math.ceil(cx - half), sr = Math.floor(cx + half);
        if (r === 0) { for (let x = sl; x <= sr; x++) px.set(x, y, pal.s0); }
        else {
          const wl = snL[r], wr = snow > 0.52 ? snR[r] : 0;
          for (let i = 0; i < wl && sl + i <= sr; i++) px.set(sl + i, y, i === wl - 1 && wl > 1 ? pal.s1 : pal.s0);
          for (let i = 0; i < wr && sr - i > sl + wl + 1; i++) px.set(sr - i, y, i === 0 ? pal.s2 : pal.s1);
        }
      }
    }
  }
  px.set(cx, top - 1, snow ? pal.s0 : pal.l);
}

// ---------------------------------------------------------------- props
function lampPost(px, cx, by) {
  const iron = '#4c4788', ironD = P.ink2, ironL = '#6a66a8';
  px.rect(cx - 2, by - 3, 6, 3, iron); px.rect(cx - 2, by - 1, 6, 1, ironD); px.rect(cx - 1, by - 5, 4, 2, iron);
  px.rect(cx, by - 38, 2, 34, iron); px.rect(cx + 1, by - 38, 1, 34, ironD); px.set(cx, by - 20, ironL); px.set(cx, by - 30, ironL);
  px.rect(cx - 1, by - 28, 4, 1, ironL);
  // lantern head
  px.rect(cx - 3, by - 40, 8, 2, iron); px.rect(cx - 3, by - 39, 8, 1, ironD);
  px.rect(cx - 2, by - 48, 6, 8, P.lit2);
  px.rect(cx - 1, by - 47, 4, 5, P.lit1); px.rect(cx, by - 46, 2, 3, P.lit0);
  px.rect(cx - 3, by - 48, 1, 8, iron); px.rect(cx + 4, by - 48, 1, 8, ironD);
  px.rect(cx - 4, by - 50, 10, 2, iron); px.rect(cx - 4, by - 49, 10, 1, ironD);
  px.rect(cx - 2, by - 52, 6, 2, iron); px.rect(cx, by - 54, 2, 2, iron);
  px.rect(cx - 4, by - 51, 10, 1, P.snow0); px.rect(cx - 2, by - 53, 6, 2, P.snow0); px.set(cx + 3, by - 52, P.snow1);
  px.rect(cx, by - 55, 2, 1, P.snow0);
  // bow and sprig of holly
  px.rect(cx - 2, by - 36, 6, 2, P.leaf2); px.set(cx - 3, by - 35, P.leaf1); px.set(cx + 4, by - 35, P.leaf3);
  px.rect(cx, by - 36, 2, 2, P.red1); px.set(cx - 1, by - 34, P.red2); px.set(cx + 2, by - 34, P.red2);
  px.set(cx - 2, by - 37, P.snow0); px.set(cx + 3, by - 37, P.snow0);
  px.rect(cx - 2, by - 6, 6, 1, P.snow0);
}

function pole(px, cx, by) {
  px.rect(cx, by - 58, 2, 58, P.wood2); px.rect(cx + 1, by - 58, 1, 58, P.wood3);
  for (let j = by - 54; j < by; j += 9) px.set(cx, j, P.wood1);
  px.rect(cx - 3, by - 55, 8, 2, P.wood2); px.rect(cx - 3, by - 54, 8, 1, P.wood3);
  px.rect(cx - 3, by - 56, 8, 1, P.snow0); px.rect(cx, by - 60, 2, 2, P.snow0); px.set(cx + 1, by - 59, P.snow1);
  px.rect(cx - 2, by - 2, 6, 2, P.snow0); px.set(cx + 3, by - 1, P.snow2);
}

function fence(px, x, by, w, rnd) {
  for (const ry of [by - 9, by - 4]) {
    px.rect(x, ry, w, 2, P.wood2); px.rect(x, ry + 1, w, 1, P.wood3);
  }
  for (let i = 0; i < w; i++) if (rnd() < 0.75) px.set(x + i, by - 10, P.snow0);
  for (let i = 1; i < w - 1; i++) if (rnd() < 0.35) px.set(x + i, by - 5, P.snow1);
  for (let pxx = x; pxx < x + w - 2; pxx += 8) {
    px.rect(pxx, by - 10, 3, 10, P.wood1); px.rect(pxx + 2, by - 10, 1, 10, P.wood3); px.rect(pxx, by - 10, 1, 10, P.wood0);
    px.rect(pxx, by - 12, 3, 2, P.snow0); px.set(pxx + 2, by - 11, P.snow1);
    px.set(pxx + 1, by - 6, P.wood3);
  }
  const lx = x + w - 3;
  px.rect(lx, by - 10, 3, 10, P.wood1); px.rect(lx + 2, by - 10, 1, 10, P.wood3); px.rect(lx, by - 10, 1, 10, P.wood0);
  px.rect(lx, by - 12, 3, 2, P.snow0); px.set(lx + 2, by - 11, P.snow1);
}

function sled(px, x, by) {
  // runner with a curled nose
  px.rect(x + 1, by - 1, 17, 1, P.red2);
  px.set(x + 18, by - 2, P.red2); px.set(x + 19, by - 3, P.red2); px.set(x + 19, by - 4, P.red1); px.set(x + 18, by - 5, P.red1); px.set(x + 17, by - 5, P.red1);
  px.set(x, by - 2, P.red2);
  for (const sx of [x + 3, x + 9, x + 15]) px.rect(sx, by - 4, 1, 3, P.red3);
  px.rect(x + 1, by - 6, 17, 2, P.wood0); px.rect(x + 1, by - 5, 17, 1, P.wood2);
  for (const sx of [x + 6, x + 12]) px.set(sx, by - 6, P.wood2);
  px.rect(x + 1, by - 7, 17, 1, P.red1); px.set(x + 1, by - 7, P.red0);
  px.set(x + 20, by - 4, P.gold2); px.set(x + 21, by - 3, P.gold2); px.set(x + 21, by - 2, P.gold3);
}

function crate(px, x, by, s, rnd) {
  px.rect(x, by - s, s, s, P.wood2);
  px.rect(x + 1, by - s + 1, s - 2, s - 2, P.wood1);
  for (let i = 3; i < s - 2; i += 3) px.rect(x + i, by - s + 1, 1, s - 2, P.wood2);
  px.line(x + 1, by - 2, x + s - 2, by - s + 1, P.wood3);
  px.rect(x, by - s, s, 1, P.wood0); px.rect(x + s - 1, by - s, 1, s, P.wood3); px.rect(x, by - 1, s, 1, P.wood3);
  px.set(x + 1, by - s + 1, P.wood0); px.set(x + s - 2, by - 2, P.wood4);
  snowSlab(px, x, by - s - 2, s, 2, rnd, { lump: 0 });
}

function barrel(px, x, by, rnd) {
  for (let j = 0; j < 11; j++) {
    const inset = j === 0 || j === 10 ? 1 : 0;
    for (let i = inset; i < 12 - inset; i++) {
      let c = i % 3 === 2 ? P.wood2 : P.wood1;
      if (i < 2) c = P.wood0;
      if (i > 9) c = P.wood3;
      px.set(x + i, by - 11 + j, c);
    }
  }
  for (const hy of [by - 9, by - 3]) { px.rect(x, hy, 12, 1, P.stone2); px.set(x + 1, hy, P.stone0); px.set(x + 11, hy, P.stone3); }
  snowSlab(px, x, by - 13, 12, 2, rnd, { lump: 0 });
}

function woodpile(px, x, by, rnd) {
  for (let row = 0; row < 2; row++) {
    const off = row ? 2 : 0;
    for (let i = 0; i < (row ? 4 : 5); i++) {
      const lx = x + off + i * 4 + (row ? 1 : 0), ly = by - 4 - row * 4;
      px.rect(lx, ly, 4, 4, P.wood2);
      px.rect(lx + 1, ly + 1, 2, 2, P.wood0); px.set(lx + 2, ly + 2, P.wood1);
      px.set(lx, ly, P.wood3); px.set(lx + 3, ly, P.wood3); px.set(lx, ly + 3, P.wood4); px.set(lx + 3, ly + 3, P.wood4);
    }
  }
  snowSlab(px, x, by - 10, 22, 2, rnd, { lump: 0.6 });
  px.set(x, by - 9, 0); px.set(x + 21, by - 9, 0);
}

function snowman(px, cx, by, big) {
  const balls = big ? [[0, -7, 7.2], [0, -17, 5.2], [0, -25, 3.8]] : [[0, -5, 5.6], [0, -13, 4.2], [0, -19, 3.2]];
  for (const [dx, dy, r] of balls) {
    px.disc(cx + dx + 0.5, by + dy, r, P.snow3);
    px.disc(cx + dx, by + dy - 0.5, r - 0.7, P.snow1);
    px.disc(cx + dx - r * 0.25, by + dy - r * 0.3, r * 0.6, P.snow0);
  }
  const hy = by + balls[2][1];
  px.set(cx - 1, hy - 1, P.ink); px.set(cx + 2, hy - 1, P.ink);
  px.set(cx + 1, hy + 1, P.gold2); px.set(cx + 2, hy + 1, P.fox); px.set(cx + 3, hy + 1, P.foxD);
  // scarf
  const sy = by + balls[1][1] - balls[1][2] + 1;
  px.rect(cx - 3, sy, 7, 2, P.teal1); px.rect(cx - 3, sy + 1, 7, 1, P.teal2); px.set(cx - 2, sy, P.teal0);
  px.rect(cx + 2, sy + 2, 2, 4, P.teal1); px.set(cx + 3, sy + 5, P.teal0);
  // buttons and twig arms
  px.set(cx, by + balls[1][1], P.ink3); px.set(cx, by + balls[1][1] + 3, P.ink3);
  const ay = by + balls[1][1] - 1, ar = Math.round(balls[1][2]);
  px.line(cx - ar, ay, cx - ar - 5, ay - 4, P.wood3); px.set(cx - ar - 4, ay - 5, P.wood3); px.set(cx - ar - 6, ay - 3, P.wood3);
  px.line(cx + ar, ay, cx + ar + 5, ay - 3, P.wood3); px.set(cx + ar + 5, ay - 5, P.wood3);
  // hat
  const ht = hy - Math.round(balls[2][2]);
  px.rect(cx - 3, ht, 7, 1, P.ink2); px.rect(cx - 2, ht - 4, 5, 4, P.ink2); px.rect(cx - 2, ht - 1, 5, 1, P.red1);
  px.set(cx - 2, ht - 4, P.ink3); px.rect(cx - 2, ht - 5, 5, 1, P.snow0);
}

function bush(px, cx, by, s, rnd) {
  const w = s ? 9 : 7, h = s ? 7 : 5;
  px.ellipse(cx, by - h / 2 - 0.5, w, h * 0.72, P.pine1);
  px.ellipse(cx - 2, by - h / 2 - 1.5, w * 0.6, h * 0.5, P.pine2);
  for (let i = -w; i <= w; i++) {
    for (let j = 0; j < h + 2; j++) {
      const y = by - h - 2 + j;
      if (px.has(cx + i, y)) { px.set(cx + i, y, P.snow0); if (Math.abs(i) < w - 2 && rnd() < 0.7) px.set(cx + i, y + 1, rnd() < 0.5 ? P.snow1 : P.snow0); break; }
    }
  }
  for (let k = 0; k < (s ? 5 : 3); k++) {
    const bx = cx - w + 2 + Math.floor(rnd() * (w * 2 - 4)), byy = by - 2 - Math.floor(rnd() * (h - 2));
    if (px.has(bx, byy)) px.set(bx, byy, P.red1);
  }
  px.rect(cx - w + 1, by - 1, w * 2 - 1, 1, P.pine0);
}

function mailbox(px, cx, by) {
  px.rect(cx, by - 12, 2, 12, P.wood2); px.rect(cx + 1, by - 12, 1, 12, P.wood3);
  px.rect(cx - 3, by - 18, 9, 6, P.red1); px.rect(cx - 3, by - 18, 9, 1, P.red0); px.rect(cx - 3, by - 13, 9, 1, P.red2); px.rect(cx + 5, by - 18, 1, 6, P.red2);
  px.rect(cx - 2, by - 16, 3, 2, P.red3);
  px.rect(cx + 6, by - 20, 1, 5, P.gold3); px.rect(cx + 6, by - 20, 3, 2, P.gold1);
  px.rect(cx - 3, by - 20, 9, 2, P.snow0); px.set(cx + 5, by - 19, P.snow1); px.set(cx - 3, by - 20, 0);
  px.rect(cx - 2, by - 1, 6, 1, P.snow0);
}

function signPost(px, cx, by) {
  px.rect(cx, by - 20, 2, 20, P.wood2); px.rect(cx + 1, by - 20, 1, 20, P.wood3);
  px.rect(cx - 10, by - 30, 24, 11, P.wood1); px.rect(cx - 10, by - 30, 24, 1, P.wood0); px.rect(cx - 10, by - 20, 24, 1, P.wood3);
  px.rect(cx + 13, by - 30, 1, 11, P.wood3); px.rect(cx - 10, by - 26, 24, 1, P.wood2);
  // arrow pointing down the lane
  px.rect(cx - 6, by - 25, 12, 2, P.cream0);
  px.set(cx + 6, by - 25, P.cream0); px.set(cx + 6, by - 24, P.cream0); px.set(cx + 7, by - 25, P.cream0); px.set(cx + 7, by - 24, P.cream0);
  px.set(cx + 5, by - 27, P.cream0); px.set(cx + 6, by - 26, P.cream0); px.set(cx + 5, by - 22, P.cream0); px.set(cx + 6, by - 23, P.cream0);
  px.set(cx + 4, by - 28, P.cream0); px.set(cx + 4, by - 21, P.cream0);
  px.set(cx + 8, by - 24, P.cream0); px.set(cx + 8, by - 25, P.cream0);
  const r = rng(5);
  snowSlab(px, cx - 11, by - 33, 26, 3, r, { lump: 1 });
  px.rect(cx - 2, by - 1, 6, 1, P.snow0);
}

function bench(px, x, by, rnd) {
  const iron = '#4c4788';
  for (const lx of [x + 2, x + 20]) { px.rect(lx, by - 6, 2, 6, iron); px.rect(lx + 1, by - 6, 1, 6, P.ink2); px.rect(lx - 1, by - 1, 4, 1, iron); px.rect(lx, by - 16, 2, 10, iron); }
  px.rect(x, by - 8, 24, 2, P.wood1); px.rect(x, by - 7, 24, 1, P.wood3);
  for (const ry of [by - 15, by - 12]) { px.rect(x + 1, ry, 22, 2, P.wood1); px.rect(x + 1, ry + 1, 22, 1, P.wood3); }
  px.rect(x + 1, by - 16, 22, 1, P.snow0);
  snowSlab(px, x, by - 9, 24, 1, rnd, { lump: 0, shade: false });
}

function birdhouse(px, cx, by, rnd) {
  px.rect(cx, by - 40, 2, 40, P.wood2); px.rect(cx + 1, by - 40, 1, 40, P.wood3);
  px.rect(cx - 5, by - 47, 12, 8, P.wood0); px.rect(cx - 5, by - 40, 12, 1, P.wood2); px.rect(cx + 6, by - 47, 1, 8, P.wood2);
  px.rect(cx - 1, by - 45, 3, 3, P.ink2); px.set(cx - 1, by - 45, P.wood0); px.set(cx + 1, by - 45, P.wood0);
  px.rect(cx - 1, by - 41, 4, 1, P.wood3); px.set(cx + 3, by - 41, P.wood3);
  px.rect(cx - 7, by - 48, 16, 1, P.red2);
  snowSlab(px, cx - 7, by - 49, 16, 2, rnd, { lump: 0 });
  px.rect(cx - 2, by - 1, 6, 1, P.snow0);
}

function shed(px, x, by, rnd) {
  const w = 46, hgt = 31;
  px.rect(x, by - hgt, w, hgt, P.wood1);
  for (let i = 0; i < w; i += 4) { px.rect(x + i + 3, by - hgt, 1, hgt, P.wood2); if (rnd() < 0.5) px.rect(x + i + 1, by - hgt + 3 + Math.floor(rnd() * 20), 1, 3, P.wood0); }
  px.rect(x, by - hgt, 2, hgt, P.wood2); px.rect(x + w - 2, by - hgt, 2, hgt, P.wood3);
  tint(px, x, by - hgt, w, 3, P.ink2, 0.35); tint(px, x, by - hgt + 3, w, 2, P.ink2, 0.15);
  // open bay stacked with firewood
  px.rect(x + 5, by - 18, 20, 18, P.wood4);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 5; i++) {
      const lx = x + 5 + i * 4 + (row % 2 ? 0 : 0), ly = by - 4 - row * 4;
      px.rect(lx, ly, 4, 4, P.wood2); px.rect(lx + 1, ly + 1, 2, 2, P.wood0); px.set(lx + 2, ly + 2, P.wood1); px.set(lx, ly, P.wood4); px.set(lx + 3, ly + 3, P.wood4);
    }
  px.rect(x + 4, by - 19, 22, 1, P.wood3); px.rect(x + 4, by - 19, 1, 19, P.wood3); px.rect(x + 25, by - 19, 1, 19, P.wood3);
  // little window and a shovel
  px.rect(x + 31, by - 22, 9, 8, P.cream0); px.rect(x + 32, by - 21, 7, 6, P.glass2); px.rect(x + 35, by - 21, 1, 6, P.cream0); px.set(x + 32, by - 21, P.glass0); px.set(x + 33, by - 21, P.glass0);
  px.rect(x + 31, by - 15, 9, 1, P.snow0);
  px.line(x + 42, by - 1, x + 39, by - 14, P.wood3); px.rect(x + 41, by - 4, 3, 4, P.stone1); px.rect(x + 41, by - 4, 3, 1, P.stone0);
  // roof slab under deep snow
  px.rect(x - 2, by - hgt - 2, w + 4, 2, P.wood3); px.rect(x - 2, by - hgt - 2, w + 4, 1, P.wood2);
  snowSlab(px, x - 2, by - hgt - 5, w + 4, 3, rnd, { lump: 1 });
  icicles(px, x - 1, x + w + 1, by - hgt, rnd, 0.28, 3);
}

function stall(px, x, by, rnd) {
  const w = 54;
  // posts and back
  px.rect(x + 1, by - 27, 2, 27, P.wood2); px.rect(x + 2, by - 27, 1, 27, P.wood3);
  px.rect(x + w - 3, by - 27, 2, 27, P.wood2); px.rect(x + w - 2, by - 27, 1, 27, P.wood3);
  px.rect(x + 3, by - 26, w - 6, 13, P.plum3);
  tint(px, x + 3, by - 26, w - 6, 13, P.ink2, 0.2);
  // shelf with mugs and a cocoa pot
  px.rect(x + 6, by - 20, w - 12, 1, P.wood3);
  for (const mx of [x + 9, x + 15, x + 36, x + 42]) { px.rect(mx, by - 23, 3, 3, P.cream0); px.set(mx + 3, by - 22, P.cream2); px.set(mx, by - 23, P.snow0); px.rect(mx, by - 21, 3, 1, P.cream2); }
  px.rect(x + 23, by - 25, 7, 5, P.red1); px.rect(x + 23, by - 25, 7, 1, P.red0); px.rect(x + 29, by - 24, 1, 4, P.red2); px.set(x + 30, by - 23, P.red2); px.set(x + 31, by - 24, P.red2); px.rect(x + 25, by - 26, 3, 1, P.gold1);
  // counter
  px.rect(x, by - 14, w, 3, P.wood0); px.rect(x, by - 12, w, 1, P.wood2); px.rect(x, by - 14, w, 1, P.cream0);
  px.rect(x + 2, by - 11, w - 4, 11, P.wood1);
  for (let i = 2; i < w - 2; i += 5) px.rect(x + i + 4, by - 11, 1, 11, P.wood2);
  tint(px, x + 2, by - 11, w - 4, 2, P.ink2, 0.3);
  // painted mug emblem
  const ex = x + 22, ey = by - 9;
  px.rect(ex, ey, 9, 7, P.cream0); px.rect(ex + 2, ey + 2, 4, 4, P.red1); px.set(ex + 6, ey + 3, P.red1); px.set(ex + 7, ey + 3, P.red1); px.set(ex + 6, ey + 4, P.red1);
  px.set(ex + 3, ey + 1, P.cream3); px.set(ex + 4, ey, P.cream3);
  px.rect(ex, ey + 6, 9, 1, P.cream2);
  // striped awning with a scalloped hem
  for (let i = -2; i < w + 2; i++) {
    const stripe = Math.floor((i + 2) / 5) % 2 === 0;
    const c = stripe ? P.red1 : P.cream0, cd = stripe ? P.red2 : P.cream2;
    px.rect(x + i, by - 32, 1, 5, c); px.set(x + i, by - 28, cd);
    const sc = (i + 2) % 5;
    if (sc !== 0 && sc !== 4) px.set(x + i, by - 27, cd);
    if (sc === 2) px.set(x + i, by - 26, cd);
  }
  tint(px, x - 2, by - 32, w + 4, 2, P.ink2, 0.12);
  snowSlab(px, x - 2, by - 34, w + 4, 2, rnd, { lump: 0.8 });
  // hanging lantern, lit
  px.rect(x + 46, by - 26, 1, 3, P.ink2); px.rect(x + 45, by - 23, 3, 4, P.lit2); px.set(x + 46, by - 22, P.lit0); px.rect(x + 45, by - 19, 3, 1, P.ink2); px.rect(x + 45, by - 24, 3, 1, P.ink2);
}

function well(px, cx, by, rnd) {
  // roof: little hipped cap deep in snow, flat on top
  const top = by - 46;
  for (let j = 0; j < 9; j++) {
    const half = 10 + Math.round(j * 0.8);
    for (let i = -half; i <= half; i++) {
      let c = j % 3 === 2 ? P.teal3 : P.teal2;
      if ((i + (Math.floor(j / 3) % 2) * 2 + 40) % 5 === 0) c = P.teal3;
      px.set(cx + i, top + 2 + j, c);
    }
    px.set(cx - half, top + 2 + j, P.snow0); px.set(cx + half, top + 2 + j, P.snow1);
  }
  snowSlab(px, cx - 17, top, 34, 5, rnd, { lump: 1.4 });
  icicles(px, cx - 16, cx + 16, top + 11, rnd, 0.26, 3);
  // posts, crank, rope and bucket
  for (const pxx of [cx - 9, cx + 8]) { px.rect(pxx, top + 11, 2, 26, P.wood2); px.rect(pxx + 1, top + 11, 1, 26, P.wood3); }
  px.rect(cx - 9, top + 15, 19, 1, P.wood3);
  px.rect(cx, top + 16, 1, 9, P.gold3);
  px.rect(cx - 2, top + 25, 5, 4, P.wood1); px.rect(cx - 2, top + 25, 5, 1, P.stone1); px.rect(cx + 2, top + 26, 1, 3, P.wood3);
  // stone ring
  for (let j = 0; j < 10; j++)
    for (let i = -11; i <= 11; i++) {
      const off = (Math.floor(j / 3) % 2) * 3;
      let c = P.stone1;
      if (j % 3 === 2 || (i + off + 33) % 6 === 0) c = P.stone2;
      if (i < -8) c = c === P.stone2 ? P.stone1 : P.stone0;
      if (i > 8) c = P.stone3;
      px.set(cx + i, by - 10 + j, c);
    }
  px.rect(cx - 12, by - 12, 25, 2, P.stone0);
  snowSlab(px, cx - 12, by - 14, 25, 2, rnd, { lump: 0.6 });
}

function bigPine(px, cx, by, rnd) {
  paintPine(px, cx, by, 84, 46, PINE_PLAY, rnd, 0.6);
  // two broad boughs heavy with snow: the stepping stones across the lane
  for (const [hgt, half] of [[44, 17], [62, 11]]) {
    const y = by - hgt;
    for (let i = -half; i <= half; i++) {
      const drop = Math.abs(i) > half - 3 ? 1 : 0;
      px.set(cx + i, y + 4 + drop, P.pine1); px.set(cx + i, y + 5 + drop, (i + half) % 3 === 0 ? 0 : P.pine0);
      if ((i + half) % 4 === 1) px.set(cx + i, y + 6 + drop, P.pine0);
    }
    snowSlab(px, cx - half, y, half * 2 + 1, 4, rnd, { lump: 1 });
  }
}

/** Paint one prop into its own buffer. Returns canvas and where to put it. */
export function paintProp(p, ground) {
  const rnd = rng(900 + Math.round(p.x) * 13);
  const sizes = {
    lamp: [16, 58, 6], pole: [12, 62, 4], fence: [(p.w || 40) + 2, 14, 0], sled: [24, 9, 0], crates: [16, 29, 1], barrel: [14, 15, 1],
    woodpile: [24, 12, 1], snowman: [34, 36, 17], bush: [22, 12, 11], mailbox: [14, 22, 4], sign: [30, 36, 12], bench: [26, 18, 1],
    birdhouse: [20, 52, 8], shed: [54, 40, 3], stall: [62, 38, 3], well: [40, 48, 19], bigpine: [56, 90, 28], pine: [40, (p.h || 40) + 4, 20],
  };
  const [w, h, ax] = sizes[p.t];
  const px = new Pix(w, h);
  const by = h;
  switch (p.t) {
    case 'lamp': lampPost(px, ax, by); break;
    case 'pole': pole(px, ax, by); break;
    case 'fence': fence(px, 0, by, p.w, rnd); break;
    case 'sled': sled(px, 0, by); break;
    case 'crates': crate(px, 1, by, 13, rnd); if (p.n > 1) crate(px, 2, by - 13, 12, rnd); break;
    case 'barrel': barrel(px, 1, by, rnd); break;
    case 'woodpile': woodpile(px, 1, by, rnd); break;
    case 'snowman': snowman(px, ax, by, p.big); break;
    case 'bush': bush(px, ax, by, p.s, rnd); break;
    case 'mailbox': mailbox(px, ax, by); break;
    case 'sign': signPost(px, ax, by); break;
    case 'bench': bench(px, 1, by, rnd); break;
    case 'birdhouse': birdhouse(px, ax, by, rnd); break;
    case 'shed': shed(px, ax, by, rnd); break;
    case 'stall': stall(px, ax, by, rnd); break;
    case 'well': well(px, ax, by, rnd); break;
    case 'bigpine': bigPine(px, ax, by, rnd); break;
    case 'pine': paintPine(px, ax, by, p.h, Math.round(p.h * 0.62), PINE_PLAY, rnd, 0.8); break;
  }
  return { canvas: px.toCanvas(), x: p.x - ax, y: ground - h, w, h };
}

// ---------------------------------------------------------------- the big tree
export const BULB_COLORS = [
  { c: P.red0, glow: '#ff5d5d' }, { c: P.gold0, glow: '#ffc94a' }, { c: P.blue0, glow: '#5cc2ff' },
  { c: P.green0, glow: '#6fe08a' }, { c: P.pink0, glow: '#ff86d2' },
];

export function paintTree(spec) {
  const H = spec.h, WT = spec.w;
  const padX = 8, padTop = 14;
  const BW = WT + padX * 2, BH = H + padTop;
  const cx = Math.floor(BW / 2), by = BH;
  const NT = 6;
  const make = (lit) => {
    const px = new Pix(BW, BH);
    const rnd = rng(4242);
    const g = lit
      ? { d: '#1f6a57', m: '#2e8a66', l: '#46a874', h: '#78cf8c', hh: '#b5ec9c' }
      : { d: P.pine0, m: P.pine1, l: P.pine2, h: P.pine3, hh: P.pine3 };
    // trunk and a wooden tub tied with a ribbon
    px.rect(cx - 3, by - 13, 6, 8, P.trunk); px.rect(cx + 1, by - 13, 2, 8, P.trunkD);
    px.rect(cx - 9, by - 8, 18, 8, P.wood1); px.rect(cx - 9, by - 8, 18, 1, P.wood0); px.rect(cx + 7, by - 8, 2, 8, P.wood3);
    for (let i = -6; i < 8; i += 4) px.rect(cx + i, by - 7, 1, 7, P.wood2);
    px.rect(cx - 9, by - 6, 18, 2, P.red1); px.rect(cx - 9, by - 5, 18, 1, P.red2);
    px.rect(cx - 10, by - 9, 20, 1, P.snow0); px.rect(cx - 8, by - 10, 16, 1, P.snow0);
    px.rect(cx - 12, by - 2, 24, 2, P.snow0); px.rect(cx - 10, by - 3, 8, 1, P.snow0); px.rect(cx + 3, by - 3, 6, 1, P.snow1);
    const top = by - H + 6, bodyH = H - 6 - 12;
    const tierH = (bodyH / NT) * 1.55;
    const tiers = [];
    for (let k = 0; k < NT; k++) {
      const t0 = Math.round(top + (bodyH - tierH) * (k / (NT - 1)));
      const hw = lerp(WT * 0.17, WT * 0.5, (k + 0.7) / NT);
      const th = Math.round(tierH);
      const [snL, snR] = tierSnow(th, rng(977 + k * 53), true);
      for (let r = 0; r < th; r++) {
        const y = t0 + r;
        const f = Math.pow((r + 1) / th, 0.8);
        const half = Math.max(1, hw * f);
        for (let x = Math.ceil(cx - half); x <= Math.floor(cx + half); x++) {
          const edge = half - Math.abs(x - cx);
          const u = (x - cx) / half;
          let c = g.m;
          if (u < -0.15) c = g.l;
          if (u < -0.5 && bayer(x, y) < 0.55) c = g.h;
          if (u > 0.4) c = g.d;
          if (r >= th - 3) c = u < 0 ? g.m : g.d;
          if (r >= th - 2) c = g.d;
          // needle texture
          if (c === g.m && ((x * 7 + y * 3) % 9 === 0)) c = g.l;
          if (c === g.l && ((x * 5 + y * 11) % 13 === 0)) c = g.h;
          if (lit && c === g.h && ((x + y * 2) % 7 === 0)) c = g.hh;
          if (r === th - 1 && ((x + k * 2) % 4 === 0 || edge < 1.2)) continue;
          if (r === th - 2 && ((x + k * 2) % 4 === 0) && edge < 4) continue;
          if (r === th - 2 && edge < 0.8) continue;
          px.set(x, y, c);
        }
        {
          const sl = Math.ceil(cx - half), sr = Math.floor(cx + half);
          if (r < 2) { for (let x = sl; x <= sr; x++) px.set(x, y, x > cx + half * 0.4 ? P.snow1 : P.snow0); }
          else {
            const wl = snL[r], wr = snR[r];
            for (let i = 0; i < wl && sl + i <= sr; i++) px.set(sl + i, y, i === wl - 1 && wl > 1 ? P.snow1 : P.snow0);
            for (let i = 0; i < wr && sr - i > sl + wl + 1; i++) px.set(sr - i, y, i === 0 ? P.snow2 : P.snow1);
          }
        }
      }
      tiers.push({ y0: t0, y1: t0 + th, half: hw, t0, th });
    }
    px.rect(cx - 1, top - 2, 3, 3, g.m); px.set(cx - 1, top - 2, P.snow0);
    return { px, tiers, top };
  };
  const U = make(false), L = make(true);
  // garlands: bulbs strung along a sagging line across each tier (bottom tier first)
  const bulbs = [];
  const rb = rng(77);
  let ci = 0;
  for (let k = NT - 1; k >= 0; k--) {
    const t = U.tiers[k];
    for (const [fy, sag, wScale] of [[0.6, 3, 0.74], [0.9, 2.5, 0.95]]) {
      if (k === 0 && fy > 0.7) continue;
      const y = t.t0 + t.th * fy - 2;
      const half = t.half * Math.pow(fy, 0.8) * wScale;
      const n = Math.max(2, Math.round((half * 2) / 6.5));
      for (let i = 0; i <= n; i++) {
        const u = i / n * 2 - 1;
        const bx = Math.round(cx + u * half), byy = Math.round(y + (1 - u * u) * sag);
        bulbs.push({ x: bx, y: byy, tier: NT - 1 - k, col: ci % BULB_COLORS.length, ph: rb() * 6.28 });
        ci++;
        // the wire between bulbs
        if (i < n) {
          const u2 = (i + 1) / n * 2 - 1;
          const nx = Math.round(cx + u2 * half), ny = Math.round(y + (1 - u2 * u2) * sag);
          U.px.line(bx, byy, nx, ny, P.pine0); L.px.line(bx, byy, nx, ny, '#1b5a4c');
        }
      }
    }
  }
  for (const b of bulbs) { U.px.set(b.x, b.y, P.bulbOff); U.px.set(b.x, b.y - 1, P.bulbOff2); }
  // baubles
  const baubles = [];
  const bc = [[P.red1, P.red0, P.red2], [P.gold1, P.gold0, P.gold3], [P.blue1, P.blue0, P.blue2], [P.purple1, P.purple0, P.purple2]];
  for (let k = 1; k < NT; k++) {
    const t = U.tiers[k];
    const n = 1 + k;
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1 + (rb() - 0.5) * 0.2;
      const fy = 0.42 + rb() * 0.3;
      const half = t.half * Math.pow(fy, 0.8) * 0.8;
      const bx = Math.round(cx + u * half), byy = Math.round(t.t0 + t.th * fy);
      const c = bc[(i + k) % bc.length];
      baubles.push({ x: bx, y: byy, tier: NT - 1 - k });
      for (const [P2, dim] of [[U.px, true], [L.px, false]]) {
        P2.rect(bx, byy, 2, 2, c[0]); P2.set(bx, byy, c[1]); P2.set(bx + 1, byy + 1, c[2]);
        if (dim) tint(P2, bx, byy, 2, 2, P.pine1, 0.45);
      }
    }
  }
  // star
  const starY = U.top - 8;
  const starRows = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'];
  for (let j = 0; j < starRows.length; j++)
    for (let i = 0; i < 9; i++) if (starRows[j][i] === '#') {
      U.px.set(cx - 4 + i, starY + j, j < 4 ? '#b79a78' : '#9b8074');
      L.px.set(cx - 4 + i, starY + j, j < 3 ? P.gold0 : j < 6 ? P.gold1 : P.gold2);
    }
  L.px.set(cx, starY + 4, P.lit0); L.px.set(cx - 1, starY + 4, P.lit0); L.px.set(cx + 1, starY + 4, P.lit0); L.px.set(cx, starY + 3, P.lit0);
  U.px.set(cx - 1, starY + 3, '#d3b891');
  const wx = spec.x - cx, wy = GY - BH;
  return {
    unlit: U.px.toCanvas(), lit: L.px.toCanvas(), wx, wy, w: BW, h: BH,
    tiers: U.tiers.map((t) => ({ y0: wy + t.y0, y1: wy + t.y1 })).reverse(), // index 0 = bottom tier
    bulbs: bulbs.map((b) => ({ ...b, x: wx + b.x, y: wy + b.y })),
    baubles: baubles.map((b) => ({ ...b, x: wx + b.x, y: wy + b.y })),
    star: { x: spec.x, y: wy + starY + 4 },
    nTiers: NT,
  };
}

/** Standalone present sprites (world pickups and HUD icons). */
export function presentCanvases() {
  const out = [];
  for (let i = 0; i < 5; i++) {
    const px = new Pix(9, 10);
    paintPresent(px, 1, 1, i);
    const o = px.clone(); o.outline(P.ink);
    o.blit(px, 0, 0);
    out.push({ plain: px.toCanvas(), outlined: o.toCanvas() });
  }
  return out;
}

// ---------------------------------------------------------------- dev sheet
export function sheet(g) {
  const [c, cg] = mk(640, 360);
  cg.fillStyle = P.sky4; cg.fillRect(0, 0, 640, 200);
  cg.fillStyle = P.snow1; cg.fillRect(0, 200, 640, 160);
  // top row: two houses, tree
  const hs = [
    { id: 0, x: 20, w: 86, wallH: 32, roofH: 23, inset: 9, wall: 'plank', tone: 'red', roof: 'teal', door: { x: 30, c: 'teal' }, wins: [{ x: 52, y: 9, w: 17, h: 14, main: true, shutters: true }, { x: 8, y: 10, w: 11, h: 12 }], chimney: { x: 60, w: 9, h: 12 }, lantern: 45 },
    { id: 1, x: 130, w: 92, wallH: 34, roofH: 24, inset: 10, wall: 'timber', tone: 'cream', roof: 'red', door: { x: 14, c: 'red' }, awning: true, wins: [{ x: 40, y: 10, w: 17, h: 14, main: true }, { x: 67, y: 11, w: 11, h: 12, box: true }], chimney: { x: 18, w: 9, h: 13 }, lantern: 30 },
    { id: 2, x: 246, w: 98, wallH: 33, roofH: 25, inset: 10, wall: 'brick', tone: 'brick', roof: 'plum', door: { x: 42, c: 'sage' }, awning: true, wins: [{ x: 9, y: 9, w: 17, h: 14, main: true, shutters: true }, { x: 70, y: 10, w: 13, h: 13, box: true }], chimney: { x: 70, w: 10, h: 13 }, lantern: 60, dormer: 22 },
    { id: 3, x: 366, w: 94, wallH: 32, roofH: 24, inset: 9, wall: 'plank', tone: 'sage', roof: 'brown', door: { x: 58, c: 'red' }, wins: [{ x: 12, y: 9, w: 17, h: 14, main: true, box: true }, { x: 36, y: 10, w: 11, h: 12 }], chimney: { x: 62, w: 9, h: 13 }, lantern: 76 },
    { id: 4, x: 480, w: 98, wallH: 34, roofH: 25, inset: 10, wall: 'timber', tone: 'pink', roof: 'teal', door: { x: 34, c: 'plum' }, awning: true, wins: [{ x: 58, y: 10, w: 17, h: 14, main: true, shutters: true }, { x: 10, y: 11, w: 11, h: 12, box: true }], chimney: { x: 16, w: 9, h: 14 }, lantern: 52, dormer: 62 },
  ];
  const off = 200 - GY;
  for (const h of hs) {
    const a = paintHouse(h);
    cg.drawImage(a.canvas, a.wx, a.wy + off);
    // show one lit window and an open door on alternating houses
    if (h.id % 2 === 0) {
      for (const w of a.wins) { cg.drawImage(w.lit, w.x, w.y + off); cg.drawImage(w.over, w.x, w.y + off); }
      cg.drawImage(a.door.frames[3], a.door.x, a.door.y + off);
    }
  }
  const props = [
    { t: 'sign', x: 20 }, { t: 'lamp', x: 52 }, { t: 'sled', x: 66 }, { t: 'pole', x: 100 }, { t: 'fence', x: 112, w: 50 }, { t: 'snowman', x: 180 },
    { t: 'snowman', x: 212, big: true }, { t: 'woodpile', x: 236 }, { t: 'crates', x: 262, n: 2 }, { t: 'crates', x: 280, n: 1 }, { t: 'barrel', x: 298 },
    { t: 'bush', x: 326, s: 1 }, { t: 'bush', x: 348, s: 0 }, { t: 'mailbox', x: 366 }, { t: 'bench', x: 380 }, { t: 'birdhouse', x: 424 },
    { t: 'pine', x: 452, h: 38 }, { t: 'pine', x: 484, h: 48 },
  ];
  for (const p of props) { const a = paintProp(p, 340); cg.drawImage(a.canvas, a.x, a.y); }
  const row2 = [{ t: 'stall', x: 520 }, { t: 'well', x: 610 }];
  for (const p of row2) { const a = paintProp(p, 340); cg.drawImage(a.canvas, a.x, a.y); }
  g.drawImage(c, 0, 0, 1280, 720);
  window.__sheet2 = () => {
    const [c2, g2] = mk(640, 360);
    g2.fillStyle = P.sky4; g2.fillRect(0, 0, 640, 300);
    g2.fillStyle = P.snow1; g2.fillRect(0, 300, 640, 60);
    const t = paintTree({ x: 80, h: 112, w: 66 });
    g2.drawImage(t.unlit, t.wx, t.wy + 300 - GY);
    const t2 = paintTree({ x: 200, h: 112, w: 66 });
    g2.drawImage(t2.lit, t2.wx, t2.wy + 300 - GY);
    for (const b of t2.bulbs) { g2.fillStyle = BULB_COLORS[b.col].c; g2.fillRect(b.x, b.y + 300 - GY, 1, 1); }
    for (const p of [{ t: 'shed', x: 300 }, { t: 'bigpine', x: 400 }]) { const a = paintProp(p, 300); g2.drawImage(a.canvas, a.x, a.y); }
    const pc = presentCanvases();
    pc.forEach((p, i) => { g2.drawImage(p.plain, 460 + i * 14, 280); g2.drawImage(p.outlined, 460 + i * 14, 260); });
    g.drawImage(c2, 0, 0, 1280, 720);
  };
}
