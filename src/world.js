// Composes the static play layer once: back props, houses, the snow ground with baked
// contact shadows, then the props that stand on the snow. Also lays out the ropes of lights.
import { P } from './pal.js';
import { Pix, rng, bayer, band, clamp, mk } from './pix.js';
import { W, VH, GY, groundAt, HOUSES, PROPS, TREE, DOOR_W } from './level.js';
import { paintHouse, paintProp, paintTree, presentCanvases, BULB_COLORS } from './art.js';
import { relight, lampLight, houseLight, doorLight, treeLight } from './light.js';

/** How bright a lamp burns before the house beside it has had its present. */
export const LAMP_DIM = 0.5;

const BACK = new Set(['pine', 'bigpine', 'pole', 'lamp', 'bush', 'birdhouse']);
const DYNAMIC = new Set(['sled', 'snowman']);

function paintGround(shadows) {
  const top = GY - 26, h = VH - top;
  const px = new Pix(W, h);
  const r = rng(321);
  for (let x = 0; x < W; x++) {
    const gy = groundAt(x) - top;
    const slope = groundAt(x + 3) - groundAt(x - 3); // >0: falling to the right (faces right, shaded)
    for (let y = gy; y < h; y++) {
      const d = y - gy;
      let c;
      if (d === 0) c = slope > 1 ? P.snow1 : P.snow0;
      else if (d === 1) c = slope > 1 ? P.snow2 : slope < -1 ? P.snow0 : (bayer(x, y) < 0.6 ? P.snow0 : P.snow1);
      else if (d < 5) c = slope > 1 ? P.snow2 : bayer(x, y) < 0.25 + d * 0.1 ? P.snow2 : P.snow1;
      else {
        const t = clamp((d - 5) / 22, 0, 1);
        c = band(t * 0.9, x, y) ? P.snow3 : P.snow2;
      }
      px.set(x, y, c);
    }
  }
  // soft hollows and wind ripples
  for (let k = 0; k < 520; k++) {
    const x = Math.floor(r() * W), gy = groundAt(x) - top, y = gy + 3 + Math.floor(r() * 16), len = 3 + Math.floor(r() * 9);
    for (let i = 0; i < len; i++) px.set(x + i, y, y - gy < 7 ? P.snow1 : P.snow3);
    if (r() < 0.5) for (let i = 1; i < len - 1; i++) px.set(x + i, y - 1, P.snow0);
  }
  // contact shadows under everything that stands on the snow
  for (const [sx, sw, depth] of shadows) {
    for (let i = -2; i < sw + 2; i++) {
      const x = sx + i;
      const gy = groundAt(x) - top;
      const edge = i < 0 || i >= sw;
      for (let d = 0; d < depth; d++) {
        if (edge && (d > 0 || bayer(x, d) < 0.5)) continue;
        if (d === depth - 1 && bayer(x, gy + d) < 0.5) continue;
        px.set(x, gy + d, d === 0 ? P.snow3 : P.snow2);
      }
    }
  }
  // a few stepping stones leading to each door
  for (const h of HOUSES) {
    const cx = h.doorCX;
    for (const [dx, dy] of [[-4, 4], [3, 7], [-2, 11], [5, 14]]) {
      const x = Math.round(cx + dx), y = GY - top + dy;
      px.rect(x - 2, y, 5, 2, P.stone1); px.rect(x - 1, y - 1, 3, 1, P.stone0); px.rect(x - 2, y + 1, 5, 1, P.stone2);
      px.set(x - 2, y, P.snow0); px.set(x + 2, y, P.snow1);
    }
  }
  return { canvas: px.toCanvas(), top };
}

/** The house whose middle is closest to x, or -1 if none is within reach. */
function nearestHouse(x, reach = 1e9) {
  let best = -1, bd = reach;
  for (const h of HOUSES) { const d = Math.abs(x - (h.x + h.w / 2)); if (d < bd) { bd = d; best = h.id; } }
  return best;
}

/** Catenary ropes of bulbs strung between poles and eaves, down the whole street. */
function buildStrings() {
  const anchors = [];
  for (const p of PROPS) {
    if (p.t === 'pole') anchors.push({ x: p.x + 1, y: groundAt(p.x) - 56 });
    if (p.t === 'birdhouse') anchors.push({ x: p.x + 1, y: groundAt(p.x) - 38 }); // under the box, on the post
  }
  for (const h of HOUSES) {
    anchors.push({ x: h.x - 5, y: h.eaveY - 2, house: h, side: 0 });
    anchors.push({ x: h.x + h.w + 5, y: h.eaveY - 2, house: h, side: 1 });
  }
  anchors.sort((a, b) => a.x - b.x);
  const wires = [], bulbs = [];
  let ci = 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    const dist = b.x - a.x;
    if (a.house && b.house && a.house === b.house) {
      // along the eave: bulbs tucked under the lip of snow
      for (let x = a.x + 6; x < b.x - 3; x += 6) bulbs.push({ x, y: a.y + 4, col: ci++ % BULB_COLORS.length, eave: true, hid: a.house.id });
      continue;
    }
    if (dist > 250) continue;
    const sag = clamp(dist * 0.075, 4, 13);
    const pts = [];
    for (let x = a.x; x <= b.x; x++) {
      const t = (x - a.x) / dist;
      pts.push([x, Math.round(a.y + (b.y - a.y) * t + sag * 4 * t * (1 - t))]);
    }
    wires.push(pts);
    for (let k = 5; k < pts.length - 4; k += 7) bulbs.push({ x: pts[k][0], y: pts[k][1] + 1, col: ci++ % BULB_COLORS.length, hid: nearestHouse(pts[k][0], 230) });
  }
  // two garlands swoop from the top of the big tree down to the poles either side of the square
  const treeTop = GY - TREE.h + 9;
  for (const side of [-1, 1]) {
    const a = anchors
      .filter((q) => !q.house && (side < 0 ? q.x < TREE.x - 40 : q.x > TREE.x + 40))
      .sort((p, q) => Math.abs(p.x - TREE.x) - Math.abs(q.x - TREE.x))[0];
    if (!a) continue;
    const dist = Math.abs(a.x - TREE.x), pts = [];
    for (let i = 0; i <= dist; i++) {
      const t = i / dist;
      pts.push([TREE.x + side * i, Math.round(treeTop + (a.y - treeTop) * t + 34 * t * (1 - t))]);
    }
    wires.push(pts);
    for (let k = 6; k < pts.length - 3; k += 7) bulbs.push({ x: pts[k][0], y: pts[k][1] + 1, col: ci++ % BULB_COLORS.length });
  }
  // anything behind the big tree's silhouette stays hidden
  const out = [];
  for (const b of bulbs) {
    const up = clamp((b.y - (GY - TREE.h)) / (TREE.h - 12), 0, 1);
    if (Math.abs(b.x - TREE.x) < 3 + up * (TREE.w / 2) && b.y < GY) continue;
    // hd: how far the bulb is from its house's door, so the light can run out along the wire
    const hd = b.hid >= 0 ? Math.abs(b.x - HOUSES[b.hid].doorCX) : 0;
    out.push({ hid: -1, ...b, hd, d: Math.abs(b.x - TREE.x), ph: (b.x * 0.37) % 6.28 });
  }
  return { wires, bulbs: out };
}

export function buildWorld() {
  const [canvas, g] = mk(W, VH);
  const houses = HOUSES.map((h) => ({ spec: h, ...paintHouse(h) }));
  const tree = paintTree(TREE);
  const strings = buildStrings();
  const dyn = [], lamps = [], lanterns = [];
  const shadows = [];

  const props = PROPS.map((p) => ({ p, art: paintProp(p, groundAt(p.x) + (p.t === 'fence' || p.t === 'pine' || p.t === 'bigpine' || p.t === 'bush' ? 1 : 0)) }));
  for (const { p, art } of props) {
    if (BACK.has(p.t)) g.drawImage(art.canvas, art.x, art.y);
    if (p.t === 'lamp') lamps.push({ x: p.x + 1, y: groundAt(p.x) - 44, gx: p.x + 1, gy: groundAt(p.x), house: nearestHouse(p.x), lv: LAMP_DIM });
    if (p.t === 'stall') lanterns.push({ x: p.x + 46.5, y: groundAt(p.x) - 21 });
    if (!BACK.has(p.t) || p.t === 'lamp' || p.t === 'pole' || p.t === 'birdhouse') {
      const fp = { fence: [0, p.w], sled: [1, 19], crates: [1, 13], barrel: [1, 12], woodpile: [1, 22], snowman: [-6, 13], mailbox: [-1, 4], sign: [-1, 4], bench: [0, 24], shed: [0, 46], stall: [0, 54], well: [-12, 25], lamp: [-2, 6], pole: [-2, 6], birdhouse: [-2, 6] }[p.t];
      if (fp) shadows.push([p.x + fp[0], fp[1], p.t === 'shed' || p.t === 'stall' || p.t === 'well' ? 3 : 2]);
    }
  }
  // ropes of lights: thin dark wire, bulbs dim until the finale
  g.fillStyle = P.ink3;
  for (const w of strings.wires) for (const [x, y] of w) g.fillRect(x, y, 1, 1);
  for (const h of houses) { g.drawImage(h.canvas, h.wx, h.wy); shadows.push([h.spec.x - 1, h.spec.w + 2, 3]); }
  for (const b of strings.bulbs) {
    g.fillStyle = P.bulbOff2; g.fillRect(b.x, b.y, 1, 1);
    g.fillStyle = P.bulbOff; g.fillRect(b.x, b.y + 1, 1, 1);
  }
  shadows.push([TREE.x - 10, 20, 3]);
  const ground = paintGround(shadows);
  g.drawImage(ground.canvas, 0, ground.top);
  g.drawImage(tree.unlit, tree.wx, tree.wy);
  for (const { p, art } of props) {
    if (BACK.has(p.t)) continue;
    if (DYNAMIC.has(p.t)) { dyn.push({ p, art, sq: 0, sv: 0, wob: 0, wv: 0 }); continue; }
    g.drawImage(art.canvas, art.x, art.y);
  }
  // a lip of snow in front of every base so things sit in the drift, not on it
  const lip = (x0, x1) => {
    for (let x = x0; x < x1; x++) {
      const gy = groundAt(x);
      if (bayer(x, 0) < 0.7) { g.fillStyle = P.snow0; g.fillRect(x, gy - 1, 1, 1); }
    }
  };
  for (const { p, art } of props) if (!BACK.has(p.t) && !DYNAMIC.has(p.t) && p.t !== 'fence') lip(art.x + 1, art.x + art.w - 1);
  for (const h of houses) { lip(h.spec.x - 2, h.spec.x + h.spec.door.x - 2); lip(h.spec.x + h.spec.door.x + DOOR_W + 2, h.spec.x + h.spec.w + 2); }
  lip(TREE.x - 11, TREE.x + 11);

  // ---- light, painted into the street (see light.js)
  const src = g.getImageData(0, 0, W, VH);
  for (const l of lamps) l.k = lampLight(l);
  const lampsAt = (level) => (x, y) => { let k = 0; for (const l of lamps) k = Math.max(k, l.k(x, y) * level(l)); return k; };
  const dim = lampsAt(() => LAMP_DIM);
  // every lamp burns low from the start: that much is simply part of the painting
  g.putImageData(relight(src, 0, 0, W, VH, dim).c.getContext('2d').getImageData(0, 0, W, VH), 0, 0);
  for (const a of houses) {
    const hk = houseLight(a), dk = doorLight(a), id = a.spec.id;
    const x0 = a.spec.x - 40, y0 = a.spec.eaveY - 10, w = a.spec.w + 80, h = VH - y0;
    const mine = lampsAt((l) => (l.house === id ? 1 : LAMP_DIM));
    a.glow = relight(src, x0, y0, w, h, (x, y) => dim(x, y) + hk(x, y), hk);
    a.doorGlow = relight(src, x0, y0, w, h, (x, y) => mine(x, y) + hk(x, y) + dk(x, y), dk);
  }
  // a lamp turns up once the house beside it is lit
  for (const l of lamps) {
    const hk = houseLight(houses[l.house]);
    const full = lampsAt((q) => (q === l ? 1 : LAMP_DIM));
    l.boost = relight(src, l.x - 54, l.y - 46, 108, VH - (l.y - 46), (x, y) => full(x, y) + hk(x, y), l.k);
  }
  const tk = treeLight(TREE.x, GY - TREE.h);
  const near = lampsAt(() => 1);
  tree.glow = relight(src, TREE.x - 130, GY - TREE.h - 20, 260, VH - (GY - TREE.h - 20), (x, y) => near(x, y) + tk(x, y), tk);

  return { canvas, houses, tree, strings, dyn, lamps, lanterns, presents: presentCanvases() };
}
