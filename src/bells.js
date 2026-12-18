// Bells on the strings of lights. The fox rings one by jumping up under it; a rung bell turns
// gold and stays gold. They give the walks between the houses something to do.
import { P } from './pal.js';
import { groundAt, HOUSES, PROPS, PRESENTS } from './level.js';

const DROP = 8;          // from the knot on the wire down to the bell's lip
const LIP = [20, 46];    // lip height above the snow: too high to walk into (the fox is 15), in reach of a jump (41 more)

/** Nothing here that a bell would crowd: a present, a lamp head, a roof to stand on, a big pine. */
function clear(x) {
  if (PRESENTS.some((q) => Math.abs(q.x - x) < 18)) return false;
  for (const p of PROPS) {
    if (p.t === 'bigpine' && Math.abs(x - p.x) < 26) return false;
    if (p.t === 'lamp' && Math.abs(x - (p.x + 1)) < 12) return false;
    if (p.plat && p.plat[1] >= 14 && x > p.x + p.plat[0] - 8 && x < p.x + p.plat[0] + p.plat[2] + 8) return false;
  }
  return true;
}

/**
 * Where the bells hang. One at the low point of each span of wire between the first house and
 * the last (two on a span of 150 px or more), wherever a jump from the snow reaches it, and one at the tip
 * of each big pine that holds no present. x = centre column, y = the knot.
 */
export function buildBells(wires) {
  const out = [];
  const x0 = HOUSES[0].x + HOUSES[0].w + 12, x1 = HOUSES[4].x - 12;
  for (const pts of wires) {
    const n = pts.length - 1;
    if (n < 84) continue;
    for (const u0 of n >= 150 ? [0.32, 0.68] : [0.5]) {
      for (const du of [0, -0.06, 0.06, -0.12, 0.12]) {
        const [x, wy] = pts[Math.round((u0 + du) * n)];
        const lip = groundAt(x) - (wy + DROP);
        if (x < x0 || x > x1 || lip < LIP[0] || lip > LIP[1] || !clear(x)) continue;
        if (out.some((b) => Math.abs(b.x - x) < 40)) continue;
        out.push({ x, y: wy + 1 });
        break;
      }
    }
  }
  for (const p of PROPS) {
    if (p.t === 'bigpine' && !PRESENTS.some((q) => Math.abs(q.x - p.x) < 20)) out.push({ x: p.x, y: groundAt(p.x) - 89, top: true });
  }
  return out.sort((a, b) => a.x - b.x);
}

export const BELL_DROP = DROP;

/**
 * One bell. sw = how far the lip has swung, in pixels. A bell not yet rung is pale pewter,
 * a rung one is gold: the only warm things on a cold stretch of street are the ones the
 * player has touched.
 */
export function drawBell(g, x, y, sw, gold) {
  const a = Math.round(sw * 0.5), b = Math.round(sw);
  const edge = P.ink2, body = gold ? P.gold1 : P.stone0, hi = gold ? P.gold0 : P.snow1, sh = gold ? P.gold3 : P.stone2;
  // outline first, then the bell on top of it
  g.fillStyle = edge;
  g.fillRect(x - 2 + a, y + 1, 5, 3);
  g.fillRect(x - 3 + b, y + 3, 7, 4);
  g.fillRect(x - 1 + b, y + 7, 3, 2);
  // the bow it hangs by
  g.fillStyle = P.red1; g.fillRect(x - 1, y, 3, 1);
  g.fillStyle = P.red0; g.fillRect(x, y, 1, 1);
  // crown, waist and lip
  g.fillStyle = body;
  g.fillRect(x - 1 + a, y + 2, 3, 2);
  g.fillRect(x - 2 + b, y + 4, 5, 2);
  g.fillStyle = hi;
  g.fillRect(x - 1 + a, y + 2, 1, 2);
  g.fillRect(x - 2 + b, y + 4, 1, 1);
  g.fillStyle = sh;
  g.fillRect(x + 1 + a, y + 3, 1, 1);
  g.fillRect(x - 2 + b, y + 5, 5, 1);
  // the clapper
  g.fillStyle = gold ? P.gold2 : P.stone1;
  g.fillRect(x + b, y + 7, 1, 1);
}
