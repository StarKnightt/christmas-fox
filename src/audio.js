// All sound is synthesised with the Web Audio API: a layered music-box tune that grows
// with every delivery, plus soft one-shot effects. No audio files.
const A4 = 440;
const NOTE = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 };
export function hz(n) {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  return A4 * Math.pow(2, (NOTE[m[1]] + (parseInt(m[2], 10) - 4) * 12) / 12);
}

export const BPM = 96;
export const BEAT = 60 / BPM;      // 0.625 s
const STEP = BEAT / 2;             // eighth notes
const BAR = BEAT * 4;

// Eight-bar sections, eight eighth-note slots per bar.
const _ = null;
const A_MEL = [
  ['D5', _, 'B4', 'D5', 'G5', _, 'D5', _],
  ['E5', _, _, 'D5', 'B4', _, 'G4', _],
  ['C5', _, 'E5', 'G5', 'E5', _, 'C5', _],
  ['D5', _, _, _, 'A4', 'B4', 'C5', 'D5'],
  ['B4', _, 'D5', 'G5', 'B5', _, 'G5', _],
  ['A5', _, 'G5', 'E5', 'C5', _, 'E5', _],
  ['D5', _, 'C5', 'A4', 'F#4', _, 'A4', _],
  ['G4', _, _, _, _, _, _, 'D5'],
];
const B_MEL = [
  ['G5', _, _, 'D5', 'B4', _, 'D5', _],
  ['E5', _, 'G5', _, 'B5', _, 'G5', _],
  ['E5', _, _, 'C5', 'G4', _, 'C5', _],
  ['F#5', _, 'E5', 'D5', 'A4', _, _, _],
  ['G5', _, _, 'D5', 'B4', _, 'D5', _],
  ['E5', _, 'G5', _, 'C6', _, 'G5', _],
  ['A5', _, 'G5', 'F#5', 'E5', _, 'F#5', _],
  ['G5', _, _, _, _, _, _, 'D5'],
];
const FORM = [A_MEL, A_MEL, B_MEL, A_MEL];
// chord per half bar: [bass, pad notes, arp notes]
const CH = {
  G: ['G2', ['G3', 'D4', 'B4'], ['G3', 'B3', 'D4', 'G4']],
  Em: ['E2', ['E3', 'B3', 'G4'], ['E3', 'G3', 'B3', 'E4']],
  C: ['C3', ['C4', 'E4', 'G4'], ['C3', 'E3', 'G3', 'C4']],
  D: ['D3', ['D4', 'F#4', 'A4'], ['D3', 'F#3', 'A3', 'D4']],
  GB: ['B2', ['B3', 'D4', 'G4'], ['B2', 'D3', 'G3', 'B3']],
  Am: ['A2', ['A3', 'C4', 'E4'], ['A2', 'C3', 'E3', 'A3']],
};
const PROG = [['G', 'G'], ['Em', 'Em'], ['C', 'C'], ['D', 'D'], ['GB', 'GB'], ['C', 'C'], ['Am', 'D'], ['G', 'G']];
const ARP = [0, 2, 1, 3];

export class Sound {
  constructor() {
    this.ctx = null; this.muted = false;
    this.songT = 0; this.playing = false; this.level = 0; this.mode = 'play';
    this.nextStep = 0; this.finaleStep = -1;
    this.stepT = 0;
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.72;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
      this.master.connect(comp); comp.connect(ctx.destination);
      // a tap on the final mix, read only by the automated check (is there sound, does it clip)
      this.tap = ctx.createAnalyser(); this.tap.fftSize = 2048; comp.connect(this.tap);
      this.music = ctx.createGain(); this.music.gain.value = 0.9; this.music.connect(this.master);
      this.sfx = ctx.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
      // tone opens up as the street warms
      this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 2600; this.tone.Q.value = 0.3;
      this.musicIn = ctx.createGain(); this.musicIn.connect(this.tone); this.tone.connect(this.music);
      // reverb from a synthesised impulse
      const len = Math.floor(ctx.sampleRate * 2.4);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          lp += ((Math.random() * 2 - 1) - lp) * (0.55 - t * 0.4);
          d[i] = lp * Math.pow(1 - t, 2.6);
        }
      }
      this.rev = ctx.createConvolver(); this.rev.buffer = ir;
      const revOut = ctx.createGain(); revOut.gain.value = 0.5;
      this.rev.connect(revOut); revOut.connect(this.master);
      this.revSend = ctx.createGain(); this.revSend.gain.value = 0.5; this.revSend.connect(this.rev);
      this.tone.connect(this.revSend);
      this.sfxRev = ctx.createGain(); this.sfxRev.gain.value = 0.3; this.sfxRev.connect(this.rev);
      this.sfx.connect(this.sfxRev);
      // noise source material
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      this._wind();
    } catch { this.ctx = null; }
  }
  get ok() { return !!this.ctx && this.ctx.state === 'running'; }
  /** Peak and RMS of the last ~43 ms of output, for the automated check. */
  meter() {
    if (!this.ok || !this.tap) return null;
    const buf = new Float32Array(this.tap.fftSize);
    this.tap.getFloatTimeDomainData(buf);
    let peak = 0, sum = 0;
    for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > peak) peak = v; sum += v * v; }
    return { peak, rms: Math.sqrt(sum / buf.length) };
  }
  now() { return this.ctx.currentTime; }
  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.now(), 0.03);
    return this.muted;
  }

  // ------------------------------------------------------------ voices
  _env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  _osc(type, f, t, dur, out, detune = 0) {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    o.connect(out); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  _noise(t, dur, out, rate = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf; s.playbackRate.value = rate; s.loop = true;
    s.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return s;
  }
  box(f, t, vel, out = this.musicIn, dur = 1.1) {
    const g = this.ctx.createGain(); g.connect(out);
    this._env(g, t, 0.004, vel, dur);
    this._osc('sine', f, t, dur, g, (Math.random() - 0.5) * 6);
    const g2 = this.ctx.createGain(); g2.connect(out);
    this._env(g2, t, 0.002, vel * 0.3, dur * 0.3);
    this._osc('sine', f * 3.01, t, dur * 0.3, g2);
    const g3 = this.ctx.createGain(); g3.connect(out);
    this._env(g3, t, 0.002, vel * 0.1, dur * 0.12);
    this._osc('sine', f * 5.4, t, dur * 0.12, g3);
  }
  bell(f, t, vel, out = this.sfx, dur = 2) {
    for (const [m, a, d] of [[1, 1, 1], [2, 0.45, 0.6], [2.76, 0.28, 0.42], [5.4, 0.1, 0.2]]) {
      const g = this.ctx.createGain(); g.connect(out);
      this._env(g, t, 0.003, vel * a, dur * d);
      this._osc('sine', f * m, t, dur * d, g);
    }
  }
  pad(freqs, t, dur, vel, bright) {
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = bright ? 1500 : 820; f.Q.value = 0.4;
    const g = this.ctx.createGain(); f.connect(g); g.connect(this.musicIn);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.45);
    g.gain.setValueAtTime(vel, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.7);
    for (const fr of freqs) {
      this._osc('triangle', fr, t, dur + 0.8, f, -6);
      this._osc('sawtooth', fr, t, dur + 0.8, f, 7).frequency.value = fr;
    }
  }
  bass(f, t, dur, vel) {
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = this.ctx.createGain(); lp.connect(g); g.connect(this.musicIn);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    this._osc('sine', f, t, dur, lp); this._osc('triangle', f * 2, t, dur, lp);
  }
  pluck(f, t, vel) {
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.25);
    const g = this.ctx.createGain(); lp.connect(g); g.connect(this.musicIn);
    this._env(g, t, 0.004, vel, 0.34);
    this._osc('triangle', f, t, 0.4, lp);
  }
  sleigh(t, vel, out = this.musicIn) {
    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 7400; hp.Q.value = 1.6;
    const g = this.ctx.createGain(); hp.connect(g); g.connect(out);
    this._env(g, t, 0.002, vel, 0.07);
    this._noise(t, 0.09, hp);
    for (const fr of [5200, 6650]) {
      const g2 = this.ctx.createGain(); g2.connect(out);
      this._env(g2, t, 0.002, vel * 0.16, 0.1);
      this._osc('sine', fr * (1 + (Math.random() - 0.5) * 0.02), t, 0.1, g2);
    }
  }
  _wind() {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.5;
    const g = this.ctx.createGain(); g.gain.value = 0.022;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lg = this.ctx.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(bp.frequency);
    const lfo2 = this.ctx.createOscillator(); lfo2.frequency.value = 0.13;
    const lg2 = this.ctx.createGain(); lg2.gain.value = 0.01; lfo2.connect(lg2); lg2.connect(g.gain);
    s.connect(bp); bp.connect(g); g.connect(this.master);
    s.start(); lfo.start(); lfo2.start();
  }

  // ------------------------------------------------------------ music
  startMusic() { this.playing = true; this.songT = 0; this.nextStep = 0; this.finaleStep = -1; this.mode = 'play'; this.level = 0; }
  stopMusic() { this.playing = false; }
  pause() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  setLevel(n) {
    this.level = n;
    if (this.ok) this.tone.frequency.setTargetAtTime(2600 + n * 1500, this.now(), 0.6);
  }
  get beat() { return this.songT / BEAT; }
  /** Next whole beat at least `min` beats ahead. */
  nextBeat(min = 1) { return Math.ceil(this.beat + min); }
  /** Next whole-bar beat index at least `minBeats` ahead. */
  nextBar(minBeats = 1) { return Math.ceil((this.beat + minBeats) / 4) * 4; }
  /** Finale: hush, then burst into the full arrangement from beat `b`. */
  hush() { this.mode = 'hush'; }
  finaleAt(beatIndex) { this.finaleStep = beatIndex * 2; }

  /** Advance song time (game time) and schedule whatever falls inside the lookahead. */
  tick(dt) {
    if (!this.playing) return;
    this.songT += dt;
    const ahead = this.songT + 0.13;
    while (this.nextStep * STEP < ahead) {
      if (this.ok) {
        const at = this.now() + Math.max(0, this.nextStep * STEP - this.songT) + 0.03;
        try { this._step(this.nextStep, at); } catch { /* never let audio break the game */ }
      }
      this.nextStep++;
    }
  }

  _step(step, t) {
    let lv = this.level, s = step;
    if (this.finaleStep >= 0 && step >= this.finaleStep) { this.mode = 'finale'; s = step - this.finaleStep; lv = 5; }
    else if (this.mode === 'hush') {
      // held breath before the tree: a quiet pad and a swelling shimmer of bells
      const i8 = s % 8;
      if (i8 === 0) this.pad(CH.G[1].map(hz), t, BAR, 0.05, false);
      const until = this.finaleStep >= 0 ? (this.finaleStep - step) / 16 : 1;
      this.sleigh(t, 0.03 + 0.07 * Math.max(0, 1 - until));
      return;
    }
    const bar = Math.floor(s / 8), i8 = s % 8;
    const sec = FORM[Math.floor(bar / 8) % FORM.length], b8 = bar % 8;
    const chord = CH[PROG[b8][i8 < 4 ? 0 : 1]];
    const finale = lv >= 5;
    // pad: one swell per chord
    if (i8 === 0 || (i8 === 4 && PROG[b8][0] !== PROG[b8][1])) {
      const dur = PROG[b8][0] !== PROG[b8][1] ? BAR / 2 : BAR;
      this.pad(chord[1].map(hz), t, dur, finale ? 0.075 : 0.05 + lv * 0.004, finale);
      if (finale) this.pad([hz(chord[1][0]) * 2], t, dur, 0.03, true);
    }
    // lead
    const n = sec[b8][i8];
    if (n) {
      this.box(hz(n), t, finale ? 0.3 : 0.2 + lv * 0.012);
      if (lv >= 4) this.box(hz(n) * 2, t + 0.012, finale ? 0.1 : 0.06, this.musicIn, 0.8);
    }
    if (lv >= 1 && (i8 === 0 || i8 === 4)) this.bass(hz(chord[0]), t, BEAT * 1.7, 0.2);
    if (lv >= 1 && i8 === 3) this.bass(hz(chord[0]) * 1.5, t, BEAT * 0.5, 0.1);
    if (lv >= 2) this.pluck(hz(chord[2][ARP[i8 % 4]]) * 2, t, i8 % 2 ? 0.055 : 0.08);
    if (lv >= 3) this.sleigh(t, i8 === 2 || i8 === 6 ? 0.11 : i8 % 2 ? 0.035 : 0.06);
    if (finale) {
      if (i8 === 0) this.bell(hz(chord[1][2]) * 2, t, 0.11, this.musicIn, 2.4);
      if (i8 === 4) this.bell(hz(chord[1][1]) * 2, t, 0.06, this.musicIn, 1.8);
      if (i8 % 2 === 1) this.pluck(hz(chord[2][3 - ARP[i8 % 4]]) * 4, t, 0.04);
    }
  }

  // ------------------------------------------------------------ one-shots
  _go(fn) { if (!this.ok) return; try { fn(this.now() + 0.005); } catch { /* ignore */ } }
  /** "Not here": two soft notes stepping down. */
  nope() {
    this._go((t) => {
      this.box(hz('E4'), t, 0.14, this.sfx, 0.22);
      this.box(hz('C4'), t + 0.1, 0.12, this.sfx, 0.3);
    });
  }
  jump() {
    this._go((t) => {
      const g = this.ctx.createGain(); g.connect(this.sfx);
      this._env(g, t, 0.006, 0.13, 0.15);
      const o = this._osc('triangle', 310, t, 0.16, g);
      o.frequency.exponentialRampToValueAtTime(650, t + 0.12);
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
      const g2 = this.ctx.createGain(); hp.connect(g2); g2.connect(this.sfx);
      this._env(g2, t, 0.004, 0.035, 0.08); this._noise(t, 0.09, hp);
    });
  }
  land(power = 1) {
    this._go((t) => {
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      const g = this.ctx.createGain(); lp.connect(g); g.connect(this.sfx);
      this._env(g, t, 0.003, 0.2 * power, 0.11); this._noise(t, 0.12, lp);
      const g2 = this.ctx.createGain(); g2.connect(this.sfx);
      this._env(g2, t, 0.003, 0.13 * power, 0.1);
      this._osc('sine', 150, t, 0.11, g2).frequency.exponentialRampToValueAtTime(80, t + 0.09);
    });
  }
  step(alt) {
    this._go((t) => {
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = (alt ? 1500 : 1900) * (0.9 + Math.random() * 0.2); bp.Q.value = 0.9;
      const g = this.ctx.createGain(); bp.connect(g); g.connect(this.sfx);
      this._env(g, t, 0.004, 0.05, 0.05); this._noise(t, 0.06, bp, 0.7);
    });
  }
  skid() {
    this._go((t) => {
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.7;
      const g = this.ctx.createGain(); bp.connect(g); g.connect(this.sfx);
      this._env(g, t, 0.01, 0.06, 0.12); this._noise(t, 0.13, bp);
    });
  }
  pickup() {
    this._go((t) => {
      ['B5', 'E6', 'G6'].forEach((n, i) => this.box(hz(n), t + i * 0.06, 0.2, this.sfx, 0.6));
      this.sleigh(t + 0.02, 0.08, this.sfx);
    });
  }
  toss() {
    this._go((t) => {
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 0.2);
      const g = this.ctx.createGain(); bp.connect(g); g.connect(this.sfx);
      this._env(g, t, 0.05, 0.09, 0.18); this._noise(t, 0.24, bp);
    });
  }
  door() {
    this._go((t) => {
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 5;
      const g = this.ctx.createGain(); bp.connect(g); g.connect(this.sfx);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.06); g.gain.linearRampToValueAtTime(0.0001, t + 0.34);
      const o = this._osc('sawtooth', 170, t, 0.36, bp);
      o.frequency.linearRampToValueAtTime(240, t + 0.2); o.frequency.linearRampToValueAtTime(205, t + 0.34);
      const l = this.ctx.createOscillator(); l.frequency.value = 23; const lg = this.ctx.createGain(); lg.gain.value = 16;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.4);
    });
  }
  /** Each house answers with a brighter chime than the last. */
  chime(i) {
    const sets = [['G4', 'B4', 'D5', 'G5'], ['B4', 'D5', 'G5', 'B5'], ['D5', 'G5', 'B5', 'D6'], ['G5', 'B5', 'D6', 'G6'], ['G4', 'D5', 'G5', 'B5', 'D6', 'G6']];
    this._go((t) => {
      sets[i % sets.length].forEach((n, k) => this.bell(hz(n), t + k * 0.085, 0.17, this.sfx, 1.9));
      this.sleigh(t, 0.07, this.sfx);
    });
  }
  tier(k) {
    const scale = ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'];
    this._go((t) => {
      this.bell(hz(scale[k]), t, 0.24, this.sfx, 1.6);
      this.box(hz(scale[k]) * 2, t, 0.12, this.sfx, 0.8);
      const g = this.ctx.createGain(); g.connect(this.sfx);
      this._env(g, t, 0.01, 0.12, 0.25);
      this._osc('sine', 110, t, 0.3, g).frequency.exponentialRampToValueAtTime(62, t + 0.24);
      this.sleigh(t, 0.09, this.sfx);
    });
  }
  star() {
    this._go((t) => {
      ['G4', 'D5', 'G5', 'B5', 'D6', 'G6'].forEach((n, k) => this.bell(hz(n), t + k * 0.03, 0.2, this.sfx, 3));
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
      const g = this.ctx.createGain(); hp.connect(g); g.connect(this.sfx);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      this._noise(t, 2.3, hp);
      const g2 = this.ctx.createGain(); g2.connect(this.sfx);
      this._env(g2, t, 0.01, 0.3, 0.9);
      this._osc('sine', 98, t, 1, g2).frequency.exponentialRampToValueAtTime(49, t + 0.8);
    });
  }
  firework(pan = 0) {
    this._go((t) => {
      const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain();
      if (p.pan) p.pan.value = pan;
      p.connect(this.sfx);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
      const g = this.ctx.createGain(); lp.connect(g); g.connect(p);
      this._env(g, t, 0.004, 0.12, 0.22); this._noise(t, 0.24, lp);
      for (let i = 0; i < 7; i++) {
        const tt = t + 0.08 + Math.random() * 0.6;
        const g2 = this.ctx.createGain(); g2.connect(p);
        this._env(g2, tt, 0.002, 0.03, 0.05);
        this._osc('sine', 3200 + Math.random() * 3800, tt, 0.06, g2);
      }
    });
  }
  chirp() {
    this._go((t) => {
      for (const d of [0, 0.11]) {
        const g = this.ctx.createGain(); g.connect(this.sfx);
        this._env(g, t + d, 0.004, 0.05, 0.07);
        const o = this._osc('sine', 3100, t + d, 0.08, g);
        o.frequency.exponentialRampToValueAtTime(4300, t + d + 0.03); o.frequency.exponentialRampToValueAtTime(3300, t + d + 0.07);
      }
    });
  }
  /** A bell on the string of lights. Each one in a run rings a step higher. */
  ring(n) {
    const s = ['G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6'];
    this._go((t) => {
      this.bell(hz(s[Math.min(n, s.length - 1)]), t, 0.15, this.sfx, 1.3);
      this.sleigh(t + 0.01, 0.05, this.sfx);
    });
  }
  boop() {
    this._go((t) => {
      const g = this.ctx.createGain(); g.connect(this.sfx);
      this._env(g, t, 0.005, 0.13, 0.13);
      this._osc('sine', 430, t, 0.14, g).frequency.exponentialRampToValueAtTime(280, t + 0.11);
    });
  }
  jingle() { this._go((t) => { for (let i = 0; i < 3; i++) this.sleigh(t + i * 0.055, 0.12 - i * 0.025, this.sfx); }); }
  ui() { this._go((t) => { ['G5', 'B5', 'D6', 'G6'].forEach((n, k) => this.bell(hz(n), t + k * 0.055, 0.14, this.sfx, 1.4)); }); }
  tick8(i) {
    const s = ['G5', 'A5', 'B5', 'D6', 'E6', 'G6'];
    this._go((t) => this.box(hz(s[i % s.length]), t, 0.12, this.sfx, 0.5));
  }
  meow() {
    this._go((t) => {
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 3;
      const g = this.ctx.createGain(); bp.connect(g); g.connect(this.sfx);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + 0.32);
      const o = this._osc('sawtooth', 620, t, 0.34, bp);
      o.frequency.linearRampToValueAtTime(880, t + 0.1); o.frequency.linearRampToValueAtTime(560, t + 0.32);
    });
  }
}
