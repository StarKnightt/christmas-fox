// The fox: frame-by-frame poses composed from hand-drawn parts, plus spring-driven tail,
// scarf and carried present so every move has follow-through. Also the controller.
import { P } from './pal.js';
import { Pix, mk, clamp, lerp } from './pix.js';

export const FW = 52, FH = 44, AX = 27, AY = 38; // sprite buffer and its feet anchor

const M = {
  o: P.fox, l: P.foxL, d: P.foxD, b: P.foxB, B: P.foxBB, w: P.foxW, c: P.foxC, k: P.eye,
  r: P.red1, R: P.red2, p: P.red0, n: '#4a2b4f',
};

// Head, facing right. 11 x 9, ears included.
const HEAD = [
  '..b...b....',
  '.bob.bdb...',
  '.oloooooo..',
  'ollooooooo.',
  'ooooooowko.',
  'ooooowwkwwn',
  'cwwwwwwwww.',
  '.cwwwwwc...',
  '...........',
];
const HEAD_EARS_BACK = [
  '...........',
  'bb..bb.....',
  'boloodooo..',
  'ollooooooo.',
  'ooooooowko.',
  'ooooowwkwwn',
  'cwwwwwwwww.',
  '.cwwwwwc...',
  '...........',
];
function headRows(kind, earsBack) {
  const rows = (earsBack ? HEAD_EARS_BACK : HEAD).slice();
  if (kind === 'blink') {
    rows[4] = 'oooooooooo.';
    rows[5] = 'ooooowkkwwn';
  } else if (kind === 'happy') {
    rows[4] = 'oooooookoo.';
    rows[5] = 'ooooowkwkwn';
  } else if (kind === 'flick' && !earsBack) {
    // the near ear dips for a frame or two
    rows[0] = '..b........';
    rows[1] = '.bob.bbb...';
  } else if (kind === 'up') {
    // wide-eyed, looking up
    rows[3] = rows[3].slice(0, 8) + 'k' + rows[3].slice(9);
    rows[4] = 'ooooooowko.';
    rows[5] = 'ooooowwwwwn';
  }
  return rows;
}

// Sitting body, x -7..3, y -11..-1
const SIT = [
  '......oooo.',
  '.....ooooww',
  '....oooowww',
  '...ooooowww',
  '..oloooowww',
  '.olooooooww',
  'ooooooooodw',
  'oooooooddow',
  'doooooodbb.',
  'dooooood.bb',
  '.dddbbb..bb',
];

export const PRESENT_STYLES = [
  { box: P.red1, dark: P.red2, lite: P.red0, rib: P.gold1, ribD: P.gold3 },
  { box: P.blue1, dark: P.blue2, lite: P.blue0, rib: P.foxW, ribD: P.foxC },
  { box: P.leaf1, dark: P.leaf2, lite: P.leaf0, rib: P.red1, ribD: P.red2 },
  { box: P.purple1, dark: P.purple2, lite: P.purple0, rib: P.gold1, ribD: P.gold3 },
  { box: P.gold1, dark: P.gold3, lite: P.gold0, rib: P.red1, ribD: P.red2 },
];

/** 7x8 wrapped present with a bow. Shared by world pickups, the carried one and the HUD. */
export function paintPresent(px, x, y, style) {
  const s = PRESENT_STYLES[style % PRESENT_STYLES.length];
  px.rect(x, y + 2, 7, 6, s.box);
  px.rect(x, y + 2, 7, 1, s.lite);
  px.rect(x, y + 7, 7, 1, s.dark);
  px.rect(x + 6, y + 3, 1, 5, s.dark);
  px.rect(x + 3, y + 2, 1, 6, s.rib);
  px.rect(x, y + 4, 7, 1, s.rib);
  px.set(x + 3, y + 7, s.ribD);
  px.set(x + 6, y + 4, s.ribD);
  // bow
  px.set(x + 2, y, s.rib); px.set(x + 4, y, s.rib);
  px.set(x + 1, y + 1, s.rib); px.set(x + 2, y + 1, s.ribD); px.set(x + 3, y + 1, s.rib);
  px.set(x + 4, y + 1, s.ribD); px.set(x + 5, y + 1, s.rib);
}

// ---------------------------------------------------------------- poses
// legs: [hipX, hipY, footX, footY]; order: farHind, farFront, nearHind, nearFront
const L_STAND = [[-4, -4, -4, -1], [0, -4, 0, -1], [-6, -4, -6, -1], [2, -4, 2, -1]];
const RUN = [
  // extended, airborne
  { by: -1, bw: 11, hx: 1, hy: -1, legs: [[-5, -5, -7, -3], [1, -5, 3, -3], [-6, -5, -9, -3], [2, -5, 5, -3]] },
  // front feet land
  { by: 0, bw: 11, hx: 1, hy: 0, legs: [[-5, -4, -7, -3], [1, -4, 3, -1], [-6, -4, -9, -3], [2, -4, 5, -1]] },
  // front support, hind swinging through
  { by: 0, bw: 11, hx: 1, hy: 1, legs: [[-4, -4, -4, -2], [0, -4, 0, -1], [-6, -4, -6, -3], [2, -4, 2, -1]] },
  // gathered
  { by: -1, bw: 10, hx: 0, hy: 0, legs: [[-4, -5, -2, -1], [0, -5, -1, -3], [-5, -5, -3, -1], [2, -5, 1, -3]] },
  // hind push
  { by: -1, bw: 11, hx: 1, hy: -1, legs: [[-4, -5, -5, -1], [1, -5, 3, -4], [-6, -5, -6, -1], [2, -5, 5, -4]] },
  // launch
  { by: -2, bw: 11, hx: 1, hy: -2, legs: [[-5, -6, -7, -3], [1, -6, 4, -4], [-6, -6, -8, -2], [2, -6, 6, -4]] },
];
const POSES = {
  idle0: { by: 0, bw: 11, hx: 0, hy: 0, legs: L_STAND },
  idle1: { by: 0, bw: 11, bh: 5, hx: 0, hy: 1, legs: L_STAND },
  jump: { by: -1, bw: 11, hx: 1, hy: -2, legs: [[-4, -5, -5, 0], [1, -5, 3, -4], [-6, -5, -7, 1], [2, -5, 5, -4]] },
  apex: { by: -1, bw: 10, hx: 0, hy: -1, legs: [[-4, -5, -3, -2], [0, -5, 1, -3], [-5, -5, -5, -2], [2, -5, 3, -3]] },
  fall: { by: -1, bw: 11, hx: 1, hy: 0, legs: [[-5, -5, -7, -4], [1, -5, 3, -1], [-6, -5, -9, -4], [2, -5, 5, 0]] },
  land: { by: 1, bw: 12, bh: 5, hx: 1, hy: 2, legs: [[-4, -3, -5, -1], [0, -3, 1, -1], [-6, -3, -7, -1], [2, -3, 4, -1]] },
  crouch: { by: 1, bw: 12, bh: 5, hx: 0, hy: 2, legs: [[-4, -3, -4, -1], [0, -3, 0, -1], [-6, -3, -6, -1], [2, -3, 2, -1]] },
  hop: { by: -1, bw: 11, hx: 0, hy: -2, legs: [[-4, -5, -4, -1], [0, -5, 1, -3], [-6, -5, -6, -1], [2, -5, 3, -3]] },
};

// Tail and scarf rest shapes per animation (local, facing right).
const TAIL_REST = {
  idle: [[-9, -8], [-11, -9], [-13, -11], [-14, -13]],
  run: [[-9, -9], [-11, -10], [-14, -12], [-16, -13]],
  jump: [[-9, -7], [-11, -5], [-13, -3], [-14, -2]],
  fall: [[-9, -9], [-11, -12], [-13, -14], [-14, -16]],
  sit: [[-9, -3], [-12, -3], [-14, -4], [-16, -6]],
};
const SCARF_REST = {
  idle: [[-2, -7], [-3, -5], [-3, -3]],
  run: [[-3, -9], [-6, -9], [-9, -8]],
  jump: [[-2, -6], [-3, -4], [-4, -2]],
  fall: [[-3, -10], [-5, -11], [-7, -13]],
  sit: [[-2, -7], [-3, -5], [-4, -4]],
};

export class FoxSprite {
  constructor() {
    this.px = new Pix(FW, FH);
    this.tmp = new Pix(FW, FH);
    [this.canvas, this.g] = mk(FW, FH);
    this.tail = TAIL_REST.idle.map((p) => ({ x: p[0], y: p[1], vx: 0, vy: 0 }));
    this.scarf = SCARF_REST.idle.map((p) => ({ x: p[0], y: p[1], vx: 0, vy: 0 }));
    this.pres = { y: 0, vy: 0 };
    this.rim = P.foxW;
  }

  /** Mirror the secondary chains when the fox turns, so they whip round instead of teleporting. */
  flip() {
    for (const p of this.tail) { p.x = -p.x * 0.6; p.vx = -p.vx; }
    for (const p of this.scarf) { p.x = -p.x * 0.6; p.vx = -p.vx; }
  }

  /** Advance tail, scarf and present springs. lvx/lvy are fox velocity in local (facing) space. */
  sim(dt, kind, lvx, lvy, t, wag) {
    const rest = TAIL_REST[kind] || TAIL_REST.idle;
    for (let i = 0; i < this.tail.length; i++) {
      const p = this.tail[i];
      const f = (i + 1) / this.tail.length;
      let tx = rest[i][0], ty = rest[i][1];
      tx -= lvx * 0.022 * f;
      ty -= lvy * 0.02 * f;
      // lazy idle sway, quick happy wag
      if (kind === 'idle') ty += Math.sin(t * 2.1 - i * 0.7) * 1.2 * f;
      if (kind === 'run') ty += Math.sin(t * 17 - i * 1.1) * 1.6 * f;
      if (kind === 'sit') {
        const w = Math.sin(t * (wag ? 15 : 2.2) - i * 0.5) * (wag ? 4.2 : 1.2) * f;
        ty += w - (wag ? 2.5 * f : 0);
        tx += Math.abs(w) * 0.35;
      }
      const k = lerp(520, 150, f), dmp = lerp(26, 13, f);
      p.vx += ((tx - p.x) * k - p.vx * dmp) * dt;
      p.vy += ((ty - p.y) * k - p.vy * dmp) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    const sr = SCARF_REST[kind] || SCARF_REST.idle;
    for (let i = 0; i < this.scarf.length; i++) {
      const p = this.scarf[i];
      const f = (i + 1) / this.scarf.length;
      let tx = sr[i][0], ty = sr[i][1];
      tx -= lvx * 0.03 * f;
      ty -= clamp(lvy, -220, 110) * 0.028 * f;
      if (kind === 'fall') tx += Math.sin(t * 19 - i * 1.3) * 0.9 * f; // and flutters
      if (kind === 'run') ty += Math.sin(t * 22 - i * 1.4) * 1.3 * f;
      if (kind === 'idle' || kind === 'sit') tx += Math.sin(t * 1.7 - i) * 0.6 * f;
      const k = lerp(420, 170, f), dmp = lerp(24, 12, f);
      p.vx += ((tx - p.x) * k - p.vx * dmp) * dt;
      p.vy += ((ty - p.y) * k - p.vy * dmp) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    const pr = this.pres;
    pr.vy += ((-lvy * 0.012 - pr.y) * 520 - pr.vy * 20) * dt;
    pr.y += pr.vy * dt;
    pr.y = clamp(pr.y, -2.5, 2.5);
  }

  _leg(px, l, bx, near) {
    const [hx, hy, fx, fy] = l;
    const steps = Math.max(Math.abs(fx - hx), Math.abs(fy - hy), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(hx + (fx - hx) * t) + bx, y = Math.round(hy + (fy - hy) * t);
      const c = near ? (t < 0.34 ? M.d : M.b) : M.B;
      px.set(AX + x, AY + y, c); px.set(AX + x + 1, AY + y, c);
    }
  }

  _tail(px) {
    const pts = [{ x: -7, y: -7 }, ...this.tail];
    const N = 14;
    const samples = [];
    for (let s = 0; s <= N; s++) {
      const u = (s / N) * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(u)), f = u - i;
      samples.push({ x: lerp(pts[i].x, pts[i + 1].x, f), y: lerp(pts[i].y, pts[i + 1].y, f), t: s / N });
    }
    // bushy in the middle, tapering to a pointed white tip
    const rad = (t) => (t < 0.55 ? lerp(1.6, 3.0, Math.sin((t / 0.55) * Math.PI * 0.5)) : lerp(3.0, 1.0, Math.pow((t - 0.55) / 0.45, 1.25)));
    const tip = 0.74;
    for (const s of samples) px.disc(AX + s.x, AY + s.y + 1, rad(s.t), s.t > tip ? M.c : M.d);
    for (const s of samples) px.disc(AX + s.x, AY + s.y, rad(s.t) - 0.15, s.t > tip ? M.w : M.o);
    for (const s of samples) if (s.t > 0.2 && s.t < 0.66) px.disc(AX + s.x, AY + s.y - 1, Math.max(0.6, rad(s.t) - 1.7), M.l);
  }

  _scarf(px, bx, by) {
    let ax = -1 + bx, ay = -8 + by;
    for (let i = 0; i < this.scarf.length; i++) {
      const p = this.scarf[i];
      const c = i === this.scarf.length - 1 ? M.p : i === 0 ? M.r : M.R;
      px.line(AX + ax, AY + ay, AX + p.x + bx, AY + p.y, i === this.scarf.length - 1 ? M.r : c);
      if (i === 0) px.line(AX + ax, AY + ay + 1, AX + p.x + bx, AY + p.y + 1, M.R);
      ax = p.x; ay = p.y;
    }
    const e = this.scarf[this.scarf.length - 1];
    px.set(AX + Math.round(e.x + bx), AY + Math.round(e.y), M.p);
  }

  /**
   * Compose one frame.
   * s: { anim, frame, head, earsBack, carry (style index or -1), sx, sy, dropT }
   */
  compose(s) {
    const px = this.tmp.clear();
    if (s.anim === 'sit') {
      this._tail(px);
      px.sprite(SIT, M, AX - 7, AY - 11);
      // scarf band and trailing end
      px.rect(AX + 0, AY - 10, 4, 1, M.r); px.rect(AX - 1, AY - 9, 5, 1, M.R); px.set(AX + 1, AY - 10, M.p);
      this._scarf(px, 0, -1);
      px.sprite(headRows(s.head, s.earsBack), M, AX - 2, AY - 19 + (s.bob || 0));
    } else {
      let pose;
      if (s.anim === 'run') pose = RUN[s.frame % RUN.length];
      else if (s.anim === 'idle') pose = s.frame ? POSES.idle1 : POSES.idle0;
      else pose = POSES[s.anim] || POSES.idle0;
      const by = pose.by, bw = pose.bw, bh = pose.bh || 6;
      const bx0 = -7 - (bw - 11), bTop = -4 - bh + by;
      this._leg(px, pose.legs[0], 0, false);
      this._leg(px, pose.legs[1], 0, false);
      this._tail(px);
      // torso: rounded slab with a white chest and a shaded belly
      for (let j = 0; j < bh; j++) {
        const inset = j === 0 ? 2 : j === 1 || j === bh - 1 ? 1 : 0;
        for (let i = inset; i < bw - (j === 0 ? 2 : j === bh - 1 ? 1 : 0); i++) {
          let c = M.o;
          if (j === 0 && i > 2 && i < bw - 4) c = M.l;
          if (j === bh - 1) c = M.d;
          if (j === bh - 2 && i === 0) c = M.d;
          if (i >= bw - 2 && j >= bh - 3) c = M.w;
          if (i === bw - 3 && j === bh - 1) c = M.w;
          px.set(AX + bx0 + i, AY + bTop + j, c);
        }
      }
      // scarf band at the neck, then its tail
      const nx = 0 + pose.hx, ny = -9 + by + Math.min(1, pose.hy > 0 ? 1 : 0);
      this._scarf(px, pose.hx, by);
      px.rect(AX + nx, AY + ny, 5, 1, M.r); px.rect(AX + nx, AY + ny + 1, 4, 1, M.R); px.set(AX + nx + 1, AY + ny, M.p);
      px.set(AX + nx - 1, AY + ny, M.R);
      if (s.carry >= 0) {
        const oy = Math.round(this.pres.y);
        paintPresent(px, AX - 7, AY + bTop - 8 + oy, s.carry);
      }
      this._leg(px, pose.legs[2], 0, true);
      this._leg(px, pose.legs[3], 0, true);
      px.sprite(headRows(s.head, s.earsBack), M, AX - 1 + pose.hx + (s.hdx || 0), AY - 17 + by + pose.hy);
    }
    // squash and stretch about the feet, then the light rim that keeps the fox readable
    const out = this.px.clear();
    const sx = s.sx || 1, sy = s.sy || 1;
    if (sx === 1 && sy === 1) out.d.set(px.d);
    else {
      for (let y = 0; y < FH; y++) {
        const syy = Math.round(AY + (y - AY) / sy);
        if (syy < 0 || syy >= FH) continue;
        for (let x = 0; x < FW; x++) {
          const sxx = Math.round(AX + (x - AX) / sx);
          if (sxx < 0 || sxx >= FW) continue;
          out.d[y * FW + x] = px.d[syy * FW + sxx];
        }
      }
    }
    if (this.rim) out.outline(this.rim);
    out.put(this.g);
    return this.canvas;
  }
}

// ---------------------------------------------------------------- controller
export const TUNE = {
  maxRun: 96,        // px/s
  accel: 1050,       // ground acceleration px/s^2  (top speed in ~0.09 s)
  decel: 1300,       // ground friction
  turn: 2000,        // extra push when reversing
  airAccel: 820,
  airDecel: 420,
  jumpV: 252,        // launch speed
  gUp: 760,          // gravity while rising and holding jump
  gCut: 2100,        // gravity while rising after releasing jump (variable height)
  gDown: 1180,       // gravity while falling
  hang: 0.55,        // gravity multiplier near the apex while jump is held
  hangBand: 30,
  maxFall: 300,
  coyote: 0.1,       // s
  buffer: 0.13,      // s
  halfW: 4,
};

export class Fox {
  constructor(level) {
    this.level = level;
    this.sprite = new FoxSprite();
    this.reset(70);
  }
  reset(x) {
    this.x = x; this.y = this.level.groundAt(x);
    this.vx = 0; this.vy = 0; this.face = 1;
    this.onGround = true; this.plat = null;
    this.coyote = 0; this.buf = 0; this.jumpHeld = false; this.jumping = false;
    this.anim = 'idle'; this.runPhase = 0; this.idleT = 0; this.blinkT = 2; this.blink = 0;
    this.sx = 1; this.sy = 1; this.svx = 0; this.svy = 0;
    this.landT = 0; this.fallStart = this.y;
    this.carry = -1;
    this.control = true; this.auto = null; this.sit = false; this.wag = false; this.happy = 0;
    this.dropT = -1; this.hopY = 0;
    this.t = 0; this.events = [];
    this.lookUp = false; this.nopeT = 0;
    this.lastStepFrame = -1;
    this.moved = 0; this.jumps = 0;
  }

  emit(type, data) { this.events.push({ type, ...data }); }

  /** "Not here": a quick shake of the head with the ears down. */
  nope() { this.nopeT = 0.44; this.sx = 1.08; this.sy = 0.92; }

  /** Start the little toss-and-hop that hands a present to a door. */
  startDrop(backTo = null) { this.dropT = 0; this.vx = 0; this.dropFrom = this.x; this.dropTo = backTo == null ? this.x : backTo; }

  update(dt, input) {
    const T = TUNE, L = this.level;
    this.t += dt;
    let dir = 0, jumpPressed = false, jumpHeld = false;
    if (this.auto) {
      const dx = this.auto.x - this.x;
      if (Math.abs(dx) > 2) dir = Math.sign(dx);
      else { this.auto.done = true; }
    } else if (this.control && this.dropT < 0 && !this.sit) {
      dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      jumpPressed = input.jumpPressed; jumpHeld = input.jump;
    }
    if (jumpPressed) this.buf = T.buffer; else this.buf = Math.max(0, this.buf - dt);

    // horizontal
    const target = dir * T.maxRun * (this.auto ? this.auto.speed || 1 : 1);
    if (this.onGround) {
      if (dir !== 0) {
        const a = Math.sign(this.vx) !== 0 && Math.sign(this.vx) !== dir ? T.turn : T.accel;
        this.vx = approach(this.vx, target, a * dt);
      } else this.vx = approach(this.vx, 0, T.decel * dt);
    } else {
      if (dir !== 0) this.vx = approach(this.vx, target, T.airAccel * dt);
      else this.vx = approach(this.vx, 0, T.airDecel * dt);
    }
    if (dir !== 0 && dir !== this.face) {
      if (this.onGround && Math.abs(this.vx) > 50) this.emit('skid', { x: this.x, y: this.y, dir: -dir });
      this.face = dir; this.sprite.flip();
    }
    if (dir !== 0) this.moved += dt;

    // jump (buffered, with coyote time)
    this.coyote = this.onGround ? T.coyote : Math.max(0, this.coyote - dt);
    if (this.buf > 0 && this.coyote > 0) {
      this.vy = -T.jumpV; this.onGround = false; this.plat = null;
      this.coyote = 0; this.buf = 0; this.jumping = true; this.fallStart = this.y;
      this.sx = 0.78; this.sy = 1.26; this.svx = 0; this.svy = 0;
      this.jumps++;
      this.sprite.pres.vy += 46; // the present on its back lags a pixel behind the take-off
      this.emit('jump', { x: this.x, y: this.y });
    }
    if (this.jumping && !jumpHeld && !this.auto) this.jumping = false;

    // vertical
    if (!this.onGround) {
      let g = this.vy < 0 ? (this.jumping ? T.gUp : T.gCut) : T.gDown;
      if (this.jumping && Math.abs(this.vy) < T.hangBand) g *= T.hang;
      const prevVy = this.vy;
      this.vy = Math.min(T.maxFall, this.vy + g * dt);
      if (prevVy < 0 && this.vy >= 0) { this.jumping = false; this.fallStart = this.y; }
    }

    const py = this.y;
    this.x = clamp(this.x + this.vx * dt, L.minX, L.maxX);
    if (this.x === L.minX || this.x === L.maxX) this.vx = 0;

    if (this.onGround) {
      if (this.plat) {
        if (this.x < this.plat.x - T.halfW + 1 || this.x > this.plat.x + this.plat.w + T.halfW - 1) {
          this.onGround = false; this.plat = null; this.vy = 0; this.fallStart = this.y;
        } else this.y = this.plat.y;
      } else {
        this.y = L.groundAt(this.x);
      }
    } else {
      this.y += this.vy * dt;
      if (this.vy >= 0) {
        // one-way platforms: land only when the feet cross the top going down
        let hit = null, hy = Infinity;
        for (const p of L.platforms) {
          if (this.x < p.x - T.halfW + 1 || this.x > p.x + p.w + T.halfW - 1) continue;
          if (py <= p.y + 0.01 && this.y >= p.y && p.y < hy) { hit = p; hy = p.y; }
        }
        const gy = L.groundAt(this.x);
        if (hit && hy <= gy) this._land(hit, hy);
        else if (this.y >= gy) this._land(null, gy);
      }
    }
    // the ground is the floor of the world: nothing can ever end up beneath it
    const gy = L.groundAt(this.x);
    if (this.y > gy) { this.y = gy; if (!this.onGround) this._land(null, gy); }

    // squash and stretch settle back to rest on a spring (slight overshoot)
    const k = 420, d = 22;
    this.svx += ((1 - this.sx) * k - this.svx * d) * dt; this.sx += this.svx * dt;
    this.svy += ((1 - this.sy) * k - this.svy * d) * dt; this.sy += this.svy * dt;
    this.landT = Math.max(0, this.landT - dt);

    // present toss: anticipation crouch, hop, settle
    this.hopY = 0;
    if (this.dropT >= 0) {
      const pt = this.dropT;
      this.dropT += dt;
      if (pt < 0.1 && this.dropT >= 0.1) { this.emit('toss', { x: this.x, y: this.y }); this.sx = 0.84; this.sy = 1.2; }
      if (this.dropT > 0.1 && this.dropT < 0.42) {
        const u = (this.dropT - 0.1) / 0.32;
        this.hopY = -Math.sin(u * Math.PI) * 7;
        this.x = clamp(lerp(this.dropFrom, this.dropTo, u * (2 - u)), L.minX, L.maxX);
      }
      if (pt < 0.42 && this.dropT >= 0.42) { this.sx = 1.2; this.sy = 0.8; this.emit('hopland', { x: this.x, y: this.y }); }
      if (this.dropT >= 0.6) this.dropT = -1;
    }

    this._animate(dt);
    this.sprite.sim(dt, this._chainKind(), this.vx * this.face, this.vy + (this.hopY < -2 ? -60 : 0), this.t, this.wag);
  }

  _land(plat, y) {
    const fall = y - this.fallStart;
    const speed = this.vy;
    this.y = y; this.vy = 0; this.onGround = true; this.plat = plat; this.jumping = false;
    const m = clamp(speed / TUNE.maxFall, 0.25, 1);
    this.sx = 1 + 0.3 * m; this.sy = 1 - 0.3 * m; this.svx = 0; this.svy = 0;
    this.landT = 0.09 + 0.05 * m;
    this.sprite.pres.vy += 70 * m; // and bumps down on landing
    this.emit('land', { x: this.x, y, speed, fall, plat });
  }

  _chainKind() {
    if (this.sit) return 'sit';
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (this.hopY < -1) return 'jump';
    return Math.abs(this.vx) > 20 ? 'run' : 'idle';
  }

  _animate(dt) {
    // blink on an irregular timer; never mid-drop
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 0.11; this.blinkT = 2.2 + ((this.t * 7.3) % 2.6); }
    this.blink = Math.max(0, this.blink - dt);
    this.happy = Math.max(0, this.happy - dt);
    this.nopeT = Math.max(0, this.nopeT - dt);
    let a;
    if (this.sit) a = 'sit';
    else if (this.dropT >= 0) a = this.dropT < 0.1 ? 'crouch' : this.dropT < 0.42 ? 'hop' : 'land';
    else if (!this.onGround) a = this.vy < -55 ? 'jump' : this.vy < 60 ? 'apex' : 'fall';
    else if (this.landT > 0) a = 'land';
    else if (Math.abs(this.vx) > 14) a = 'run';
    else a = 'idle';
    if (a !== this.anim) {
      if (a === 'run') { this.runPhase = 3; this.lastStepFrame = -1; }
      if (a === 'idle') this.idleT = 0;
      this.anim = a;
    }
    if (a === 'run') {
      this.runPhase += dt * (6 + Math.abs(this.vx) * 0.105);
      const f = Math.floor(this.runPhase) % RUN.length;
      if (f !== this.lastStepFrame) {
        this.lastStepFrame = f;
        if (f === 1 || f === 4) this.emit('step', { x: this.x + (f === 1 ? 4 : -5) * this.face, y: this.y, front: f === 1 });
      }
    } else if (a === 'idle') this.idleT += dt;
  }

  /** Current frame as a canvas (facing right; the renderer mirrors it). */
  frame() {
    const a = this.anim;
    let head = this.blink > 0 ? 'blink' : this.happy > 0 || (this.sit && this.wag && Math.sin(this.t * 1.3) > -0.2) ? 'happy' : this.lookUp ? 'up' : 'normal';
    const frame = a === 'run' ? Math.floor(this.runPhase) % RUN.length : a === 'idle' ? (Math.floor(this.idleT / 0.62) % 2) : 0;
    // head shake: left, right, left, settle. Idle: an ear flicks now and then.
    const shaking = this.nopeT > 0;
    const hdx = shaking ? [0, -1, 1, -1, 1][Math.min(4, Math.floor(this.nopeT / 0.09))] : 0;
    if (!shaking && a === 'idle' && this.blink <= 0 && this.idleT % 3.1 > 2.92 && head === 'normal') head = 'flick';
    const earsBack = shaking || (a === 'run' ? (frame === 0 || frame === 5) : a === 'jump');
    const bob = this.sit && this.wag ? Math.round(Math.sin(this.t * 7.5) * 0.6) : 0;
    return this.sprite.compose({
      anim: a, frame, head, earsBack, carry: this.carry, bob, hdx,
      sx: Math.round(this.sx * 24) / 24, sy: Math.round(this.sy * 24) / 24,
    });
  }
}

function approach(v, target, step) {
  if (v < target) return Math.min(target, v + step);
  if (v > target) return Math.max(target, v - step);
  return v;
}
