// Dev-only contact sheets (?sheet=fox|art|type). Lets the art be checked enlarged while it
// is being drawn. Never part of the production bundle.
import { P } from './pal.js';
import { FoxSprite, FW, FH } from './fox.js';
import { mk } from './pix.js';
import { displayText, drawText, keycap } from './font.js';

export async function run(kind) {
  const cv = document.getElementById('game');
  const S = 5;
  cv.width = 1280; cv.height = 720;
  cv.style.width = '1280px'; cv.style.height = '720px';
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = P.sky2; g.fillRect(0, 0, 1280, 720);

  if (kind === 'fox') {
    const bgs = [P.snow1, P.sky3, P.wood2, P.sky7];
    const frames = [];
    const add = (label, s) => frames.push({ label, s });
    add('idle0', { anim: 'idle', frame: 0, head: 'normal' });
    add('idle1', { anim: 'idle', frame: 1, head: 'normal' });
    add('blink', { anim: 'idle', frame: 0, head: 'blink' });
    for (let i = 0; i < 6; i++) add('run' + i, { anim: 'run', frame: i, head: 'normal', earsBack: i === 0 || i === 5 });
    add('jump', { anim: 'jump', head: 'normal', earsBack: true });
    add('apex', { anim: 'apex', head: 'normal' });
    add('fall', { anim: 'fall', head: 'normal' });
    add('land', { anim: 'land', head: 'blink' });
    add('carry', { anim: 'idle', frame: 0, head: 'normal', carry: 0 });
    add('carryrun', { anim: 'run', frame: 1, head: 'normal', carry: 1 });
    add('sit', { anim: 'sit', head: 'normal' });
    add('sithappy', { anim: 'sit', head: 'happy' });
    add('squash', { anim: 'land', head: 'normal', sx: 1.3, sy: 0.7 });
    add('stretch', { anim: 'jump', head: 'normal', sx: 0.78, sy: 1.26 });
    const kinds = { idle: 'idle', run: 'run', jump: 'jump', apex: 'jump', fall: 'fall', land: 'idle', sit: 'sit', crouch: 'idle', hop: 'jump' };
    let col = 0, row = 0;
    for (const f of frames) {
      const spr = new FoxSprite();
      // settle the springs into this pose's rest shape
      for (let i = 0; i < 240; i++) spr.sim(1 / 120, kinds[f.s.anim], f.s.anim === 'run' ? 96 : 0, f.s.anim === 'jump' ? -200 : f.s.anim === 'fall' ? 220 : 0, i / 120, f.label === 'sithappy');
      const c = spr.compose({ carry: -1, ...f.s });
      const Z = 4;
      const x = 6 + col * (FW * Z + 4), y = 4 + row * (FH * Z + 4);
      g.fillStyle = bgs[row % bgs.length]; g.fillRect(x, y, FW * Z, FH * Z);
      g.drawImage(c, x, y, FW * Z, FH * Z);
      g.fillStyle = P.ink; g.font = '11px monospace'; g.fillText(f.label, x + 3, y + 12);
      col++;
      if (col >= 6) { col = 0; row++; }
    }
    // real-size row on a mixed strip, to judge readability at 1x and 3x
    const [strip, sg] = mk(320, 40);
    const grd = [P.sky3, P.snow1, P.wood2, P.cream2, P.pine1];
    grd.forEach((c, i) => { sg.fillStyle = c; sg.fillRect(i * 64, 0, 64, 40); });
    for (let i = 0; i < 5; i++) {
      const spr = new FoxSprite();
      for (let k = 0; k < 200; k++) spr.sim(1 / 120, 'idle', 0, 0, k / 120, false);
      sg.drawImage(spr.compose({ anim: 'idle', frame: 0, head: 'normal', carry: i === 2 ? 2 : -1 }), i * 64 + 6, -2);
    }
    g.drawImage(strip, 1280 - 320 * 3 - 10, 720 - 40 * 3 - 6, 960, 120);
  }

  if (kind === 'type') {
    g.fillStyle = P.sky3; g.fillRect(0, 0, 1280, 720);
    const [c2, g2] = mk(320, 180);
    g2.fillStyle = P.sky3; g2.fillRect(0, 0, 320, 180);
    const drawLine = (str, y, opts) => {
      const t = displayText(str, opts);
      const x0 = Math.round((320 - t.width) / 2);
      for (const l of t.letters) g2.drawImage(l.canvas, x0 + l.x, y + l.y);
    };
    drawLine('CHRISTMAS EVE', 14, { scale: 2 });
    drawLine('DELIVERY', 44, { scale: 2, seed: 3 });
    drawLine('MERRY CHRISTMAS', 78, { scale: 1 });
    drawLine('SNOWY LANE', 98, { scale: 1, style: 'frost', snow: false });
    drawText(g2, 'PRESS SPACE TO START', 160, 118, P.ui, 0.5);
    drawText(g2, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 160, 130, P.ui, 0.5);
    drawText(g2, '0123456789 .,!?-:\'/+ * < > ^ _', 160, 142, P.gold1, 0.5);
    g2.drawImage(keycap('A'), 20, 158); g2.drawImage(keycap('D'), 34, 158); g2.drawImage(keycap('SPACE'), 52, 158); g2.drawImage(keycap('E'), 92, 158);
    g.drawImage(c2, 0, 0, 1280, 720);
  }

  if (kind === 'art') {
    const mod = await import('./art.js');
    mod.sheet(g);
  }
  window.__sheetReady = true;
}
