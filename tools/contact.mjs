// Contact sheets of a folder of images, for choosing and reviewing reference stills.
//   node tools/contact.mjs <image dir> <out dir> [--per=30] [--cols=6] [--tile=320]
// The page that lays the images out is written next to the sheets, never into the image folder.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { harness } from './lib.mjs';

const args = process.argv.slice(2);
const [dir, outDir] = args.filter((a) => !a.startsWith('--'));
const opt = (n, d) => { const f = args.find((a) => a.startsWith(`--${n}=`)); return f ? Number(f.split('=')[1]) : d; };
const per = opt('per', 30), cols = opt('cols', 6), tile = opt('tile', 320);
if (!dir || !outDir) { console.error('usage: node tools/contact.mjs <image dir> <out dir>'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();

const h = await harness({ width: cols * (tile + 8) + 8, height: 900, noServer: true });
let n = 0;
for (let i = 0; i < files.length; i += per) {
  const chunk = files.slice(i, i + per);
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#15131f;font:12px/1.2 monospace;color:#e8e4f4">
<div style="display:grid;grid-template-columns:repeat(${cols},${tile}px);gap:8px;padding:8px">
${chunk.map((f) => `<figure style="margin:0"><img src="${pathToFileURL(path.join(dir, f)).href}" style="width:${tile}px;display:block"><figcaption>${f.replace(/[<>&]/g, '')}</figcaption></figure>`).join('\n')}
</div></body>`;
  const page = path.join(outDir, `_sheet-${n}.html`);
  fs.writeFileSync(page, html);
  await h.page.goto(pathToFileURL(page).href);
  await h.page.waitForLoadState('networkidle');
  await h.page.screenshot({ path: path.join(outDir, `sheet-${String(n).padStart(2, '0')}.png`), fullPage: true });
  fs.unlinkSync(page);
  n++;
}
console.log(`[contact] ${files.length} images on ${n} sheets in ${outDir}`);
await h.bye(0);
