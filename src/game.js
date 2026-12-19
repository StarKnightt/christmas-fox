// Christmas Eve Delivery: game loop, states, camera, deliveries, the finale and all drawing.
import { P, rgba } from './pal.js';
import { Pix, mk, clamp, lerp, smooth, easeOut, easeIn, easeInOut, easeBack, easeElastic, bayer, band, rng } from './pix.js';
import { VW, VH, W, GY, Level, TREE, SIT_X, START_X, DOOR_W, DOOR_H, groundAt } from './level.js';
import { Fox, FW, FH, AX, AY, TUNE } from './fox.js';
import { buildBackground } from './bg.js';
import { buildWorld, LAMP_DIM } from './world.js';
import { Particles, Snowfall, buildLights, drawSparkle } from './fx.js';
import { Sound, BEAT } from './audio.js';
import { displayText, drawText, drawTextO, textCanvas, textWidth, keycap } from './font.js';
import { BULB_COLORS } from './art.js';
import { buildBells, drawBell, BELL_DROP } from './bells.js';

const STEP = 1 / 120;
const STAR_KEY = 'christmas-fox:star-prompt-seen';
const cross = (a, b, x) => a < x && b >= x;

// Who is home. Figures are drawn as warm silhouettes in the main window.
const FAMILIES = [
  [{ x: 3, h: 9, w: 5, wave: 1 }, { x: 10, h: 6, w: 3, wave: -1, kid: 1 }],
  [{ x: 2, h: 8, w: 5, hat: 1, wave: 1 }, { x: 9, h: 9, w: 5, bun: 1, wave: -1 }],
  [{ x: 1, h: 5, w: 3, wave: 1, kid: 1 }, { x: 5, h: 6, w: 3, wave: 1, kid: 1 }, { x: 10, h: 9, w: 5, wave: -1 }],
  [{ x: 4, h: 9, w: 5, wave: 1, bun: 1 }, { x: 11, h: 5, w: 3, wave: -1, kid: 1 }],
  [{ x: 1, h: 9, w: 5, wave: 1, hat: 1 }, { x: 7, h: 6, w: 3, wave: -1, kid: 1 }, { x: 11, h: 5, w: 3, wave: -1, kid: 1 }],
];
const SIL = '#5a2f4e', SIL2 = '#7a4259';
const FW_PALS = [[P.gold0, P.gold1, P.snow0], [P.pink0, P.pink1, P.snow0], [P.blue0, P.snow0, P.purple0], [P.green0, P.gold0, P.snow0]];

const BIRD = {
  sit: ['.mm..', 'mmky.', 'mrrr.', '.rr..', '.l.l.'],
  peck: ['.....', '.mm..', 'mmmky', '.rrr.', '.l.l.'],
  up: ['w....', 'ww.mm', '.mmky', '.rrr.', '.....'],
  down: ['.....', '..mmk', 'wmmry', 'ww...', '.....'],
};
const BIRD_MAP = { m: '#6f5b82', k: P.ink, y: P.gold2, r: P.red1, l: P.ink3, w: '#8a76a0' };
const CAT = ['.k.k...', '.kkk...', '.kkkk..', '.kkkkk.', '.kkkkk.'];

class Input {
  constructor(el) {
    this.down = new Set(); this.pressed = new Set();
    this.onFirst = null;
    const map = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
      Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
      KeyE: 'drop', ArrowDown: 'drop', KeyS: 'drop',
      Enter: 'start', KeyH: 'hide', KeyM: 'mute', Escape: 'pause', KeyP: 'pause',
    };
    window.addEventListener('keydown', (e) => {
      const k = map[e.code];
      if (!k) return;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (this.onFirst) this.onFirst();
      if (e.repeat) return;
      this.down.add(k); this.pressed.add(k);
      if (e.code === 'Space') this.pressed.add('start');
    });
    window.addEventListener('keyup', (e) => { const k = map[e.code]; if (k) this.down.delete(k); });
    window.addEventListener('blur', () => this.down.clear());
    el.addEventListener('pointerdown', () => { if (this.onFirst) this.onFirst(); this.pressed.add('start'); });
  }
  take(k) { const h = this.pressed.has(k); this.pressed.delete(k); return h; }
}

export class Game {
  constructor(params) {
    this.canvas = document.getElementById('game');
    this.g = this.canvas.getContext('2d', { alpha: false });
    this.g.imageSmoothingEnabled = false;
    this.level = new Level();
    this.bg = buildBackground();
    this.world = buildWorld();
    this.bellSpots = buildBells(this.world.strings.wires);
    this.lights = buildLights();
    this.fox = new Fox(this.level);
    this.parts = new Particles();
    this.sky = new Particles();
    this.snow = new Snowfall();
    this.sound = new Sound();
    this.input = new Input(this.canvas);
    this.input.onFirst = () => { if (!this.paused) this.sound.init(); };
    this.vin = null; this.manual = false;
    this.hideUI = params.has('clean');
    this.logo1 = displayText('CHRISTMAS EVE', { scale: 2, seed: 7 });
    this.logo2 = displayText('DELIVERY', { scale: 2, seed: 3 });
    this.card = displayText('SNOWY LANE', { scale: 2, style: 'frost', snow: false, seed: 5 });
    this.merry1 = displayText('MERRY', { scale: 2, seed: 11 });
    this.merry2 = displayText('CHRISTMAS', { scale: 2, seed: 12 });
    this.pauseCard = displayText('PAUSED', { scale: 2, style: 'frost', snow: false, seed: 9 });
    this.paused = false;
    this.mist = this._mist();
    this.birdArt = {};
    for (const k of Object.keys(BIRD)) { const px = new Pix(5, 5); px.sprite(BIRD[k], BIRD_MAP, 0, 0); this.birdArt[k] = px.toCanvas(); }
    this.frames = []; this.cpu = [];
    this.acc = 0; this.last = 0; this.t = 0;
    this.starEl = document.getElementById('star');
    this.reset();
    this._favicon();
    this._resize();
    window.addEventListener('resize', () => this._resize());
    document.addEventListener('visibilitychange', () => { this.last = 0; this.acc = 0; if (document.hidden) this._autoPause(); });
    window.addEventListener('blur', () => this._autoPause());
  }

  reset() {
    this.level.reset();
    this.fox.reset(START_X);
    this.fox.control = false;
    this.parts.clear(); this.sky.clear();
    this.state = 'title';
    this.stateT = 0;
    this.cam = { x: 0, look: 0, trauma: 0, sx: 0, sy: 0 };
    this.warmth = 0; this.warmTarget = 0;
    this.prints = []; this.printD = 0; this.printRow = 0; this.printGap = 6;
    this.tosses = [];
    this.slots = [0, 0, 0, 0, 0].map(() => ({ on: false, t: 0 }));
    this.playT = 0; this.hintA = 0; this.cardT = -1; this.logoOut = -1; this.hudIn = 0;
    this.fin = null; this.endT = -1; this.iris = null;
    this.pendingToss = null; this.nearDoor = null; this._lastLetter = -1; this._lastLetter2 = -1;
    this.wayHint = null; this.foxLit = false;
    this.bells = this.bellSpots.map((b) => ({ ...b, rung: false, gold: false, sw: 0, sv: 0 }));
    this.bellN = 0; this.bellRun = 0; this.bellAt = -9; this.bellShow = 0;
    for (const l of this.world.lamps) l.lv = LAMP_DIM;
    this.wind = 0;
    this.birds = [
      { x: this.level.houses[1].x + this.level.houses[1].chimney.x + 4, y: this.level.houses[1].ridgeY - this.level.houses[1].chimney.h, st: 'sit', t: 0, face: -1 },
      { x: 2098, y: groundAt(2092) - 49, st: 'sit', t: 1.3, face: 1 },
      { x: 3354, y: groundAt(3340) - 16, st: 'sit', t: 0.6, face: -1 },
      { x: this.level.houses[3].x + 30, y: this.level.houses[3].ridgeY, st: 'sit', t: 2.1, face: 1 },
      { x: 2146, y: groundAt(2142) - 62, st: 'sit', t: 0.9, face: -1, rx: 16, ry: 26 },
      { x: 2638, y: groundAt(2642) - 62, st: 'sit', t: 1.7, face: 1, rx: 16, ry: 26 },
    ];
    this.cat = { t: 0, meowed: false };
    this.smokeT = 0; this.glint = [];
    for (const d of this.world.dyn) { d.sq = 0; d.sv = 0; d.cool = 0; }
    this.starShown = false;
    if (this.starEl) this.starEl.style.display = 'none';
    this.sound.stopMusic();
  }

  // ------------------------------------------------------------------ loop
  start() {
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (!this.last) this.last = now;
      const real = Math.min(0.1, (now - this.last) / 1000);
      this.frames.push(now - this.last); if (this.frames.length > 600) this.frames.shift();
      this.last = now;
      const c0 = performance.now();
      if (!this.manual) {
        this.acc += real;
        let n = 0;
        while (this.acc >= STEP && n < 12) { this.update(STEP); this.acc -= STEP; n++; }
        if (n === 12) this.acc = 0;
      }
      this.render();
      this.cpu.push(performance.now() - c0); if (this.cpu.length > 600) this.cpu.shift();
    };
    requestAnimationFrame(loop);
  }

  _in() {
    if (this.vin) {
      const v = this.vin;
      const o = { left: !!v.left, right: !!v.right, jump: !!v.jump, jumpPressed: !!v.jump && !this._pj, drop: !!v.drop && !this._pd, start: !!v.start && !this._ps };
      this._pj = !!v.jump; this._pd = !!v.drop; this._ps = !!v.start;
      return o;
    }
    const i = this.input;
    return { left: i.down.has('left'), right: i.down.has('right'), jump: i.down.has('jump'), jumpPressed: i.take('jump'), drop: i.take('drop'), start: i.take('start') };
  }

  // ------------------------------------------------------------------ pause
  /** Pause by itself when the tab or window loses focus, but only mid-run. */
  _autoPause() { if (this.state === 'play' && !this.paused && !this.vin && !this.iris) this._setPaused(true); }
  _setPaused(v) {
    this.paused = v;
    this.input.down.clear(); this.input.pressed.clear();
    if (v) this.sound.pause(); else this.sound.resume();
  }
  /** Esc or P pauses a run; Esc, P or Space carries on. Returns true when this step should not run. */
  _pauseInput() {
    const i = this.input;
    if (this.paused) {
      const go = i.take('pause') || i.take('start');
      i.pressed.clear();
      if (go) this._setPaused(false);
      return true;
    }
    if (i.take('pause') && this.state === 'play' && !this.iris) { this._setPaused(true); return true; }
    return false;
  }

  update(dt) {
    if (!this.vin && this._pauseInput()) return;
    this.t += dt; this.stateT += dt;
    const inp = this._in();
    if (!this.vin) {
      if (this.input.take('hide')) this.hideUI = !this.hideUI;
      if (this.input.take('mute')) this.sound.toggleMute();
    }
    this.wind = Math.sin(this.t * 0.23) * 0.6 + Math.sin(this.t * 0.61 + 1) * 0.4;
    const fox = this.fox, L = this.level;

    if (this.state === 'title') {
      if (inp.start && !this.iris) {
        this._begin(false);
        inp.jumpPressed = false; // the press that starts the game is not also a jump
      }
    } else if (this.state === 'play') {
      this.playT += dt;
      this.hudIn = Math.min(1, this.hudIn + dt * 1.6);
    } else if (this.state === 'end') {
      this.endT += dt;
      if (inp.start && this.endT > 1.6 && !this.iris) this.iris = { t: 0, dir: -1, then: () => { this.reset(); this._begin(true); this.iris = { t: 0, dir: 1 }; } };
    }
    if (this.logoOut >= 0) this.logoOut += dt;
    if (this.cardT > -1 && this.cardT < 10) this.cardT += dt;
    if (this.iris) {
      this.iris.t += dt / 0.7;
      if (this.iris.t >= 1) { const th = this.iris.then; if (th) th(); else this.iris = null; }
    }

    fox.update(dt, inp);
    this._foxEvents();
    // a trail of paw prints: one every few pixels of snow covered, left and right in turn
    if (fox.onGround && !fox.plat && Math.abs(fox.vx) > 8) {
      this.printD += Math.abs(fox.vx) * dt;
      if (this.printD >= this.printGap) {
        this.printD = 0; this.printRow ^= 1;
        this._print(fox.x - fox.face * 5, this.printRow);
        this.printGap = this.printRow ? 4 : 9 + Math.random() * 4; // two close together, then a stride
      }
    }
    this._presents(dt, inp);
    this._houses(dt);
    this._critters(dt);
    this._bells(dt);
    if (this.fin) this._finale(dt);
    this.sound.tick(dt);

    // warmth eases toward its target; everything bright hangs off it
    this.warmth += (this.warmTarget - this.warmth) * (1 - Math.exp(-dt * 1.4));
    // the lamps beside a house turn up when it gets its present, the nearer ones first
    const allUp = this.fin && this.fin.starT >= 0;
    let fk = 0;
    for (const l of this.world.lamps) {
      const h = L.houses[l.house];
      const on = allUp || (h.delivered && h.t > 1.1 + Math.abs(l.x - h.doorCX) / 240);
      l.lv += ((on ? 1 : LAMP_DIM) - l.lv) * (1 - Math.exp(-dt * 6));
      fk = Math.max(fk, (1 - Math.abs(fox.x - l.x) / 34) * l.lv * 1.2);
    }
    for (const h of L.houses) if (h.doorOpen > 0) fk = Math.max(fk, (1 - Math.abs(fox.x - h.doorCX) / 26) * h.doorOpen);
    if (this.fin) fk = Math.max(fk, (1 - Math.abs(fox.x - TREE.x) / 110) * (this.fin.tiers.filter((v) => v >= 0).length / 5));
    // light on the fox shows as a warmer rim (with a little slack so it never flickers)
    if (fk > 0.56) this.foxLit = true; else if (fk < 0.44) this.foxLit = false;
    fox.sprite.rim = this.foxLit ? '#ffe9a6' : P.foxW;
    if (this.wayHint) { this.wayHint.t += dt; if (this.wayHint.t > 1.3) this.wayHint = null; }

    // camera: smooth follow with a little look-ahead
    const c = this.cam;
    const lookT = Math.abs(fox.vx) > 20 ? fox.face * 38 : c.look * 0.999;
    c.look += (lookT - c.look) * (1 - Math.exp(-dt * 2.2));
    let tx = fox.x - VW / 2 + c.look;
    let rate = 7;
    if (this.state === 'title') { tx = 0; rate = 3; }
    // the camera stays with the fox on its way to the square, and only then frames the tree
    if (this.fin && this.fin.phase !== 'deliver' && this.fin.phase !== 'travel' && this.fin.phase !== 'walk') { tx = TREE.x - 214; rate = 1.9; }
    tx = clamp(tx, 0, W - VW);
    c.x += (tx - c.x) * (1 - Math.exp(-dt * rate));
    c.trauma = Math.max(0, c.trauma - dt * 1.6);
    const sh = c.trauma * c.trauma;
    c.sx = Math.round(Math.sin(this.t * 53) * 2.2 * sh); c.sy = Math.round(Math.sin(this.t * 67 + 1) * 2.2 * sh);

    // ambient: chimney smoke, glints on the snow
    this.smokeT -= dt;
    if (this.smokeT <= 0) {
      this.smokeT = 0.16;
      for (const h of this.world.houses) {
        if (Math.abs(h.chimney.x - (c.x + VW / 2)) > VW) continue;
        const rich = h.spec.delivered && h.spec.t > 1.2;
        if (Math.random() < (rich ? 0.75 : 0.3)) this.parts.smoke(h.chimney.x, h.chimney.y - 1, rich);
        if (rich && Math.random() < 0.22) this.parts.ember(h.chimney.x, h.chimney.y - 2);
      }
      if (Math.random() < 0.5 + this.warmth) {
        const gx = c.x + Math.random() * VW;
        this.glint.push({ x: gx, y: groundAt(gx) + 1 + Math.floor(Math.random() * 14), t: 0, life: 0.5 + Math.random() * 0.4, gold: Math.random() < this.warmth * 0.6 });
      }
    }
    for (let i = this.glint.length - 1; i >= 0; i--) { const q = this.glint[i]; q.t += dt; if (q.t > q.life) this.glint.splice(i, 1); }
    for (let i = this.prints.length - 1; i >= 0; i--) { this.prints[i].t += dt; if (this.prints[i].t > 14) this.prints.splice(i, 1); }
    for (const d of this.world.dyn) {
      d.sv += (-d.sq * 300 - d.sv * 14) * dt; d.sq += d.sv * dt; d.cool = Math.max(0, d.cool - dt);
      if (d.p.t === 'snowman' && d.cool <= 0 && fox.onGround && !fox.plat && Math.abs(fox.x - d.p.x) < 7 && Math.abs(fox.vx) > 30) {
        d.sv = 2.6; d.cool = 1.2; this.sound.boop();
        for (let k = 0; k < 4; k++) this.parts.add({ k: 'bit', x: d.p.x + (Math.random() - 0.5) * 8, y: groundAt(d.p.x) - 14 - Math.random() * 8, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, life: 0.45 });
      }
    }
    this.parts.update(dt, this.wind); this.sky.update(dt, 0); this.snow.update(dt, this.wind);
    for (const s of this.slots) if (s.on) s.t += dt;
    // control hint fades once the player has moved and jumped
    const want = this.state === 'play' && this.playT > 1.2 && this.playT < 7 && this.level.delivered < 1 && (fox.moved < 0.5 || fox.jumps < 1) ? 1 : 0;
    this.hintA += (want - this.hintA) * (1 - Math.exp(-dt * 4));
  }

  _foxEvents() {
    const fox = this.fox, S = this.sound, pr = this.parts;
    for (const e of fox.events) {
      switch (e.type) {
        case 'jump': S.jump(); pr.puff(e.x, e.y, 4, 0.7); break;
        case 'land': {
          const m = clamp(e.speed / TUNE.maxFall, 0.2, 1);
          S.land(0.4 + m * 0.7);
          pr.puff(e.x, e.y, Math.round(4 + m * 7), 0.6 + m * 0.7);
          if (e.fall > 46) this.cam.trauma = Math.min(1, this.cam.trauma + 0.28 + m * 0.2);
          if (e.plat && e.plat.kind === 'sled') { const d = this.world.dyn.find((q) => q.p === e.plat.prop); if (d) { d.sv = 3.2; } S.jingle(); }
          if (!e.plat) { this._print(e.x - 3, 0); this._print(e.x + 3, 1); }
          break;
        }
        case 'step':
          S.step(e.front);
          pr.kick(e.x, e.y, fox.face);
          break;
        case 'skid': S.skid(); pr.puff(e.x, e.y, 5, 0.8, e.dir); break;
        case 'toss':
          S.toss();
          if (this.pendingToss) {
            this.tosses.push({ id: fox.carry, t: 0, sx: fox.x - 4 * fox.face, sy: fox.y - 15, tx: this.pendingToss.doorCX, h: this.pendingToss });
            fox.carry = -1; this.pendingToss = null;
          }
          break;
        case 'hopland': pr.puff(e.x, e.y, 4, 0.6); S.land(0.4); break;
      }
    }
    fox.events.length = 0;
  }

  /** A paw print in the snow. row 0 is the near side of the track, row 1 the far side. */
  _print(x, row) {
    x = Math.round(x);
    this.prints.push({ x, y: groundAt(x) + 1 + row, t: 0 });
    if (this.prints.length > 150) this.prints.shift();
  }

  _presents(dt, inp) {
    const fox = this.fox, L = this.level;
    for (const p of L.presents) {
      p.t += dt;
      if (p.state === 'wait' && fox.carry < 0 && this.state === 'play' && Math.abs(fox.x - p.x) < 9 && fox.y - p.y > -27 && fox.y - p.y < 15) {
        p.state = 'carried'; fox.carry = p.id; fox.happy = 0.5;
        fox.sx = 1.18; fox.sy = 0.84;
        this.sound.pickup();
        for (let k = 0; k < 8; k++) this.parts.sparkle(p.x + (Math.random() - 0.5) * 14, p.y - 4 - Math.random() * 12, k % 2 ? P.gold1 : P.snow0, 0.35 + Math.random() * 0.3, 0, -14);
      }
    }
    // deliver: at a door, on the ground, carrying a present
    this.nearDoor = null;
    if (this.state === 'play' && fox.dropT < 0) {
      for (const h of L.houses) {
        if (h.delivered) continue;
        if (Math.abs(fox.x - h.doorCX) < 14 && fox.onGround && !fox.plat) { this.nearDoor = h; break; }
      }
      if (this.nearDoor && fox.carry >= 0 && inp.drop) this._deliver(this.nearDoor);
      else if (inp.drop && fox.nopeT <= 0 && fox.control) this._nope();
    }
    for (let i = this.tosses.length - 1; i >= 0; i--) {
      const q = this.tosses[i];
      const pt = q.t; q.t += dt;
      if (cross(pt, q.t, 0.38)) { this.parts.puff(q.tx, GY, 5, 0.6); this.sound.land(0.5); q.sq = 1; }
      q.sq = Math.max(0, (q.sq || 0) - dt * 6);
      if (q.t > 1.15) this.tosses.splice(i, 1);
    }
  }

  /** Start a run. again: straight from the end card, so the title lettering is skipped. */
  _begin(again) {
    this.state = 'play'; this.stateT = 0; this.playT = 0;
    this.logoOut = again ? -1 : 0; this.cardT = -0.7;
    this.fox.control = true;
    if (!this.manual) this.sound.init(); // a fast-forwarding test must not queue a whole song at once
    this.sound.ui(); this.sound.startMusic();
  }

  /** The drop key was pressed where it can do nothing: answer anyway, and point the way. */
  _nope() {
    const fox = this.fox;
    fox.nope();
    this.sound.nope();
    if (fox.onGround) this.parts.puff(fox.x, fox.y, 3, 0.45);
    // where to go: the nearest present if the paws are empty, otherwise the nearest dark door
    let best = null, bd = 1e9, pid = 0;
    if (fox.carry < 0) { for (const p of this.level.presents) if (p.state === 'wait') { const d = Math.abs(p.x - fox.x); if (d < bd) { bd = d; best = p.x; pid = p.id; } } }
    else for (const h of this.level.houses) if (!h.delivered) { const d = Math.abs(h.doorCX - fox.x); if (d < bd) { bd = d; best = h.doorCX; } }
    this.wayHint = best == null ? null : { t: 0, dir: Math.abs(best - fox.x) < 16 ? 0 : Math.sign(best - fox.x), door: fox.carry >= 0, pid };
  }

  _deliver(h) {
    const fox = this.fox;
    h.delivered = true; h.t = 0; h.order = this.level.delivered;
    this.level.delivered++;
    // toss it and hop back a step, so the fox watches the door open from beside it
    // always to the side away from the window the family waves from, so it never hides them
    const mw = h.wins.find((w) => w.main);
    const side = h.x + mw.x + mw.w / 2 > h.doorCX ? -1 : 1;
    fox.startDrop(h.doorCX + side * 14);
    if (fox.face !== -side) { fox.face = -side; fox.sprite.flip(); }
    this.pendingToss = h;
    if (this.level.delivered >= 5) { this.state = 'finale'; this.stateT = 0; this.fin = { phase: 'deliver', t: 0, tiers: [-1, -1, -1, -1, -1, -1], starT: -1, wave: -1, fw: 0, rockets: [], flashes: [] }; fox.control = false; }
  }

  _houses(dt) {
    for (const h of this.level.houses) {
      if (!h.delivered) continue;
      const pt = h.t; h.t += dt;
      const art = this.world.houses[h.id];
      if (cross(pt, h.t, 0.6)) { this.sound.door(); this.cam.trauma = Math.min(1, this.cam.trauma + 0.18); }
      if (cross(pt, h.t, 1.1)) {
        this.sound.chime(h.order);
        this.warmTarget = this.level.delivered / 5;
        this.sound.setLevel(Math.min(4, this.level.delivered));
        this.slots[h.order].on = true;
        for (let k = 0; k < 14; k++) {
          const a = Math.random() * 6.28, r = 10 + Math.random() * 26;
          this.parts.sparkle(h.doorCX + Math.cos(a) * r, GY - 14 + Math.sin(a) * r * 0.6, k % 3 ? P.gold1 : P.snow0, 0.4 + Math.random() * 0.5, 0, -8);
        }
      }
      if (h.t > 1.3 && h.t < 4.6 && Math.random() < dt * 2.4) this.parts.heart(h.doorCX - 4 + Math.random() * 8, GY - DOOR_H - 2, Math.random() < 0.5 ? P.pink1 : P.red0);
      h.doorOpen = h.t < 0.6 ? 0 : h.t < 5.4 ? easeOut((h.t - 0.6) / 0.45) : 1 - smooth((h.t - 5.4) / 0.7);
      h.lit = clamp((h.t - 1.1) / 0.9, 0, 1);
      // the family waves again whenever the fox trots past later on
      if (h.t > 7 && Math.abs(this.fox.x - h.doorCX) < 30 && (h.waveAgain || 0) < this.t - 6) h.waveAgain = this.t;
    }
  }

  /** Bells on the strings of lights: a jump from underneath rings one, and it stays gold. */
  _bells(dt) {
    const fox = this.fox;
    if (this.bellShow > 0) this.bellShow -= dt;
    for (const b of this.bells) {
      if (b.sw !== 0 || b.sv !== 0) {
        b.sv += (-70 * b.sw - 3.2 * b.sv) * dt; b.sw += b.sv * dt;
        if (Math.abs(b.sw) < 0.05 && Math.abs(b.sv) < 0.5) { b.sw = 0; b.sv = 0; }
      }
      // the fox's head has to reach the lip
      if (Math.abs(fox.x - b.x) > 7 || fox.y - 15 > b.y + BELL_DROP - 1 || fox.y - 3 < b.y) continue;
      const push = fox.vx >= 0 ? 1 : -1;
      if (!b.rung && this.state === 'play') {
        b.rung = true; b.gold = true; this.bellN++;
        if (this.t - this.bellAt > 3) this.bellRun = 0;
        this.bellAt = this.t; this.bellShow = 3;
        this.sound.ring(this.bellRun++);
        b.sv += push * 22;
        for (let k = 0; k < 6; k++) this.parts.sparkle(b.x + (Math.random() - 0.5) * 10, b.y + 3 + (Math.random() - 0.5) * 8, k % 2 ? P.gold1 : P.snow0, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 14, -10);
      } else if (Math.abs(b.sw) < 0.6 && Math.abs(b.sv) < 6) b.sv += push * 12; // a rung bell still swings when nudged
    }
  }

  _critters(dt) {
    const fox = this.fox;
    for (const b of this.birds) {
      b.t += dt;
      if (b.st === 'sit') {
        if (Math.abs(fox.x - b.x) < (b.rx || 30) && Math.abs(fox.y - b.y) < (b.ry || 64) && this.state !== 'title') {
          b.st = 'fly'; b.t = 0; b.vx = (fox.x < b.x ? 1 : -1) * 46; b.face = Math.sign(b.vx); b.vy = -30; this.sound.chirp();
          this.parts.puff(b.x, b.y, 2, 0.4);
        }
      } else if (b.st === 'fly') {
        b.vy -= 26 * dt; b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.t * 20) * 0.2;
        if (b.y < -20) b.st = 'gone';
      }
    }
    const h = this.level.houses[2];
    if (h.delivered && h.lit >= 1) {
      this.cat.t += dt;
      if (!this.cat.meowed && Math.abs(fox.x - (h.x + 76)) < 16 && h.t > 5) { this.cat.meowed = true; this.sound.meow(); }
    }
  }

  // ------------------------------------------------------------------ finale
  _finale(dt) {
    const f = this.fin, fox = this.fox, S = this.sound;
    f.t += dt;
    // The lights are booked against the music the moment the fox sets off, so the first tier
    // comes on a beat, about half a second after it sits down.
    const setOff = () => {
      f.phase = 'walk'; f.t = 0; fox.auto = { x: SIT_X, speed: 1.25 };
      const eta = Math.abs(SIT_X - fox.x) / (TUNE.maxRun * 1.25) + 0.12;
      f.beat0 = S.nextBeat((eta + 0.45) / BEAT);
      S.hush(); S.finaleAt(f.beat0 + 7);
    };
    if (f.phase === 'deliver') {
      if (f.t > 1.4) {
        // Presents can be delivered in any order, so the last door may be a long way from the
        // square. Rather than a half-minute walk, close an iris and open it near the tree.
        if (SIT_X - fox.x > 480 && !this.iris) {
          f.phase = 'travel';
          this.iris = { t: 0, dir: -1, then: () => {
            fox.x = SIT_X - 210; fox.y = groundAt(fox.x); fox.vx = 0; fox.plat = null;
            this.cam.x = clamp(fox.x - VW / 2, 0, W - VW); this.cam.look = 0;
            this.prints.length = 0;
            setOff();
            this.iris = { t: 0, dir: 1 };
          } };
        } else if (!this.iris) setOff();
      }
    } else if (f.phase === 'walk' || f.phase === 'tiers') {
      if (f.phase === 'walk' && fox.auto && fox.auto.done) {
        fox.auto = null; fox.vx = 0; if (fox.face !== 1) { fox.face = 1; fox.sprite.flip(); }
        fox.sit = true; fox.lookUp = true; fox.sx = 1.2; fox.sy = 0.82;
        this.parts.puff(fox.x, fox.y, 4, 0.6);
        f.phase = 'tiers'; f.t = 0;
      }
      const b = S.beat - f.beat0;
      // while it waits, the dark bulbs tick and wink: something is about to happen
      if (b < 0 && Math.random() < dt * 9) {
        const bl = this.world.tree.bulbs[Math.floor(Math.random() * this.world.tree.bulbs.length)];
        this.parts.sparkle(bl.x, bl.y, BULB_COLORS[bl.col].c, 0.22, 0, 0);
      }
      const tree = this.world.tree;
      for (let k = 0; k < 6; k++) {
        if (f.tiers[k] < 0 && b >= k) {
          f.tiers[k] = 0; S.tier(k);
          this.cam.trauma = Math.min(1, this.cam.trauma + 0.2);
          const band = tree.tiers[k];
          for (let i = 0; i < 12; i++) this.parts.sparkle(TREE.x + (Math.random() - 0.5) * (62 - k * 8), lerp(band.y0, band.y1, Math.random()), BULB_COLORS[i % 5].c, 0.4 + Math.random() * 0.5, (Math.random() - 0.5) * 20, -10);
          fox.happy = 0.3;
        }
      }
      if (b >= 6 && !f.pick) { f.pick = true; S.tier(6); }
      // sparks race up the tree toward the star during the last beat
      if (b >= 6 && b < 7 && Math.random() < dt * 70) {
        const u = b - 6;
        this.parts.sparkle(TREE.x + (Math.random() - 0.5) * 40 * (1 - u), lerp(GY - 20, tree.star.y, u) + (Math.random() - 0.5) * 8, P.gold0, 0.35, 0, -40);
      }
      if (b >= 7) {
        if (fox.auto) { fox.auto = null; fox.vx = 0; fox.sit = true; }
        f.phase = 'lit'; f.t = 0; f.starT = 0; f.wave = 0;
        S.star();
        this.cam.trauma = 0.72;
        this.warmTarget = 1.25;
        fox.wag = true; fox.lookUp = false; fox.happy = 1.2;
        fox.sx = 0.86; fox.sy = 1.2;
        this.sky.burst(tree.star.x, tree.star.y, 34, [P.gold0, P.gold1, P.snow0, P.pink0], 95);
        for (let i = 0; i < 18; i++) this.parts.sparkle(tree.star.x + (Math.random() - 0.5) * 60, tree.star.y + Math.random() * 90, P.gold0, 0.6 + Math.random() * 0.7, 0, 10);
        f.fwBeat = Math.ceil(S.beat) + 1;
      }
    } else if (f.phase === 'lit') {
      f.starT += dt;
      f.wave += dt * 430;
      // Fireworks: rockets climb from behind the village and open exactly on the beat, two or
      // three in the air at once, each a ring of sparks that hangs and falls. Once the end
      // card is up they keep to the sky beside the tree, clear of the lettering.
      if (S.beat >= f.fwBeat - 1) {
        const spots = this.state === 'end'
          ? [[258, 44], [302, 66], [236, 20], [308, 34], [196, 12], [282, 84]]
          : [[58, 36], [132, 26], [286, 52], [24, 58], [166, 50], [262, 24], [94, 56], [42, 22], [300, 34], [150, 36]];
        const launch = (n, at, big) => {
          const [sx, sy] = spots[n % spots.length];
          f.rockets.push({ x: this.cam.x + sx + (Math.random() - 0.5) * 12, y0: 126, y1: sy + (Math.random() - 0.5) * 8, y: 126, from: S.beat, at, big, pal: n % 4, pan: (sx - 160) / 200 });
        };
        launch(f.fw, f.fwBeat, f.fw % 2 === 0);
        if (f.fw > 0) launch(f.fw + 5, f.fwBeat + 0.5, false); // and one on the off-beat
        f.fw++; f.fwBeat += 1;
      }
      for (let i = f.rockets.length - 1; i >= 0; i--) {
        const r = f.rockets[i];
        r.y = lerp(r.y0, r.y1, easeOut(clamp((S.beat - r.from) / Math.max(0.05, r.at - r.from), 0, 1)));
        if (Math.random() < dt * 70) this.sky.dot(r.x + (Math.random() < 0.3 ? 1 : 0), r.y + 4, Math.random() < 0.5 ? P.gold1 : P.gold2, 0.3, 0, 14);
        if (S.beat >= r.at) {
          const pal = FW_PALS[r.pal];
          this.sky.ring(r.x, r.y, r.big ? 40 : 22, pal, r.big ? 104 : 62, r.big);  // the outer ring
          if (r.big) this.sky.ring(r.x, r.y, 22, [pal[1], pal[0]], 66, true);      // a second ring inside it
          this.sky.ring(r.x, r.y, r.big ? 12 : 8, [P.snow0, pal[0]], r.big ? 34 : 30); // and a bright heart
          f.flashes.push({ x: r.x, y: r.y, t: 0, pal: r.pal, big: r.big });
          S.firework(r.pan);
          f.rockets.splice(i, 1);
        }
      }
      for (let i = f.flashes.length - 1; i >= 0; i--) { f.flashes[i].t += dt; if (f.flashes[i].t > 0.4) f.flashes.splice(i, 1); }
      if (this.state === 'finale' && f.starT > BEAT * 6) { this.state = 'end'; this.endT = 0; }
    }
    for (let k = 0; k < 6; k++) if (f.tiers[k] >= 0) f.tiers[k] += dt;
  }

  // ------------------------------------------------------------------ drawing
  render() {
    const g = this.g, c = this.cam, bg = this.bg, w = this.world, L = this.level, t = this.t, fox = this.fox;
    const camX = clamp(Math.round(c.x) + c.sx, 0, W - VW), sy = c.sy;
    this.rcamX = camX;
    const warm = clamp(this.warmth, 0, 1.25);
    const fin = this.fin;
    const festive = fin && fin.starT >= 0 ? clamp(fin.starT / 1.2, 0, 1) : 0;

    // sky
    g.globalAlpha = 1;
    g.drawImage(bg.sky, 0, 0);
    if (warm > 0.01) { g.globalAlpha = clamp(warm, 0, 1); g.drawImage(bg.skyWarm, 0, 0); g.globalAlpha = 1; }
    for (const s of bg.stars) {
      const a = s.a * (0.6 + 0.4 * Math.sin(t * s.sp + s.ph)) * (1 - s.y / 110) * (1 + festive * 0.5);
      if (a < 0.12) continue;
      if (s.big && a > 0.5) drawSparkle(g, s.x, s.y, a > 0.78 ? 1 : 0, P.snow0, clamp(a, 0, 1));
      else { g.globalAlpha = clamp(a, 0, 1); g.fillStyle = P.snow1; g.fillRect(s.x, s.y, 1, 1); }
    }
    g.globalAlpha = 1;
    const co = Math.floor(t * 1.4 + camX * 0.02) % (VW * 2);
    g.drawImage(bg.clouds, -co, 14); g.drawImage(bg.clouds, VW * 2 - co, 14);

    const layer = (l) => g.drawImage(l.canvas, Math.round(camX * l.f), 0, VW, VH, 0, 0, VW, VH);
    layer(bg.mountains);
    layer(bg.forest);
    if (fin) {
      // firework flashes light the air for a moment; rockets are a bright head on a short tail
      g.globalCompositeOperation = 'lighter';
      for (const fl of fin.flashes) {
        g.globalAlpha = (1 - fl.t / 0.4) ** 2 * 0.6;
        const fs2 = (fl.big ? this.lights.flashBig : this.lights.flash)[fl.pal];
        g.drawImage(fs2, Math.round(fl.x - camX - fs2.width / 2), Math.round(fl.y - fs2.height / 2));
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      for (const rk of fin.rockets) {
        const rx = Math.round(rk.x - camX), ry = Math.round(rk.y);
        g.fillStyle = P.gold1; g.fillRect(rx, ry + 1, 1, 3);
        g.fillStyle = P.snow0; g.fillRect(rx, ry, 1, 2);
      }
    }
    this.sky.draw(g, camX, 'front');
    layer(bg.village);
    const vx = Math.round(camX * bg.village.f);
    for (const wv of bg.village.windows) {
      const x = wv.x - vx;
      if (x < -3 || x > VW) continue;
      if (wv.order < 0.14 + warm * 0.86) {
        const fl = 0.85 + 0.15 * Math.sin(t * 2.3 + wv.order * 40);
        g.globalAlpha = fl; g.fillStyle = P.lit2; g.fillRect(x, wv.y, wv.w, wv.h);
        g.fillStyle = P.lit0; g.fillRect(x, wv.y + 1, 1, 1);
        g.globalAlpha = 1;
      }
    }
    this.snow.draw(g, 0, camX, festive);
    // distant mist drifting between the village and the back trees
    const mo = Math.floor(camX * 0.4 + t * 3) % 640;
    g.drawImage(this.mist, -mo, 104); g.drawImage(this.mist, 640 - mo, 104);
    layer(bg.backPines);

    // ---- play layer
    g.drawImage(w.canvas, camX, 0, VW, VH, 0, sy, VW, VH);
    g.save();
    g.translate(-camX, sy);
    // Light goes down in two passes and the fox is drawn after both, so nothing ever washes
    // it out: first the glow that lamps and windows throw on walls and snow, then (once the
    // lit window panes and the tree are painted crisp on top) the halos of the coloured bulbs.
    this._glowStreet(g, camX, t, festive);
    this._drawHouses(g, camX, t);
    this._drawStrings(g, camX, t);
    for (const b of this.bells) {
      if (b.x < camX - 8 || b.x > camX + VW + 8) continue;
      // every bell stirs a little in the wind; one not yet rung catches the light now and then
      drawBell(g, b.x, b.y, b.sw + Math.sin(t * 1.3 + b.x * 0.05) * 0.62, b.gold);
      if (!b.gold) { const u = (t * 0.28 + b.x * 0.013) % 1; if (u < 0.06) drawSparkle(g, b.x - 2, b.y + 3, 1, P.snow0, 1 - u / 0.06); }
    }
    this._drawTree(g, camX, t);
    this.parts.draw(g, camX, 'back', camX);
    // sleds and snowmen, which react when touched
    for (const d of w.dyn) {
      if (d.art.x > camX + VW || d.art.x + d.art.w < camX) continue;
      const s = d.sq;
      if (Math.abs(s) < 0.004) g.drawImage(d.art.canvas, d.art.x, d.art.y);
      else {
        const hh = Math.round(d.art.h * (1 - s * (d.p.t === 'sled' ? 0.18 : 0.1))), ww = Math.round(d.art.w * (1 + s * 0.08));
        g.drawImage(d.art.canvas, d.art.x - ((ww - d.art.w) >> 1), d.art.y + d.art.h - hh, ww, hh);
      }
    }
    // footprints
    for (const p of this.prints) {
      if (p.x < camX - 4 || p.x > camX + VW + 4) continue;
      // pressed in over the first tenth of a second, then slowly snowed over
      g.globalAlpha = (p.t > 9 ? 1 - (p.t - 9) / 5 : 1) * clamp(p.t / 0.08, 0.4, 1);
      g.fillStyle = P.snow5; g.fillRect(p.x - 1, p.y, 3, 1);
      g.fillStyle = P.snow4; g.fillRect(p.x - 1, p.y + 1, 3, 1);
      g.fillStyle = P.snow0; g.fillRect(p.x - 1, p.y + 2, 3, 1); g.fillRect(p.x + 2, p.y + 1, 1, 1);
    }
    g.globalAlpha = 1;
    for (const q of this.glint) {
      const u = q.t / q.life, s = Math.sin(u * Math.PI);
      drawSparkle(g, Math.round(q.x), q.y, s > 0.85 && festive > 0.5 ? 1 : 0, q.gold ? P.gold0 : P.snow0, s);
    }
    this._drawPresents(g, t);
    this._drawBirds(g, t);
    this._glowFestive(g, camX, t, festive);
    this._drawFox(g);
    this.parts.draw(g, camX, 'front', camX);
    g.restore();

    // snow falling through a lamp's cone of light catches it
    const cones = [];
    for (const l of w.lamps) if (l.x > camX - 30 && l.x < camX + VW + 30) cones.push({ x: l.x - camX, y0: l.y + 2, y1: l.gy - 2 });
    this.snow.draw(g, 1, camX, festive, cones);
    g.drawImage(bg.fg.canvas, Math.round(camX * bg.fg.f), 0, VW, VH, 0, 0, VW, VH);
    this.snow.draw(g, 2, camX, festive);

    // the whole frame leans warmer as the street fills with light
    if (warm > 0.01) {
      // multiply takes the blue out of the snow, a little added amber puts the brightness back
      const k = clamp(warm, 0, 1.25);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = rgba('#ffe9cc', Math.min(1, k * 0.85));
      g.fillRect(0, 0, VW, VH);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba('#ffa640', k * 0.09);
      g.fillRect(0, 0, VW, VH);
      g.globalCompositeOperation = 'source-over';
    }
    this._drawUI(g, camX, t);
    if (this.iris) this._drawIris(g);
  }

  _drawHouses(g, camX, t) {
    for (const a of this.world.houses) {
      const h = a.spec;
      if (h.x > camX + VW + 20 || h.x + h.w < camX - 20 || !h.delivered) continue;
      // windows come on one after another
      a.wins.forEach((wn, k) => {
        const lit = clamp(h.lit * 1.7 - k * 0.45, 0, 1);
        if (lit <= 0) return;
        g.globalAlpha = lit;
        g.drawImage(wn.lit, wn.x, wn.y);
        g.globalAlpha = 1;
        if (wn.main && lit > 0.5) this._drawFamily(g, wn, h, t);
        if (wn.cat && lit >= 1) this._drawCat(g, wn, t);
        g.globalAlpha = lit; g.drawImage(wn.over, wn.x, wn.y); g.globalAlpha = 1;
      });
      if (a.dormerWin && h.lit > 0.7) { g.fillStyle = P.lit2; g.fillRect(a.dormerWin.x, a.dormerWin.y, 3, 3); g.fillStyle = P.lit0; g.fillRect(a.dormerWin.x + 1, a.dormerWin.y + 1, 1, 1); }
      if (h.lit > 0.3) { g.fillStyle = P.lit2; g.fillRect(a.lantern.x, a.lantern.y, 3, 4); g.fillStyle = P.lit0; g.fillRect(a.lantern.x + 1, a.lantern.y + 1, 1, 2); }
      const fi = h.doorOpen > 0.85 ? 3 : h.doorOpen > 0.5 ? 2 : h.doorOpen > 0.12 ? 1 : 0;
      if (fi) g.drawImage(a.door.frames[fi], a.door.x, a.door.y);
    }
  }

  _drawFamily(g, wn, h, t) {
    const fam = FAMILIES[h.family % FAMILIES.length];
    const since = h.t - 1.6;
    const again = h.waveAgain ? t - h.waveAgain : 99;
    const waving = (since > 0.3 && since < 4.4) || again < 2.4;
    fam.forEach((f, i) => {
      const pop = easeBack(clamp((since - i * 0.14) / 0.35, 0, 1));
      if (pop <= 0) return;
      const bob = waving && f.kid ? Math.round(Math.abs(Math.sin(t * 9 + i * 2)) * 1.4) : 0;
      const top = wn.y + wn.h - Math.round(f.h * pop) - bob;
      const x = wn.x + f.x;
      const bot = wn.y + wn.h;
      const hw = f.kid ? 3 : 3, hx = x + Math.floor((f.w - hw) / 2);
      g.fillStyle = SIL;
      g.fillRect(hx, top, hw, 3);                         // head
      if (top + 3 < bot) g.fillRect(x + 1, top + 3, f.w - 2, 1); // neck and shoulders
      if (top + 4 < bot) g.fillRect(x, top + 4, f.w, bot - top - 4);
      if (f.hat) { g.fillRect(hx - 1, top, hw + 2, 1); g.fillRect(hx, top - 2, hw, 2); }
      if (f.bun) g.fillRect(hx + 1, top - 1, 2, 1);
      if (f.kid) { g.fillStyle = SIL2; g.fillRect(hx, top - 1, 1, 1); g.fillRect(hx + hw - 1, top - 1, 1, 1); g.fillStyle = SIL; }
      // Waving: an arm raised over the head, swinging side to side like a metronome and
      // holding at each end. Drawn in the silhouette colour, because a dark arm against the
      // lit pane is what reads on a small screen.
      if (waving && pop >= 1) {
        const ph = Math.sin(t * 7 + i * 1.7);
        const reach = f.kid ? 2 : 3;
        const tip = clamp(Math.round(clamp(ph * 1.6, -1, 1) * reach), wn.x + 2 - (hx + 1), wn.x + wn.w - 3 - (hx + 1));
        const sx = f.wave > 0 ? x + f.w - 1 : x, sy = top + 4;   // shoulder
        const hx0 = hx + 1 + tip, hy0 = top - (f.hat ? 5 : 4) + (tip === 0 ? 0 : 1); // the hand, over the head
        for (let k = 0; k <= 4; k++) {                           // the arm, shoulder to hand
          const u = k / 4;
          g.fillRect(Math.round(sx + (hx0 - sx) * u), Math.round(sy + (hy0 + 2 - sy) * u), 1, 2);
        }
        g.fillRect(hx0 - 1, hy0, 3, 2); g.fillRect(hx0, hy0 - 1, 1, 1); // a mitten
      }
    });
  }

  _drawCat(g, wn, t) {
    const x = wn.x + 2, y = wn.y + wn.h - 5;
    g.fillStyle = SIL;
    for (let j = 0; j < CAT.length; j++) for (let i = 0; i < 7; i++) if (CAT[j][i] === 'k') g.fillRect(x + i, y + j, 1, 1);
    // tail flicks, eyes blink
    const fl = Math.sin(t * 2.6) > 0.3;
    g.fillRect(x + 6, y + (fl ? 2 : 3), 1, 2); g.fillRect(x + 7, y + (fl ? 1 : 3), 1, 1);
    if ((t % 3.7) > 0.18) { g.fillStyle = P.lit1; g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x + 3, y + 1, 1, 1); }
  }

  /** 0 dark, 1 warm white (its house has its present), 2 full colour (the finale wave has passed). */
  _bulb(b) {
    const f = this.fin;
    if (f && f.wave >= 0 && b.d <= f.wave) return 2;
    if (b.hid >= 0) { const h = this.level.houses[b.hid]; if (h.delivered && h.t > 1.1 + b.hd / 240) return 1; }
    return 0;
  }

  _drawStrings(g, camX, t) {
    const beat = this.sound.beat;
    for (const b of this.world.strings.bulbs) {
      if (b.x < camX - 8 || b.x > camX + VW + 8) continue;
      const st = this._bulb(b);
      if (!st) continue;
      if (st === 1) {
        const tw = Math.sin(t * 2.3 + b.ph) > -0.92;
        g.fillStyle = tw ? P.lit2 : P.lit4; g.fillRect(b.x, b.y, 1, 2);
        if (tw) { g.fillStyle = P.lit0; g.fillRect(b.x, b.y + 1, 1, 1); }
        continue;
      }
      const on = Math.sin(t * 3 + b.ph + Math.floor(beat) * 1.1) > -0.75;
      const col = BULB_COLORS[b.col];
      g.fillStyle = on ? col.c : col.glow;
      g.fillRect(b.x, b.y, 1, 2);
      if (on) { g.fillStyle = P.snow0; g.fillRect(b.x, b.y + 1, 1, 1); }
    }
  }

  _drawTree(g, camX, t) {
    const f = this.fin, tr = this.world.tree;
    if (!f || tr.wx > camX + VW || tr.wx + tr.w < camX) return;
    const beat = this.sound.beat;
    for (let k = 0; k < tr.nTiers; k++) {
      const lt = f.tiers[k];
      if (lt < 0) continue;
      const band = tr.tiers[k];
      const a = easeOut(lt / 0.35);
      // reveal the lit painting of this tier: from its crown down to the crown of the tier below
      const top = Math.round(k === tr.nTiers - 1 ? band.y0 - 3 : band.y0);
      const bot = Math.round(k === 0 ? tr.wy + tr.h : tr.tiers[k - 1].y0);
      g.globalAlpha = a;
      g.drawImage(tr.lit, 0, top - tr.wy, tr.w, bot - top, tr.wx, top, tr.w, bot - top);
      g.globalAlpha = 1;
    }
    for (const b of tr.bulbs) {
      const lt = f.tiers[b.tier];
      if (lt < 0) continue;
      // a chase that steps on the beat, plus a soft individual twinkle
      const chase = (b.col + Math.floor(beat * 2)) % 5 !== 0;
      const tw = Math.sin(t * 5 + b.ph) > -0.86;
      const col = BULB_COLORS[b.col];
      if (chase && tw) { g.fillStyle = col.c; g.fillRect(b.x, b.y - 1, 2, 2); g.fillStyle = P.snow0; g.fillRect(b.x, b.y - 1, 1, 1); }
      else { g.fillStyle = col.glow; g.fillRect(b.x, b.y - 1, 2, 2); }
    }
    for (const b of tr.baubles) {
      if (f.tiers[b.tier] < 0) continue;
      if (Math.sin(t * 2.2 + b.x) > 0.82) { g.fillStyle = P.snow0; g.fillRect(b.x, b.y, 1, 1); }
    }
    if (f.starT >= 0) {
      g.drawImage(tr.lit, tr.star.x - tr.wx - 5, tr.star.y - tr.wy - 5, 11, 11, tr.star.x - 5, tr.star.y - 5, 11, 11);
      // slow turning rays, drawn pixel by pixel so they stay crisp
      const pulse = 0.5 + 0.5 * Math.cos((beat % 1) * Math.PI * 2);
      const grow = easeElastic(clamp(f.starT / 0.9, 0, 1));
      for (let i = 0; i < 8; i++) {
        const ang = t * 0.5 + (i * Math.PI) / 4;
        const len = (i % 2 ? 11 : 21) * grow + pulse * 4;
        for (let r = 6; r < len; r++) {
          const fall = clamp(1 - (r - 6) / (len - 5), 0, 1);
          // the far end of a ray breaks into dots instead of just fading
          if (fall < 0.45 && (r & 1)) continue;
          g.globalAlpha = fall * 0.9;
          g.fillStyle = r < 10 ? P.lit0 : P.gold1;
          g.fillRect(Math.round(tr.star.x + Math.cos(ang) * r), Math.round(tr.star.y + Math.sin(ang) * r), 1, 1);
        }
      }
      g.globalAlpha = 1;
      // and there are presents under the tree after all
      const pc = this.world.presents;
      [-27, -17, 14, 23, -37].forEach((dx, i) => {
        const tp = f.starT - 0.7 - i * 0.17;
        if (tp <= 0) return;
        const pop = easeBack(clamp(tp / 0.32, 0, 1));
        const img = pc[(i + 2) % 5].outlined;
        const hgt = Math.max(1, Math.round(img.height * pop)), x = TREE.x + dx;
        g.drawImage(img, x - 4, groundAt(x) - hgt + 1, img.width, hgt);
        if (tp < 0.4) drawSparkle(g, x + 3, groundAt(x) - 11, tp < 0.2 ? 2 : 1, P.gold0, 1 - tp / 0.4);
      });
    }
  }

  _drawPresents(g, t) {
    const pc = this.world.presents;
    for (const p of this.level.presents) {
      if (p.state !== 'wait') continue;
      // a little hop every couple of seconds says "pick me up"
      const u = (p.t % 2.2) / 0.42;
      const hop = u < 1 ? Math.sin(u * Math.PI) * 3 : 0;
      const sq = u < 1 ? 0 : u < 1.25 ? 1 : 0;
      const img = pc[p.id].outlined;
      if (sq) g.drawImage(img, Math.round(p.x - 5), Math.round(p.y - 8), 11, 9);
      else g.drawImage(img, Math.round(p.x - 4.5), Math.round(p.y - 9 - hop));
      const s = Math.sin(t * 3 + p.id * 2);
      if (s > 0.55) drawSparkle(g, Math.round(p.x + 4 + Math.sin(p.id * 5 + Math.floor(t * 0.9)) * 3), Math.round(p.y - 12 - hop), s > 0.85 ? 1 : 0, P.gold0);
    }
    for (const q of this.tosses) {
      const img = pc[q.id].outlined;
      if (q.t < 0) continue;
      if (q.t < 0.38) {
        const u = q.t / 0.38;
        const x = lerp(q.sx, q.tx, easeOut(u)), y = lerp(q.sy, GY, u * u) - Math.sin(u * Math.PI) * 12;
        g.drawImage(img, Math.round(x - 4.5), Math.round(y - 9));
      } else if (q.t < 0.88) {
        const s = q.sq > 0 ? 1 : 0;
        if (s) g.drawImage(img, Math.round(q.tx - 5.5), GY - 8, 11, 8);
        else g.drawImage(img, Math.round(q.tx - 4.5), GY - 9);
      } else {
        // carried indoors: slides toward the gap and is gone
        const u = clamp((q.t - 0.88) / 0.25, 0, 1), e = easeIn(u);
        const wdt = Math.max(1, Math.round(9 * (1 - e))), hgt = Math.max(1, Math.round(10 * (1 - e * 0.5)));
        g.globalAlpha = 1 - e;
        g.drawImage(img, Math.round(q.tx - 4.5 - e * 3), GY - 1 - hgt - Math.round(e * 2), wdt, hgt);
        g.globalAlpha = 1;
      }
    }
  }

  _drawBirds(g, t) {
    for (const b of this.birds) {
      if (b.st === 'gone') continue;
      let img;
      if (b.st === 'sit') img = (b.t % 2.6) > 2.3 ? this.birdArt.peck : this.birdArt.sit;
      else img = Math.sin(b.t * 30) > 0 ? this.birdArt.up : this.birdArt.down;
      const x = Math.round(b.x), y = Math.round(b.y) - 5;
      if (b.face < 0) { g.save(); g.translate(x + 2, 0); g.scale(-1, 1); g.drawImage(img, -2, y); g.restore(); }
      else g.drawImage(img, x - 2, y);
    }
  }

  _drawFox(g) {
    const fox = this.fox;
    const img = fox.frame();
    const x = Math.round(fox.x), y = Math.round(fox.y + fox.hopY);
    if (fox.face < 0) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(img, -AX - 1, y - AY); g.restore(); }
    else g.drawImage(img, x - AX, y - AY);
  }

  /** Pass one: the light that lamps, lanterns, windows and open doors throw on the street. */
  _glowStreet(g, camX, t, festive) {
    const Lg = this.lights, w = this.world;
    const vis = (x, r) => x > camX - r && x < camX + VW + r;
    // First the re-lit paintings (see light.js): houses that have their present, the lamps
    // that turned up beside them, open doors, and the square once the tree is alight.
    for (const a of w.houses) {
      const h = a.spec;
      if (h.lit > 0.01 && vis(h.x + h.w / 2, h.w)) { g.globalAlpha = h.lit; g.drawImage(a.glow.c, a.glow.x, a.glow.y); }
    }
    for (const l of w.lamps) {
      const up = clamp((l.lv - LAMP_DIM) / (1 - LAMP_DIM), 0, 1);
      if (up > 0.01 && vis(l.x, 60)) { g.globalAlpha = up; g.drawImage(l.boost.c, l.boost.x, l.boost.y); }
    }
    for (const a of w.houses) {
      const h = a.spec;
      if (h.doorOpen > 0.02 && vis(h.doorCX, 70)) { g.globalAlpha = clamp(h.doorOpen, 0, 1); g.drawImage(a.doorGlow.c, a.doorGlow.x, a.doorGlow.y); }
    }
    const f = this.fin;
    const nTiers = f ? f.tiers.filter((v) => v >= 0).length : 0;
    if (nTiers && vis(TREE.x, 140)) {
      g.globalAlpha = clamp((nTiers / 6) * 0.8 + festive * 0.2, 0, 1);
      g.drawImage(w.tree.glow.c, w.tree.glow.x, w.tree.glow.y);
    }
    // Then the glow that hangs in the air round each source: warm rings, never white.
    for (const l of w.lamps) {
      if (!vis(l.x, 50)) continue;
      const fl = 1 + 0.04 * Math.sin(t * 9 + l.x) + 0.03 * Math.sin(t * 23 + l.x * 2);
      g.globalAlpha = clamp((0.4 + 0.6 * l.lv) * fl, 0, 1); g.drawImage(Lg.lamp, l.x - Lg.lamp.width / 2, l.y - Lg.lamp.height / 2);
      g.globalAlpha = 0.5 + 0.5 * l.lv; g.drawImage(Lg.cone.c, Math.round(l.x - Lg.cone.ox), l.y + 3);
    }
    for (const l of w.lanterns) if (vis(l.x, 20)) { g.globalAlpha = 0.7 + 0.06 * Math.sin(t * 8); g.drawImage(Lg.small, Math.round(l.x - Lg.small.width / 2), Math.round(l.y - Lg.small.height / 2)); }
    for (const a of w.houses) {
      const h = a.spec;
      if (!h.delivered || !vis(h.x + h.w / 2, h.w)) continue;
      a.wins.forEach((wn, k) => {
        const lit = clamp(h.lit * 1.7 - k * 0.45, 0, 1);
        if (lit <= 0) return;
        const cx = wn.x + wn.w / 2, cy = wn.y + wn.h / 2;
        g.globalAlpha = lit * (0.6 + 0.04 * Math.sin(t * 5 + k));
        g.drawImage(Lg.window, Math.round(cx - Lg.window.width / 2), Math.round(cy - Lg.window.height / 2));
        // a shaft of window light slanting down through the snowy air
        g.globalAlpha = lit * 0.55;
        g.drawImage(Lg.shaft.c, Math.round(cx - Lg.shaft.ox), wn.y + wn.h + 1);
      });
      if (h.lit > 0.3) { g.globalAlpha = 0.75 * h.lit; g.drawImage(Lg.small, a.lantern.x + 1 - Lg.small.width / 2, a.lantern.y + 2 - Lg.small.height / 2); }
      if (a.dormerWin && h.lit > 0.7) { g.globalAlpha = 0.5; g.drawImage(Lg.small, a.dormerWin.x + 1 - Lg.small.width / 2, a.dormerWin.y + 1 - Lg.small.height / 2); }
    }
    if (f && f.starT >= 0 && vis(TREE.x, 90)) {
      g.globalCompositeOperation = 'lighter';
      const pulse = 0.5 + 0.5 * Math.cos((this.sound.beat % 1) * Math.PI * 2);
      g.globalAlpha = (0.42 + pulse * 0.16) * clamp(f.starT / 0.5, 0, 1);
      g.drawImage(Lg.star, w.tree.star.x - 46, w.tree.star.y - 46);
      g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
  }

  /** Pass two: small halos of the coloured bulbs and the star, over the tree but under the fox. */
  _glowFestive(g, camX, t, festive) {
    const Lg = this.lights, w = this.world, f = this.fin;
    g.globalCompositeOperation = 'lighter';
    const vis = (x, r) => x > camX - r && x < camX + VW + r;
    if (f) {
      const tr = w.tree;
      if (vis(TREE.x, 90)) {
        const beat = this.sound.beat;
        for (const b of tr.bulbs) {
          const lt = f.tiers[b.tier];
          if (lt < 0) continue;
          const chase = (b.col + Math.floor(beat * 2)) % 5 !== 0;
          const pop = lt < 0.3 ? 1 - lt / 0.3 : 0;
          g.globalAlpha = (chase ? 0.4 : 0.12) + pop * 0.5;
          const sp = pop > 0.2 ? Lg.bulbsBig[b.col] : Lg.bulbs[b.col];
          const r = sp.width / 2;
          g.drawImage(sp, b.x - r, b.y - r);
        }
        if (f.starT >= 0) {
          const pulse = 0.5 + 0.5 * Math.cos((beat % 1) * Math.PI * 2);
          const flash = clamp(1 - f.starT / 0.6, 0, 1);
          g.globalAlpha = 0.34 + pulse * 0.14 + flash * 0.5; g.drawImage(Lg.starCore, tr.star.x - 14, tr.star.y - 14);
        }
      }
      if (f.starT >= 0 && f.starT < 0.7) {
        // the star comes on with a bloom that opens from it, not a flash over the whole screen
        const u = f.starT / 0.7;
        g.globalAlpha = (1 - u) * (1 - u) * 0.75;
        const bl = Lg.blooms[Math.min(Lg.blooms.length - 1, Math.floor((0.5 + 0.5 * easeOut(u)) * 12) - 6)];
        g.drawImage(bl, tr.star.x - bl.width / 2, tr.star.y - bl.height / 2);
      }
    }
    for (const b of w.strings.bulbs) {
      if (!vis(b.x, 8)) continue;
      const st = this._bulb(b);
      if (st === 2) {
        const fresh = clamp(1 - (f.wave - b.d) / 160, 0, 1);
        g.globalAlpha = 0.5 + fresh * 0.5;
        const sp = fresh > 0.3 ? Lg.bulbsBig[b.col] : Lg.bulbs[b.col];
        const r = sp.width / 2;
        g.drawImage(sp, b.x - r, b.y + 1 - r);
      } else if (st === 1) {
        const h = this.level.houses[b.hid];
        const fresh = clamp(1 - (h.t - 1.1 - b.hd / 240) / 0.35, 0, 1);
        g.globalAlpha = 0.5 + fresh * 0.5;
        const sp = fresh > 0.3 ? Lg.warmBulbBig : Lg.warmBulb;
        const r = sp.width / 2;
        g.drawImage(sp, b.x - r, b.y + 1 - r);
      }
    }
    // a touch of light travels with the fox so it never sinks into the dusk
    g.globalAlpha = 0.22;
    g.drawImage(Lg.fox, Math.round(this.fox.x - 18), Math.round(this.fox.y - 8 - 18));
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------------ UI
  _drawLetters(g, dt, x0, y0, each) {
    dt.letters.forEach((l, i) => {
      const o = each ? each(i, l) : null;
      if (o && o.a <= 0) return;
      if (o && o.a < 1) g.globalAlpha = o.a;
      g.drawImage(l.canvas, Math.round(x0 + l.x + (o ? o.dx || 0 : 0)), Math.round(y0 + l.y + (o ? o.dy || 0 : 0)));
      g.globalAlpha = 1;
    });
  }

  _drawUI(g, camX, t) {
    const hide = this.hideUI;
    // logo: part of the picture, not of the HUD
    if (this.state === 'title' || (this.logoOut >= 0 && this.logoOut < 0.9)) {
      const out = this.logoOut;
      const each = (line) => (i) => {
        const fl = Math.sin(t * 1.6 + i * 0.5 + line) * 1.2;
        if (out < 0) return { a: 1, dy: Math.round(fl) };
        const u = clamp((out - i * 0.025 - line * 0.08) / 0.4, 0, 1);
        return { a: 1 - u, dy: Math.round(fl) - easeIn(u) * 26 };
      };
      this._drawLetters(g, this.logo1, Math.round((VW - this.logo1.width) / 2), 15, each(0));
      this._drawLetters(g, this.logo2, Math.round((VW - this.logo2.width) / 2), 43, each(1));
      if (out < 0) {
        // glints wandering over the lettering
        const k = Math.floor(t * 1.7);
        const r = rng(k * 7 + 3);
        const gx = Math.round(VW / 2 - 100 + r() * 200), gy = Math.round(18 + r() * 44);
        const u = (t * 1.7) % 1;
        drawSparkle(g, gx, gy, u > 0.3 && u < 0.7 ? 2 : 1, P.snow0, Math.sin(u * Math.PI));
        if (!hide) {
          g.globalAlpha = 0.9 + 0.1 * Math.sin(t * 3.2);
          drawTextO(g, 'PRESS SPACE TO START', VW / 2, 74, P.snow0, 0.5);
          g.globalAlpha = 1;
        }
      }
    }
    // area card
    if (!hide && this.cardT >= 0 && this.cardT < 2.5) {
      const ct = this.cardT;
      const a = ct < 0.4 ? ct / 0.4 : ct > 2 ? 1 - (ct - 2) / 0.5 : 1;
      const x0 = Math.round((VW - this.card.width) / 2);
      const wLine = Math.round(easeOut(clamp(ct / 0.7, 0, 1)) * 66);
      g.globalAlpha = a;
      g.fillStyle = P.ui;
      g.fillRect(VW / 2 - wLine, 73, wLine * 2, 1);
      g.fillStyle = P.uiShade; g.fillRect(VW / 2 - wLine, 74, wLine * 2, 1);
      g.globalAlpha = 1;
      this._drawLetters(g, this.card, x0, 46, (i) => {
        const u = clamp((ct - i * 0.035) / 0.4, 0, 1);
        return { a: Math.min(a, u), dy: (1 - easeBack(u)) * 8 };
      });
      g.globalAlpha = a * clamp((ct - 0.5) / 0.4, 0, 1);
      drawTextO(g, 'CHRISTMAS EVE', VW / 2, 78, P.gold0, 0.5);
      g.globalAlpha = 1;
    }
    // end card
    if (this.state === 'end') this._drawEnd(g, t, hide);
    if (this.paused) this._drawPause(g);
    if (hide) { if (this.starEl) this.starEl.style.display = 'none'; return; }

    // HUD: five tiny presents
    if (this.hudIn > 0 && this.state !== 'title' && this.state !== 'end') {
      const y = Math.round(lerp(-12, 6, easeOut(this.hudIn)));
      const pc = this.world.presents;
      this.slots.forEach((s, i) => {
        const x = 7 + i * 11;
        if (s.on) {
          const u = clamp(s.t / 0.4, 0, 1), sc = easeBack(u);
          const sz = Math.max(1, Math.round(9 * (0.4 + 0.6 * sc)));
          g.drawImage(pc[i].outlined, x + ((9 - sz) >> 1), y + ((10 - sz) >> 1), sz, sz + 1);
          if (s.t < 0.6) drawSparkle(g, x + 8, y + 1, s.t < 0.3 ? 2 : 1, P.gold0, 1 - s.t / 0.6);
        } else {
          g.fillStyle = P.uiShade; g.fillRect(x, y + 2, 9, 8); g.fillRect(x + 3, y + 1, 3, 1);
          g.fillStyle = P.ink3; g.fillRect(x + 1, y + 3, 7, 6);
          g.fillStyle = P.uiDim;
          g.fillRect(x + 1, y + 3, 7, 1); g.fillRect(x + 4, y + 2, 1, 7); g.fillRect(x + 1, y + 5, 7, 1);
        }
      });
      // bells rung: shows for a moment after each ring, then gets out of the way
      if (this.bellShow > 0) {
        const hop = this.bellShow > 2.85 ? 1 : 0;
        g.globalAlpha = clamp(this.bellShow / 0.4, 0, 1);
        drawBell(g, 69, y + 1 - hop, 0, true);
        drawTextO(g, `${this.bellN}/${this.bells.length}`, 76, y + 3 - hop, P.gold0, 0);
        g.globalAlpha = 1;
      }
    }
    // controls, once, until they have been used
    if (this.hintA > 0.02) {
      const a = this.hintA, y = 164 + Math.round((1 - a) * 4);
      // a soft dark plate keeps the hint readable over whatever passes in the foreground
      const caps = [keycap('A'), keycap('D'), keycap('SPACE')];
      const total = caps[0].width + 2 + caps[1].width + 4 + textWidth('MOVE') + 12 + caps[2].width + 4 + textWidth('JUMP');
      let x = Math.round((VW - total) / 2);
      g.globalAlpha = a;
      g.fillStyle = P.uiShade;
      g.fillRect(x - 6, y - 5, total + 12, 15); g.fillRect(x - 7, y - 4, total + 14, 13);
      g.fillStyle = P.ink3;
      g.fillRect(x - 6, y - 4, total + 12, 13);
      g.globalAlpha = a;
      const cap = (c) => { g.drawImage(c, x, y - 2); x += c.width + 2; };
      cap(caps[0]); cap(caps[1]);
      x += 2; drawText(g, 'MOVE', x, y, P.ui, 0, null); x += textWidth('MOVE') + 12;
      cap(caps[2]);
      x += 2; drawText(g, 'JUMP', x, y, P.ui, 0, null);
      g.globalAlpha = 1;
    }
    if (this.wayHint && this.state === 'play') {
      const wh = this.wayHint, fox = this.fox;
      const pop = easeBack(clamp(wh.t / 0.2, 0, 1));
      const bx = Math.round(fox.x - camX), by = Math.round(fox.y - 34 - pop * 5);
      g.globalAlpha = wh.t > 1 ? 1 - (wh.t - 1) / 0.3 : clamp(wh.t / 0.1, 0, 1);
      g.fillStyle = P.uiShade; g.fillRect(bx - 12, by - 2, 24, 13); g.fillRect(bx - 1, by + 11, 3, 2);
      g.fillStyle = P.ui; g.fillRect(bx - 11, by - 1, 22, 11); g.fillRect(bx - 1, by + 10, 2, 1);
      g.fillStyle = P.uiShade; g.fillRect(bx - 12, by - 2, 1, 1); g.fillRect(bx + 11, by - 2, 1, 1); g.fillRect(bx - 12, by + 10, 1, 1); g.fillRect(bx + 11, by + 10, 1, 1);
      // a present to fetch or a door to find, and the way to it
      const ix = wh.dir >= 0 ? bx - 9 : bx + 2, ax = (wh.dir >= 0 ? bx + 3 : bx - 8) + (Math.sin(t * 12) > 0 ? wh.dir : 0);
      if (wh.door) {
        g.fillStyle = P.uiShade; g.fillRect(ix, by, 7, 9);
        g.fillStyle = P.plum1; g.fillRect(ix + 1, by + 1, 5, 8);
        g.fillStyle = P.plum0; g.fillRect(ix + 1, by + 1, 5, 1);
        g.fillStyle = P.gold1; g.fillRect(ix + 4, by + 5, 1, 1);
      } else g.drawImage(this.world.presents[wh.pid].plain, ix, by);
      if (wh.dir) drawText(g, wh.dir > 0 ? '>' : '<', ax, by + 1, P.uiShade, 0, null);
      else { const dy = Math.sin(t * 12) > 0 ? 1 : 0; g.fillStyle = P.uiShade; g.fillRect(ax, by + 2 + dy, 5, 1); g.fillRect(ax + 1, by + 3 + dy, 3, 2); g.fillRect(ax + 2, by + 5 + dy, 1, 2); }
      g.globalAlpha = 1;
    }
    // door prompts
    if (this.state === 'play') {
      const fox = this.fox;
      for (const h of this.level.houses) {
        if (h.delivered) continue;
        const sx = h.doorCX - camX;
        if (sx < -20 || sx > VW + 20) continue;
        const near = this.nearDoor === h;
        const dist = Math.abs(fox.x - h.doorCX);
        if (dist > 110) continue;
        if (this.wayHint && dist < 26) continue; // the fox's own bubble is up: one at a time
        const a = clamp((110 - dist) / 40, 0, 1);
        const bob = Math.round(Math.sin(t * 4) * 1.2);
        const bx = Math.round(sx), by = GY - DOOR_H - 20 + bob;
        g.globalAlpha = a;
        if (near && fox.carry >= 0) {
          const c = keycap('E');
          g.drawImage(c, bx - 6, by - 1);
          drawText(g, '_', bx, by + 12, P.ui, 0.5);
        } else {
          // a little bubble that says "a present, please"
          g.fillStyle = P.uiShade; g.fillRect(bx - 7, by - 2, 14, 13); g.fillRect(bx - 1, by + 11, 3, 2);
          g.fillStyle = P.ui; g.fillRect(bx - 6, by - 1, 12, 11); g.fillRect(bx - 1, by + 10, 2, 1);
          g.fillStyle = P.uiShade; g.fillRect(bx - 7, by - 2, 1, 1); g.fillRect(bx + 6, by - 2, 1, 1); g.fillRect(bx - 7, by + 10, 1, 1); g.fillRect(bx + 6, by + 10, 1, 1);
          // any present suits any house: show the one being carried, or a faint one to say "bring one"
          g.globalAlpha = a * (fox.carry >= 0 ? 1 : 0.5 + 0.2 * Math.sin(t * 3));
          g.drawImage(this.world.presents[fox.carry >= 0 ? fox.carry : h.id].plain, bx - 4, by);
        }
        g.globalAlpha = 1;
      }
    }
  }

  _drawEnd(g, t, hide) {
    const et = this.endT;
    const cx = 100;
    const drop = (line, base) => (i) => {
      const u = clamp((et - base - i * 0.07) / 0.5, 0, 1);
      if (u <= 0) return { a: 0 };
      const fl = Math.sin(t * 2 + i * 0.6 + line) * 1.1;
      return { a: clamp(u * 3, 0, 1), dy: (1 - easeBack(u)) * -22 + Math.round(fl) };
    };
    this._drawLetters(g, this.merry1, Math.round(cx - this.merry1.width / 2), 13, drop(0, 0.1));
    this._drawLetters(g, this.merry2, Math.round(cx - this.merry2.width / 2), 41, drop(1, 0.5));
    // letter ticks
    const li = Math.floor((et - 0.1) / 0.07);
    if (li !== this._lastLetter && li >= 0 && li < 5) { this._lastLetter = li; this.sound.tick8(li); }
    const li2 = Math.floor((et - 0.5) / 0.07);
    if (li2 !== this._lastLetter2 && li2 >= 0 && li2 < 9) { this._lastLetter2 = li2; this.sound.tick8(li2 + 1); }
    // presents count
    const ca = clamp((et - 1.5) / 0.5, 0, 1);
    if (ca > 0) {
      g.globalAlpha = ca;
      const pc = this.world.presents;
      const n = this.level.delivered;
      const label = `${n} PRESENTS DELIVERED`;
      const tw = textWidth(label);
      const total = n * 10 + 4 + tw;
      let x = Math.round(cx - total / 2);
      for (let i = 0; i < n; i++) {
        const u = clamp((et - 1.5 - i * 0.09) / 0.3, 0, 1);
        if (u > 0) g.drawImage(pc[i].outlined, x, Math.round(71 - Math.sin(u * Math.PI) * 4 + (1 - u) * 3));
        x += 10;
      }
      drawTextO(g, label, x + 4, 73, P.ui, 0);
      if (this.bellN > 0) {
        const all = this.bellN === this.bells.length;
        const bl = all ? `ALL ${this.bellN} BELLS RUNG` : `${this.bellN} OF ${this.bells.length} BELLS RUNG`;
        const bx = Math.round(cx - (textWidth(bl) + 10) / 2);
        g.globalAlpha = clamp((et - 2.1) / 0.5, 0, 1);
        drawBell(g, bx + 3, 83, 0, true);
        drawTextO(g, bl, bx + 10, 85, P.gold0, 0);
        if (all) drawSparkle(g, bx + 3, 82, Math.sin(t * 5) > 0 ? 2 : 1, P.snow0, 0.9);
      }
      g.globalAlpha = 1;
    }
    if (hide) return;
    if (et > 2.8) {
      g.globalAlpha = (0.92 + 0.08 * Math.sin(t * 3.2)) * clamp((et - 2.8) / 0.5, 0, 1);
      drawTextO(g, 'PRESS SPACE TO PLAY AGAIN', VW / 2, 158, P.snow0, 0.5);
      g.globalAlpha = 1;
    }
    // a small, one-time nudge to star the project; never during play
    if (et > 5) {
      if (!this.starShown) {
        let seen = false;
        try { seen = localStorage.getItem(STAR_KEY) === '1'; } catch { seen = false; }
        this.starShown = true; this.starVisible = !seen;
        if (!seen) { try { localStorage.setItem(STAR_KEY, '1'); } catch { /* private mode */ } }
      }
      if (this.starVisible) {
        const a = clamp((et - 5) / 0.8, 0, 1);
        const label = 'STAR IT ON GITHUB';
        const tw = textWidth(label), bw = tw + 14, bx = 10, by = 165;
        g.globalAlpha = a * 0.8;
        drawTextO(g, '*', bx + 1, by + 3, P.gold1, 0, P.ink3);
        drawTextO(g, label, bx + 11, by + 3, P.uiDim, 0, P.ink3);
        g.globalAlpha = 1;
        if (this.starEl) {
          const s = this.scale || 1;
          const st = this.starEl.style;
          st.display = 'block'; st.left = bx * s + 'px'; st.top = by * s + 'px'; st.width = bw * s + 'px'; st.height = 13 * s + 'px';
        }
      }
    }
  }

  _drawIris(g) {
    const ir = this.iris;
    const u = ir.dir < 0 ? 1 - easeInOut(clamp(ir.t, 0, 1)) : easeInOut(clamp(ir.t, 0, 1));
    const cx = Math.round(this.fox.x - clamp(Math.round(this.cam.x), 0, W - VW)), cy = Math.round(this.fox.y - 8);
    const R = u * 380;
    g.fillStyle = P.sky2;
    for (let y = 0; y < VH; y++) {
      const dy = y - cy;
      if (Math.abs(dy) >= R) { g.fillRect(0, y, VW, 1); continue; }
      const half = Math.round(Math.sqrt(R * R - dy * dy));
      if (cx - half > 0) g.fillRect(0, y, cx - half, 1);
      if (cx + half < VW) g.fillRect(cx + half, y, VW - cx - half, 1);
    }
  }

  // ------------------------------------------------------------------ setup helpers
  _mist() {
    const [c, g] = mk(640, 52);
    const img = g.createImageData(640, 52);
    const r = rng(17);
    const blobs = [];
    for (let i = 0; i < 16; i++) blobs.push([r() * 640, 14 + r() * 26, 50 + r() * 80, 7 + r() * 9]);
    for (let y = 0; y < 52; y++)
      for (let x = 0; x < 640; x++) {
        let a = 0;
        for (const [bx, by, rw, rh] of blobs) {
          let dx = Math.abs(x - bx); if (dx > 320) dx = 640 - dx;
          const d = (dx / rw) ** 2 + ((y - by) / rh) ** 2;
          if (d < 1) a += (1 - d) * 0.34;
        }
        a = Math.min(0.42, a) + clamp((y - 20) / 60, 0, 0.18);
        const q = a * 6, lo = Math.floor(q);
        a = (lo + (band(q - lo, x, y) ? 1 : 0)) / 6;
        const i = (y * 640 + x) * 4;
        img.data[i] = 246; img.data[i + 1] = 200; img.data[i + 2] = 200; img.data[i + 3] = Math.round(a * 255);
      }
    g.putImageData(img, 0, 0);
    return c;
  }

  _favicon() {
    try {
      const fox = new Fox(this.level);
      fox.sprite.rim = P.ink;
      for (let i = 0; i < 100; i++) fox.sprite.sim(STEP, 'idle', 0, 0, i * STEP, false);
      const img = fox.sprite.compose({ anim: 'idle', frame: 0, head: 'normal', carry: -1 });
      const [c, g] = mk(64, 64);
      g.fillStyle = P.sky3; g.fillRect(0, 0, 64, 64);
      g.fillStyle = P.snow1; g.fillRect(0, 50, 64, 14);
      g.drawImage(img, AX - 15, AY - 23, 28, 24, 4, 2, 56, 48);
      const link = document.getElementById('favicon');
      if (link) link.href = c.toDataURL('image/png');
    } catch { /* cosmetic only */ }
  }

  _drawPause(g) {
    g.globalAlpha = 0.5; g.fillStyle = P.ink; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1;
    const x0 = Math.round((VW - this.pauseCard.width) / 2);
    this._drawLetters(g, this.pauseCard, x0, 62, () => ({ a: 1, dy: 0 }));
    g.fillStyle = P.ui; g.fillRect(VW / 2 - 40, 89, 80, 1);
    g.fillStyle = P.uiShade; g.fillRect(VW / 2 - 40, 90, 80, 1);
    drawTextO(g, 'PRESS ESC TO RESUME', VW / 2, 94, P.gold0, 0.5);
  }

  _resize() {
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min((window.innerWidth * dpr) / VW, (window.innerHeight * dpr) / VH);
    const s = (fit >= 1 ? Math.floor(fit) : fit) / dpr;
    this.scale = s;
    this.canvas.style.width = VW * s + 'px';
    this.canvas.style.height = VH * s + 'px';
  }

  // ------------------------------------------------------------------ test hooks
  api() {
    const game = this;
    return {
      game,
      setManual(v) {
        game.manual = v; game.vin = v ? {} : null;
        if (!v) { game.last = 0; game.acc = 0; game.frames.length = 0; game.cpu.length = 0; game.sound.init(); }
      },
      /** Test hook: hand over all five presents at once and stand at the last door, so the finale can be inspected directly. */
      skipToFinale() {
        const g = game;
        for (const hs of g.level.houses) { hs.delivered = true; hs.t = 3; hs.order = hs.id; g.slots[hs.id].on = true; }
        for (const p of g.level.presents) p.state = 'done';
        g.level.delivered = 5; g.warmTarget = 1; g.warmth = 0.8;
        g.fox.x = 3181; g.fox.y = groundAt(3181); g.fox.vx = 0; g.fox.carry = -1; g.fox.control = false; g.cam.x = 3020;
        g.state = 'finale'; g.hudIn = 1;
        g.fin = { phase: 'deliver', t: 2.2, tiers: [-1, -1, -1, -1, -1, -1], starT: -1, wave: -1, fw: 0, rockets: [], flashes: [] };
        g.sound.setLevel(4);
      },
      /** Advance n frames (two fixed steps each) with the given keys held, then draw once. */
      advance(n, keys = {}) {
        game.vin = keys;
        for (let i = 0; i < n * 2; i++) game.update(STEP);
        game.render();
        return this.info();
      },
      info() {
        const f = game.fox;
        return {
          state: game.state, t: +game.t.toFixed(3), x: +f.x.toFixed(2), y: +f.y.toFixed(2), vx: +f.vx.toFixed(1), vy: +f.vy.toFixed(1),
          onGround: f.onGround, plat: f.plat ? f.plat.kind : null, carry: f.carry, anim: f.anim, face: f.face,
          delivered: game.level.delivered, camX: +game.cam.x.toFixed(1), fin: game.fin ? game.fin.phase : null,
          starT: game.fin ? +game.fin.starT.toFixed(2) : -1, dropT: +f.dropT.toFixed(2), playT: +game.playT.toFixed(2),
          particles: game.parts.list.length + game.sky.list.length, rcam: game.rcamX || 0,
          endT: +game.endT.toFixed(2), ground: groundAt(f.x), near: game.nearDoor ? game.nearDoor.id : null,
          bells: game.bellN, bellsAll: game.bells.length,
        };
      },
      stats() {
        const fr = game.frames.slice(-300).filter((v) => v > 0), cp = game.cpu.slice(-300);
        const avg = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length);
        const sorted = fr.slice().sort((a, b) => a - b);
        return { fps: +(1000 / avg(fr)).toFixed(1), p95: +(sorted[Math.floor(sorted.length * 0.95)] || 0).toFixed(2), worst: +(sorted[sorted.length - 1] || 0).toFixed(2), cpuAvg: +avg(cp).toFixed(3), cpuMax: +Math.max(...cp).toFixed(3), n: fr.length, late: fr.filter((v) => v > 1000 / 60 + 1.5).length, cpuLate: cp.filter((v) => v > 1000 / 60).length };
      },
      audio() { const m = game.sound.meter(); return m ? { ...m, level: game.sound.level, beat: +game.sound.beat.toFixed(2) } : null; },
      level: game.level,
      tune: TUNE,
    };
  }
}

export function boot(params) {
  const game = new Game(params);
  window.__game = game.api();
  game.start();
}
