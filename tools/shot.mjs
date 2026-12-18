// Drive the game deterministically and screenshot it.
//   node tools/shot.mjs out.png "none:30;start:2;none:120;right:90;right+jump:20" [--clean] [--scale=4]
// Each step is "<keys>:<frames>" (keys joined with +; "none" holds nothing). A step of
// "shot:<file.png>" saves an extra frame along the way. Frames are 1/60 s.
import path from 'node:path';
import { harness, runScript } from './lib.mjs';

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const [out = 'shot.png', script = 'none:20'] = args.filter((a) => !a.startsWith('--'));
const scale = Number((flags.find((f) => f.startsWith('--scale=')) || '--scale=4').split('=')[1]);
const clean = flags.includes('--clean');

const h = await harness({ width: 320 * scale, height: 180 * scale });
await h.page.goto(h.url + (clean ? '?clean=1' : ''));
await h.page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
await h.page.evaluate(() => window.__game.setManual(true));
const info = await runScript(h.page, script, (name) => h.page.locator('#game').screenshot({ path: path.resolve(path.dirname(out), name) }));
// --clip=x,y,w,h (game pixels) saves just that part of the frame, for close inspection
const clipArg = flags.find((f) => f.startsWith('--clip='));
if (clipArg) {
  const [cx, cy, cw, ch] = clipArg.split('=')[1].split(',').map(Number);
  await h.page.screenshot({ path: out, clip: { x: cx * scale, y: cy * scale, width: cw * scale, height: ch * scale } });
} else {
  await h.page.locator('#game').screenshot({ path: out });
}
console.log('[info]', JSON.stringify(info));
if (h.errors.length) console.error('[console errors]', h.errors);
await h.bye(h.errors.length ? 1 : 0);
