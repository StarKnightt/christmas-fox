// The one street. Pure data plus the two collision queries (heightmap ground and
// one-way platform tops). No pits, no walls: the level can always be finished.
export const VW = 320, VH = 180;
export const W = 3822;      // world width in pixels
export const GY = 152;      // base snow line

// Snowdrifts: [centre x, half width, height]
const BUMPS = [
  [312, 22, 5], [452, 46, 14], [600, 30, 6], [714, 16, 4], [852, 20, 5],
  [1264, 52, 17], [1400, 26, 5], [1548, 22, 7], [1790, 34, 8], [1962, 40, 12],
  [2540, 44, 12], [2802, 26, 7], [2856, 62, 21], [2930, 30, 9], [3086, 30, 6],
  [3300, 36, 5], [3822, 30, 7],
];

const groundCache = new Int16Array(W + 1);
for (let x = 0; x <= W; x++) {
  let h = 0;
  for (const [cx, hw, bh] of BUMPS) {
    const d = Math.abs(x - cx);
    if (d < hw) h += bh * 0.5 * (1 + Math.cos((Math.PI * d) / hw));
  }
  groundCache[x] = Math.round(GY - h);
}
export function groundAt(x) {
  x = Math.round(x);
  return groundCache[x < 0 ? 0 : x > W ? W : x];
}

/**
 * Houses. Geometry is local to the left wall; roofs are hipped so the snowy ridge is a
 * flat place to stand. main = the window the family waves from.
 */
export const HOUSES = [
  {
    id: 0, x: 206, w: 86, wallH: 32, roofH: 23, inset: 9, wall: 'plank', tone: 'blue', roof: 'brown',
    door: { x: 30, c: 'plum' }, wins: [{ x: 52, y: 9, w: 17, h: 14, main: true, shutters: true }, { x: 8, y: 10, w: 11, h: 12 }],
    chimney: { x: 60, w: 9, h: 12 }, lantern: 45, family: 0,
  },
  {
    id: 1, x: 906, w: 92, wallH: 34, roofH: 24, inset: 10, wall: 'timber', tone: 'cream', roof: 'red',
    door: { x: 14, c: 'teal' }, awning: true, wins: [{ x: 40, y: 10, w: 17, h: 14, main: true }, { x: 67, y: 11, w: 11, h: 12, box: true }],
    chimney: { x: 18, w: 9, h: 13 }, lantern: 30, family: 1,
  },
  {
    id: 2, x: 1606, w: 98, wallH: 33, roofH: 25, inset: 10, wall: 'brick', tone: 'brick', roof: 'plum',
    door: { x: 42, c: 'sage' }, awning: true, wins: [{ x: 9, y: 9, w: 17, h: 14, main: true, shutters: true }, { x: 79, y: 10, w: 13, h: 13, cat: true, box: true }],
    chimney: { x: 70, w: 10, h: 13 }, lantern: 37, family: 2, dormer: 22,
  },
  {
    id: 3, x: 2276, w: 94, wallH: 32, roofH: 24, inset: 9, wall: 'plank', tone: 'sage', roof: 'brown',
    door: { x: 58, c: 'navy' }, wins: [{ x: 12, y: 9, w: 17, h: 14, main: true, box: true }, { x: 36, y: 10, w: 11, h: 12 }],
    chimney: { x: 62, w: 9, h: 13 }, lantern: 53, family: 3,
  },
  {
    id: 4, x: 3140, w: 98, wallH: 34, roofH: 25, inset: 10, wall: 'timber', tone: 'pink', roof: 'teal',
    door: { x: 34, c: 'plum' }, awning: true, wins: [{ x: 58, y: 10, w: 17, h: 14, main: true, shutters: true }, { x: 10, y: 11, w: 11, h: 12, box: true }],
    chimney: { x: 16, w: 9, h: 14 }, lantern: 52, family: 4, dormer: 62,
  },
];
export const DOOR_W = 13, DOOR_H = 19;
for (const h of HOUSES) {
  h.doorCX = h.x + h.door.x + DOOR_W / 2;
  h.ridgeY = GY - h.wallH - h.roofH;
  h.eaveY = GY - h.wallH;
  h.delivered = false;
}

/**
 * Props. Each one may contribute a one-way platform top (plat: [dx, height, width]).
 * layer 'back' is painted behind the snow line, 'front' sits on it.
 */
export const PROPS = [
  // the start of the lane, and house 1
  { t: 'fence', x: 0, w: 18 },
  { t: 'sign', x: 34 },
  { t: 'bush', x: 60, s: 1 },
  { t: 'lamp', x: 122, lit: true },
  { t: 'sled', x: 150, plat: [1, 7, 20] },
  { t: 'pole', x: 176 },
  { t: 'pine', x: 190, h: 38 },
  { t: 'mailbox', x: 300 },
  { t: 'fence', x: 336, w: 50, plat: [0, 12, 50] },
  // the long drift between houses 1 and 2
  { t: 'lamp', x: 404, lit: true },
  { t: 'pine', x: 428, h: 44 },
  { t: 'pole', x: 484 },
  { t: 'bench', x: 516, plat: [0, 9, 24] },
  { t: 'pine', x: 560, h: 36 },
  { t: 'bush', x: 584, s: 1 },
  { t: 'lamp', x: 606, lit: true },
  { t: 'sled', x: 636, plat: [1, 7, 20] },
  { t: 'pole', x: 672 },
  { t: 'snowman', x: 714 },
  { t: 'fence', x: 732, w: 26, plat: [0, 12, 26] },
  // present 2 is up in the big pine: crates, then two boughs
  { t: 'woodpile', x: 762, plat: [0, 10, 22] },
  { t: 'crates', x: 786, n: 2, plat: [0, 25, 14] },
  { t: 'bigpine', x: 828, plat: [-17, 44, 34], plat2: [-11, 62, 22] },
  { t: 'lamp', x: 876, lit: true },
  { t: 'bush', x: 890, s: 0 },
  // house 2 and the cocoa stall; present 3 is on the birdhouse past its roof
  { t: 'barrel', x: 1012, plat: [0, 13, 12] },
  { t: 'crates', x: 1030, n: 1, plat: [0, 13, 14] },
  { t: 'stall', x: 1052, plat: [-2, 34, 58] },
  { t: 'pole', x: 1120 },
  { t: 'birdhouse', x: 1138, plat: [-7, 49, 16] },
  { t: 'fence', x: 1156, w: 50, plat: [0, 12, 50] },
  // the hill between houses 2 and 3, with a snowman on top
  { t: 'pine', x: 1226, h: 40 },
  { t: 'snowman', x: 1264, big: true },
  { t: 'lamp', x: 1322, lit: true },
  { t: 'pole', x: 1352 },
  { t: 'bench', x: 1392, plat: [0, 9, 24] },
  { t: 'sled', x: 1436, plat: [1, 7, 20] },
  { t: 'pole', x: 1486 },
  { t: 'pine', x: 1512, h: 46 },
  { t: 'pine', x: 1564, h: 44 },
  { t: 'lamp', x: 1586, lit: true },
  // house 3, then a quiet stretch of garden fence and drifts
  { t: 'bush', x: 1716, s: 1 },
  { t: 'fence', x: 1732, w: 42, plat: [0, 12, 42] },
  { t: 'pine', x: 1800, h: 42 },
  { t: 'pole', x: 1826 },
  { t: 'lamp', x: 1858, lit: true },
  { t: 'bench', x: 1900, plat: [0, 9, 24] },
  { t: 'pine', x: 1928, h: 38 },
  { t: 'sled', x: 1951, plat: [1, 7, 20] },
  { t: 'pole', x: 2014 },
  // the climb to the chimney of house 4
  { t: 'woodpile', x: 2060, plat: [0, 10, 22] },
  { t: 'birdhouse', x: 2092, plat: [-7, 49, 16] },
  { t: 'bigpine', x: 2142, plat: [-17, 44, 34], plat2: [-11, 62, 22] },
  { t: 'sled', x: 2170, plat: [1, 7, 20] },
  { t: 'shed', x: 2206, plat: [-2, 36, 50] },
  { t: 'lamp', x: 2262, lit: true },
  { t: 'bush', x: 2378, s: 1 },
  { t: 'fence', x: 2392, w: 42, plat: [0, 12, 42] },
  // the stretch between houses 4 and 5: a drift, and a pine to climb for the view
  { t: 'lamp', x: 2454, lit: true },
  { t: 'pine', x: 2480, h: 42 },
  { t: 'pole', x: 2526 },
  { t: 'bench', x: 2596, plat: [0, 9, 24] },
  { t: 'bigpine', x: 2642, plat: [-17, 44, 34], plat2: [-11, 62, 22] },
  { t: 'woodpile', x: 2666, plat: [0, 10, 22] },
  { t: 'pole', x: 2700 },
  { t: 'fence', x: 2734, w: 34, plat: [0, 12, 34] },
  { t: 'pole', x: 2790 },
  { t: 'snowman', x: 2820, big: true },
  { t: 'sled', x: 2846, plat: [1, 7, 20] },
  { t: 'lamp', x: 2886, lit: true },
  { t: 'pine', x: 2918, h: 40 },
  { t: 'pole', x: 2944 },
  // present 5 is on the well roof
  { t: 'barrel', x: 2964, plat: [0, 13, 12] },
  { t: 'crates', x: 2980, n: 2, plat: [0, 25, 14] },
  { t: 'well', x: 3018, plat: [-17, 46, 34] }, // the well is drawn round its centre
  { t: 'lamp', x: 3064, lit: true },
  { t: 'pole', x: 3106 },
  { t: 'mailbox', x: 3122 },
  // house 5, and the village square
  { t: 'bush', x: 3246, s: 0 },
  { t: 'lamp', x: 3268, lit: true },
  { t: 'pole', x: 3294 },
  { t: 'bench', x: 3336, plat: [0, 9, 24] },
  { t: 'pine', x: 3382, h: 34 },
  { t: 'pole', x: 3422 },
  { t: 'snowman', x: 3446, big: true },
  { t: 'lamp', x: 3474, lit: true },
  { t: 'bench', x: 3486, plat: [0, 9, 24] },
  { t: 'pole', x: 3520 },
  { t: 'pole', x: 3708 },
  { t: 'lamp', x: 3730, lit: true },
  { t: 'pine', x: 3762, h: 42 },
  { t: 'fence', x: 3748, w: 74, plat: [0, 12, 74] },
  { t: 'pine', x: 3794, h: 50 },
];

export const TREE = { x: 3614, h: 112, w: 66 };
export const SIT_X = TREE.x - 64;
export const START_X = 100;

/** Presents: where they wait to be found. y is the surface they rest on (height above ground). */
export const PRESENTS = [
  { id: 0, x: 161, up: 7 },      // on the first sled: walk into it
  { id: 1, x: 828, up: 62 },     // up in the big pine: the crates, then two boughs
  { id: 2, x: 1139, up: 49 },    // on the birdhouse: barrel, crate, the cocoa stall roof, one more hop
  { id: 3, x: 2342, up: 69, onChimney: 3 }, // across the rooftops, on a chimney
  { id: 4, x: 3021, up: 46 },    // on the well roof
];

export function buildPlatforms() {
  const out = [];
  for (const p of PROPS) {
    const base = groundAt(p.x + (p.plat ? p.plat[0] + p.plat[2] / 2 : 0));
    p.base = groundAt(p.x);
    for (const key of ['plat', 'plat2']) {
      const pl = p[key];
      if (!pl) continue;
      const b = key === 'plat' ? base : p.base;
      out.push({ x: p.x + pl[0], y: (p.t === 'fence' || p.t === 'bigpine' ? p.base : b) - pl[1], w: pl[2], prop: p, kind: p.t });
    }
  }
  for (const h of HOUSES) {
    out.push({ x: h.x + h.inset - 2, y: h.ridgeY, w: h.w - h.inset * 2 + 4, kind: 'roof', house: h });
    out.push({ x: h.x + h.chimney.x - 1, y: h.ridgeY - h.chimney.h, w: h.chimney.w + 2, kind: 'chimney', house: h });
    if (h.awning) out.push({ x: h.x + h.door.x - 5, y: GY - 26, w: DOOR_W + 10, kind: 'awning', house: h });
  }
  return out;
}

export class Level {
  constructor() {
    this.w = W;
    this.minX = 14; this.maxX = W - 18;
    this.platforms = buildPlatforms();
    this.houses = HOUSES;
    this.props = PROPS;
    this.reset();
  }
  reset() {
    for (const h of this.houses) { h.delivered = false; h.lit = 0; h.door = { ...h.door, open: 0 }; h.t = 0; }
    this.presents = PRESENTS.map((p) => {
      const surf = p.onChimney != null
        ? HOUSES[p.onChimney].ridgeY - HOUSES[p.onChimney].chimney.h
        : groundAt(p.x) - p.up;
      return { id: p.id, x: p.x, y: surf, homeY: surf, state: 'wait', t: p.id * 0.7, vx: 0, vy: 0 };
    });
    this.delivered = 0;
  }
  groundAt(x) { return groundAt(x); }
}
