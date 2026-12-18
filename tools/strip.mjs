// Film strip of consecutive frames, cropped around the fox: for judging animation.
//   node tools/strip.mjs out.png "<lead-in script>" "<keys while filming>" [--count=12] [--every=2]
//        [--w=72] [--h=56] [--zoom=4] [--cols=6] [--at=x,y]  (--at films a fixed world point instead of the fox)
// Scripts use the same "keys:frames;keys:frames" form as tools/shot.mjs. The filming keys
// may also be a script; it is replayed in a loop, one entry per captured frame step.
import fs from 'node:fs';
import { harness, runScript } from './lib.mjs';

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const opt = (n, d) => { const f = args.find((a) => a.startsWith(`--${n}=`)); return f ? f.split('=')[1] : d; };
const [out = 'strip.png', lead = 'none:30;start:1;none:60', film = 'none'] = pos;
const count = +opt('count', 12), every = +opt('every', 2), w = +opt('w', 72), hgt = +opt('h', 56), zoom = +opt('zoom', 4), cols = +opt('cols', 6);
const at = opt('at', '');
const parse = (s) => s.split(';').map((p) => p.trim()).filter(Boolean).map((p) => {
  const [k, v] = p.split(':');
  const keys = {};
  for (const key of k.split('+')) if (key !== 'none') keys[key] = true;
  return [keys, Number(v || 1)];
});

const h = await harness({ width: 640, height: 360 });
await h.page.goto(h.url);
await h.page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
await h.page.evaluate(() => window.__game.setManual(true));
await runScript(h.page, lead); // the lead-in takes every step the shot tool takes: to, wait, finale
const data = await h.page.evaluate(([filmSteps, count, every, w, hgt, zoom, cols, at]) => {
  const G = window.__game;
  const rows = Math.ceil(count / cols);
  const sheet = document.createElement('canvas');
  sheet.width = cols * (w * zoom + 4) + 4; sheet.height = rows * (hgt * zoom + 4) + 4;
  const g = sheet.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1b1836'; g.fillRect(0, 0, sheet.width, sheet.height);
  const src = document.getElementById('game');
  const seq = [];
  for (const [keys, n] of filmSteps) for (let i = 0; i < n; i++) seq.push(keys);
  const trace = [];
  for (let k = 0; k < count; k++) {
    let i;
    for (let e = 0; e < every; e++) i = G.advance(1, seq[(k * every + e) % seq.length]);
    const cx = at ? at[0] - i.rcam : i.x - i.rcam, cy = at ? at[1] : i.y - 14;
    const sx = Math.round(cx - w / 2), sy = Math.round(cy - hgt / 2);
    const dx = 4 + (k % cols) * (w * zoom + 4), dy = 4 + Math.floor(k / cols) * (hgt * zoom + 4);
    g.drawImage(src, sx, sy, w, hgt, dx, dy, w * zoom, hgt * zoom);
    trace.push(`${k}: x=${i.x} y=${i.y} vx=${i.vx} vy=${i.vy} ${i.anim}${i.onGround ? ' ground' : ' air'}`);
  }
  return { png: sheet.toDataURL('image/png'), trace };
}, [parse(film), count, every, w, hgt, zoom, cols, at ? at.split(',').map(Number) : null]);
fs.writeFileSync(out, Buffer.from(data.png.split(',')[1], 'base64'));
console.log(data.trace.join('\n'));
if (h.errors.length) console.error('[console errors]', h.errors);
await h.bye(h.errors.length ? 1 : 0);
