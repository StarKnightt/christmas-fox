// Reference-still fetcher. Pulls public store screenshots for a list of cozy pixel-art
// games so the critic can compare our frames against the best of the genre.
// The stills land in refs/ (gitignored) and are NEVER used by the game itself.
//
//   node tools/fetch-refs.mjs stage <dir>      -> thumbnails of every screenshot, for picking
//   node tools/fetch-refs.mjs pick  <dir>      -> full-size downloads of PICKS into <dir>
import fs from 'node:fs';
import path from 'node:path';

const APPS = [
  504230, 413150, 115800, 977880, 701160, 1244090, 813230, 330020, 914800, 2142790,
  1594940, 1062140, 312520, 1663850, 938560, 603400, 1325260, 1056180, 1574820, 1201270,
  865610, 1139980, 599140, 1568400, 1846700, 758870, 1337760, 1658150, 250760, 496300,
];

// app id -> screenshot indexes (0-based, store order) chosen after looking at the staged sheets
const PICKS = JSON.parse(process.env.REF_PICKS || '{}');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function details(id) {
  const url = `https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic,developers,publishers,screenshots&l=english`;
  const res = await fetch(url, { headers: { 'User-Agent': 'ref-fetch/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${id}`);
  const json = await res.json();
  const d = json?.[id]?.data;
  if (!d) throw new Error(`no data for ${id}`);
  return d;
}

async function download(url, file) {
  const res = await fetch(url, { headers: { 'User-Agent': 'ref-fetch/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  const [mode, outDir] = process.argv.slice(2);
  if (!mode || !outDir) throw new Error('usage: fetch-refs.mjs stage|pick <dir>');
  fs.mkdirSync(outDir, { recursive: true });
  const meta = [];
  const ids = mode === 'pick' ? Object.keys(PICKS).map(Number) : APPS;
  for (const id of ids) {
    try {
      const d = await details(id);
      const shots = d.screenshots || [];
      const entry = { id, name: d.name, developers: d.developers || [], publishers: d.publishers || [], files: [] };
      const want = mode === 'pick' ? PICKS[id] : shots.map((_, i) => i).slice(0, 14);
      for (const i of want) {
        const s = shots[i];
        if (!s) continue;
        const url = mode === 'pick' ? s.path_full : s.path_thumbnail;
        const name = `${slug(d.name)}-${String(i).padStart(2, '0')}.jpg`;
        await download(url.split('?')[0], path.join(outDir, name));
        entry.files.push({ file: name, index: i, source: `https://store.steampowered.com/app/${id}/` });
      }
      meta.push(entry);
      console.log(`[refs] ${d.name}: ${entry.files.length} file(s)`);
    } catch (e) {
      console.warn(`[refs] skip ${id}: ${e.message}`);
    }
    await sleep(350);
  }
  fs.writeFileSync(path.join(outDir, '_meta.json'), JSON.stringify(meta, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
