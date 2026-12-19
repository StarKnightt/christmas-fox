// Two hand-authored pixel fonts: a 5x7 caps face for prompts and the HUD, and a chunky
// display face (authored at 8x11, rounded up with Scale2x) for the logo and cards.
import { P, u32 } from './pal.js';
import { Pix, mk, scale2x, rng } from './pix.js';

const SMALL = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ',': ['..', '..', '..', '..', '..', '.#', '#.'],
  '!': ['#', '#', '#', '#', '#', '.', '#'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '-': ['....', '....', '....', '####', '....', '....', '....'],
  ':': ['.', '.', '#', '.', '.', '#', '.'],
  "'": ['#', '#', '.', '.', '.', '.', '.'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  // custom icons
  '*': ['...#...', '...#...', '.#####.', '#######', '.#####.', '..#.#..', '.#...#.'], // star
  '~': ['.....', '.....', '..#..', '.###.', '..#..', '.....', '.....'], // small sparkle dot
  '<': ['...#', '..##', '.###', '####', '.###', '..##', '...#'],
  '>': ['#...', '##..', '###.', '####', '###.', '##..', '#...'],
  '^': ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'],
  '_': ['..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
};

export function textWidth(str, sp = 1) {
  let w = 0;
  for (const ch of str) w += (SMALL[ch] || SMALL['?'])[0].length + sp;
  return Math.max(0, w - sp);
}

const textCache = new Map();
/** Small text as a cached canvas, with an optional 1px drop shadow for contrast. */
export function textCanvas(str, color = P.ui, shadow = P.uiShade) {
  const key = str + '|' + color + '|' + shadow;
  let c = textCache.get(key);
  if (c) return c;
  const w = textWidth(str) + 2, h = 9;
  const px = new Pix(w, h);
  const draw = (ox, oy, colr) => {
    let x = ox;
    for (const ch of str) {
      const gl = SMALL[ch] || SMALL['?'];
      for (let j = 0; j < 7; j++) for (let i = 0; i < gl[j].length; i++) if (gl[j][i] === '#') px.set(x + i, oy + j, colr);
      x += gl[0].length + 1;
    }
  };
  if (shadow) { draw(1, 1, shadow); draw(0, 1, shadow); draw(1, 0, shadow); }
  draw(0, 0, color);
  c = px.toCanvas();
  textCache.set(key, c);
  return c;
}

/** Small text with a full one-pixel outline, for lines that sit over the busy sky. */
export function drawTextO(g, str, x, y, color = P.ui, align = 0, edge = P.uiShade) {
  const key = 'O|' + str + '|' + color + '|' + edge;
  let c = textCache.get(key);
  if (!c) {
    const w = textWidth(str) + 2, h = 9;
    const px = new Pix(w, h);
    let cx = 1;
    for (const ch of str) {
      const gl = SMALL[ch] || SMALL['?'];
      for (let j = 0; j < 7; j++) for (let i = 0; i < gl[j].length; i++) if (gl[j][i] === '#') px.set(cx + i, 1 + j, color);
      cx += gl[0].length + 1;
    }
    px.outline(edge, true);
    c = px.toCanvas();
    textCache.set(key, c);
  }
  g.drawImage(c, Math.round(x - (c.width - 2) * align) - 1, Math.round(y) - 1);
}

/** Draw small text. align: 0 left, 0.5 centre, 1 right. */
export function drawText(g, str, x, y, color = P.ui, align = 0, shadow = P.uiShade) {
  const c = textCanvas(str, color, shadow);
  g.drawImage(c, Math.round(x - (c.width - 2) * align), Math.round(y));
}

// ---------------------------------------------------------------- display face
const BIG = {
  C: ['..####..', '.######.', '###..###', '##....##', '##......', '##......', '##......', '##....##', '###..###', '.######.', '..####..'],
  H: ['##....##', '##....##', '##....##', '##....##', '########', '########', '##....##', '##....##', '##....##', '##....##', '##....##'],
  R: ['######..', '#######.', '##...###', '##....##', '##...###', '#######.', '######..', '##.###..', '##..###.', '##...###', '##....##'],
  I: ['####', '####', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####', '####'],
  S: ['.######.', '########', '##....##', '##......', '#######.', '.#######', '......##', '##....##', '##....##', '########', '.######.'],
  T: ['########', '########', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...'],
  M: ['##......##', '###....###', '####..####', '##########', '##.####.##', '##..##..##', '##......##', '##......##', '##......##', '##......##', '##......##'],
  A: ['...##...', '..####..', '..####..', '.##..##.', '.##..##.', '##....##', '########', '########', '##....##', '##....##', '##....##'],
  E: ['#######', '#######', '##.....', '##.....', '######.', '######.', '##.....', '##.....', '##.....', '#######', '#######'],
  V: ['##....##', '##....##', '##....##', '##....##', '.##..##.', '.##..##.', '.##..##.', '..####..', '..####..', '...##...', '...##...'],
  D: ['######..', '#######.', '##...###', '##....##', '##....##', '##....##', '##....##', '##....##', '##...###', '#######.', '######..'],
  L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######', '#######'],
  Y: ['##....##', '##....##', '.##..##.', '.##..##.', '..####..', '..####..', '...##...', '...##...', '...##...', '...##...', '...##...'],
  N: ['##....##', '###...##', '####..##', '####..##', '##.##.##', '##.##.##', '##..####', '##..####', '##...###', '##....##', '##....##'],
  O: ['..####..', '.######.', '###..###', '##....##', '##....##', '##....##', '##....##', '##....##', '###..###', '.######.', '..####..'],
  W: ['##......##', '##......##', '##......##', '##......##', '##......##', '##..##..##', '##.####.##', '##########', '####..####', '###....###', '##......##'],
  P: ['######..', '#######.', '##...###', '##....##', '##...###', '#######.', '######..', '##......', '##......', '##......', '##......'],
  U: ['##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '###..###', '.######.', '..####..'],
  ' ': ['....', '....', '....', '....', '....', '....', '....', '....', '....', '....', '....'],
};

/**
 * Build a line of display lettering. Returns one canvas per letter plus layout so the
 * caller can animate letters individually (drop-in, bounce, shine).
 * style: 'gold' (logo), 'frost' (area card)
 */
export function displayText(str, { scale = 2, style = 'gold', seed = 7, snow = true } = {}) {
  const rnd = rng(seed);
  const letters = [];
  let x = 0;
  const gap = scale === 2 ? 2 : 1;
  for (const ch of str) {
    const gl = BIG[ch];
    if (!gl) continue;
    const gw = gl[0].length, gh = gl.length;
    if (ch === ' ') { x += gw * scale + gap; continue; }
    let mask = new Pix(gw, gh);
    const fill = u32('#ffffff');
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (gl[j][i] === '#') mask.d[j * gw + i] = fill;
    if (scale === 2) mask = scale2x(mask);
    const pad = 4; // room for snow cap, outline and shadow
    const w = mask.w + pad * 2, h = mask.h + pad * 2 + 2;
    const px = new Pix(w, h);
    const ramp = style === 'gold'
      ? [P.gold0, P.gold0, P.gold1, P.gold1, P.gold2, P.gold2, P.gold3]
      : [P.snow0, P.snow1, P.snow1, P.snow2, P.snow2, P.snow3, P.snow3];
    for (let j = 0; j < mask.h; j++)
      for (let i = 0; i < mask.w; i++) {
        if (!mask.d[j * mask.w + i]) continue;
        const t = j / (mask.h - 1);
        let k = Math.min(ramp.length - 1, Math.floor(t * ramp.length));
        // bevel: light on the upper-left edge, shade on the lower-right
        const up = mask.get(i, j - 1), lf = mask.get(i - 1, j), dn = mask.get(i, j + 1), rt = mask.get(i + 1, j);
        if (!up || !lf) k = Math.max(0, k - 2);
        else if (!dn || !rt) k = Math.min(ramp.length - 1, k + 2);
        px.set(pad + i, pad + j, ramp[k]);
      }
    if (snow) {
      // snow settles on every top edge; outer ledges get a thicker cap
      for (let i = 0; i < mask.w; i++) {
        for (let j = 0; j < mask.h; j++) {
          if (!mask.get(i, j) || mask.get(i, j - 1)) continue;
          const open = j === 0 || !mask.get(i, j - 2);
          const outer = j <= scale * 2;
          if (!open) continue;
          const th = outer ? (scale === 2 ? 2 + (rnd() < 0.35 ? 1 : 0) : 1) : 1;
          for (let k = 0; k < th; k++) px.set(pad + i, pad + j - 1 - k + (outer ? 1 : 1), k === 0 && outer && th > 1 ? P.snow2 : P.snow0);
          if (outer) px.set(pad + i, pad + j - th + 1, P.snow0);
          if (outer && rnd() < 0.16) px.set(pad + i, pad + j + 1, P.snow1); // drip
        }
      }
    }
    // dark keyline and a soft drop shadow so the logo reads over any sky
    const body = px.clone();
    px.outline(P.ink, true);
    const out = new Pix(w, h);
    const sh = u32(P.ink2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (px.d[j * w + i]) out.set(i + 1, j + 2, sh);
    out.blit(px, 0, 0);
    out.blit(body, 0, 0);
    letters.push({ ch, canvas: out.toCanvas(), x: x - pad, y: -pad, w: mask.w, h: mask.h });
    x += mask.w + gap;
  }
  return { letters, width: x - gap, height: 11 * scale };
}

/** Rounded key cap with a legend, for control hints. */
const capCache = new Map();
export function keycap(label) {
  let c = capCache.get(label);
  if (c) return c;
  const tw = textWidth(label);
  const w = Math.max(11, tw + 6), h = 12;
  const px = new Pix(w, h);
  px.rect(1, 0, w - 2, h - 1, P.ink);
  px.rect(0, 1, w, h - 3, P.ink);
  px.rect(1, 1, w - 2, h - 4, P.cream0);
  px.rect(1, h - 3, w - 2, 1, P.cream2);
  px.rect(1, h - 2, w - 2, 1, P.ink);
  px.rect(2, 1, w - 4, 1, P.snow0);
  let x = Math.floor((w - tw) / 2);
  for (const ch of label) {
    const gl = SMALL[ch] || SMALL['?'];
    for (let j = 0; j < 7; j++) for (let i = 0; i < gl[j].length; i++) if (gl[j][i] === '#') px.set(x + i, 2 + j, P.ink2);
    x += gl[0].length + 1;
  }
  // knock the corners out so the cap reads as rounded
  c = px.toCanvas();
  capCache.set(label, c);
  return c;
}

export { mk };
