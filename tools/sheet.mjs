// Screenshot a dev contact sheet:  node tools/sheet.mjs fox out.png
import { harness } from './lib.mjs';

const [kind = 'fox', out = 'sheet.png'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const h = await harness({ width: 1280, height: 720 });
await h.page.goto(`${h.url}?sheet=${kind}`);
await h.page.waitForFunction(() => window.__sheetReady === true, null, { timeout: 15000 });
await h.page.locator('#game').screenshot({ path: out });
if (h.errors.length) console.error('[console errors]', h.errors);
console.log('[sheet]', kind, '->', out);
await h.bye(h.errors.length ? 1 : 0);
