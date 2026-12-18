// The one street. Pure data plus the two collision queries (heightmap ground and
// one-way platform tops). No pits, no walls: the level can always be finished.
export const VW = 320, VH = 180;
export const W = 2452;      // world width in pixels
export const GY = 152;      // base snow line

// Snowdrifts: [centre x, half width, height]
const BUMPS = [
  [312, 22, 5], [404, 16, 4], [512, 20, 5], [868, 22, 7],
  [1432, 26, 7], [1486, 62, 21], [1560, 30, 9], [1716, 30, 6],
  [1930, 36, 5], [2452, 30, 7],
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
    id: 1, x: 566, w: 92, wallH: 34, roofH: 24, inset: 10, wall: 'timber', tone: 'cream', roof: 'red',
    door: { x: 14, c: 'teal' }, awning: true, wins: [{ x: 40, y: 10, w: 17, h: 14, main: true }, { x: 67, y: 11, w: 11, h: 12, box: true }],
    chimney: { x: 18, w: 9, h: 13 }, lantern: 30, family: 1,
  },
  {
    id: 2, x: 926, w: 98, wallH: 33, roofH: 25, inset: 10, wall: 'brick', tone: 'brick', roof: 'plum',
    door: { x: 42, c: 'sage' }, awning: true, wins: [{ x: 9, y: 9, w: 17, h: 14, main: true, shutters: true }, { x: 79, y: 10, w: 13, h: 13, cat: true, box: true }],
    chimney: { x: 70, w: 10, h: 13 }, lantern: 37, family: 2, dormer: 22,
  },
  {
    id: 3, x: 1246, w: 94, wallH: 32, roofH: 24, inset: 9, wall: 'plank', tone: 'sage', roof: 'brown',
    door: { x: 58, c: 'navy' }, wins: [{ x: 12, y: 9, w: 17, h: 14, main: true, box: true }, { x: 36, y: 10, w: 11, h: 12 }],
    chimney: { x: 62, w: 9, h: 13 }, lantern: 53, family: 3,
  },
  {
    id: 4, x: 1770, w: 98, wallH: 34, roofH: 25, inset: 10, wall: 'timber', tone: 'pink', roof: 'teal',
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
  { t: 'fence', x: 0, w: 18 },
  { t: 'sign', x: 34 },
  { t: 'bush', x: 60, s: 1 },
  { t: 'lamp', x: 122, lit: true },
  { t: 'sled', x: 150, plat: [1, 7, 20] },
  { t: 'pole', x: 176 },
  { t: 'pine', x: 190, h: 38 },
  { t: 'mailbox', x: 300 },
  { t: 'fence', x: 336, w: 50, plat: [0, 12, 50] },
  { t: 'snowman', x: 404 },
  { t: 'fence', x: 422, w: 26, plat: [0, 12, 26] },
  { t: 'woodpile', x: 450, plat: [0, 10, 22] },
  { t: 'crates', x: 474, n: 2, plat: [0, 25, 14] },
  { t: 'pole', x: 502 },
  { t: 'lamp', x: 536, lit: true },
  { t: 'bush', x: 548, s: 0 },
  { t: 'barrel', x: 672, plat: [0, 13, 12] },
  { t: 'crates', x: 690, n: 1, plat: [0, 13, 14] },
  { t: 'stall', x: 712, plat: [-2, 34, 58] },
  { t: 'pole', x: 782 },
  { t: 'fence', x: 796, w: 50, plat: [0, 12, 50] },
  { t: 'pine', x: 884, h: 44 },
  { t: 'lamp', x: 906, lit: true },
  { t: 'woodpile', x: 1030, plat: [0, 10, 22] },
  { t: 'birdhouse', x: 1062, plat: [-7, 49, 16] },
  { t: 'bigpine', x: 1112, plat: [-17, 44, 34], plat2: [-11, 62, 22] },
  { t: 'sled', x: 1140, plat: [1, 7, 20] },
  { t: 'shed', x: 1176, plat: [-2, 36, 50] },
  { t: 'lamp', x: 1232, lit: true },
  { t: 'bush', x: 1348, s: 1 },
  { t: 'fence', x: 1362, w: 42, plat: [0, 12, 42] },
  { t: 'pole', x: 1420 },
  { t: 'snowman', x: 1450, big: true },
  { t: 'sled', x: 1476, plat: [1, 7, 20] },
  { t: 'pine', x: 1548, h: 40 },
  { t: 'pole', x: 1574 },
  { t: 'barrel', x: 1594, plat: [0, 13, 12] },
  { t: 'crates', x: 1610, n: 2, plat: [0, 25, 14] },
  { t: 'well', x: 1648, plat: [-17, 46, 34] }, // the well is drawn round its centre
  { t: 'lamp', x: 1694, lit: true },
  { t: 'pole', x: 1736 },
  { t: 'mailbox', x: 1752 },
  { t: 'bush', x: 1876, s: 0 },
  { t: 'lamp', x: 1898, lit: true },
  { t: 'pole', x: 1924 },
  { t: 'bench', x: 1966, plat: [0, 9, 24] },
  { t: 'pine', x: 2012, h: 34 },
  { t: 'pole', x: 2052 },
  { t: 'snowman', x: 2076, big: true },
  { t: 'lamp', x: 2104, lit: true },
  { t: 'bench', x: 2116, plat: [0, 9, 24] },
  { t: 'pole', x: 2150 },
  { t: 'pole', x: 2338 },
  { t: 'lamp', x: 2360, lit: true },
  { t: 'pine', x: 2392, h: 42 },
  { t: 'fence', x: 2378, w: 74, plat: [0, 12, 74] },
  { t: 'pine', x: 2424, h: 50 },
];

export const TREE = { x: 2244, h: 112, w: 66 };
export const SIT_X = TREE.x - 64;
export const START_X = 100;

/** Presents: where they wait to be found. y is the surface they rest on (height above ground). */
export const PRESENTS = [
  { id: 0, x: 161, up: 7 },      // on the first sled: walk into it
  { id: 1, x: 481, up: 25 },     // on the crate stack: one jump
  { id: 2, x: 742, up: 34 },     // on the cocoa stall roof: a little staircase
  { id: 3, x: 1312, up: 69, onChimney: 3 }, // across the rooftops, on a chimney
  { id: 4, x: 1651, up: 46 },    // on the well roof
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
