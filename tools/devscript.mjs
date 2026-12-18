// Does the "dev" script in package.json really start the game?
//   node tools/devscript.mjs
//
// `npm run dev` and `pnpm dev` do the same thing: put node_modules/.bin on the PATH and run
// the script's command line from the project folder. This starts the script both ways:
//   1. through the package runner this project uses (`pnpm run dev`);
//   2. as the bare command with node_modules/.bin first on the PATH, which is what
//      `npm run dev` does. npm itself is not called: this project uses pnpm only.
// Each time it opens the address the server prints, in Chrome on the GPU, and plays the
// first second. The server is a child of this process and is stopped on every way out.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { harness, ROOT } from './lib.mjs';

const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts.dev;
let child = null;
const stopChild = () => {
  if (!child) return;
  const c = child; child = null;
  if (c.exitCode !== null) return;
  // the script runs through a shell, so take the whole tree down, not just the shell
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
  else { try { c.kill('SIGTERM'); } catch { /* already gone */ } }
};
process.on('exit', stopChild); // runs on process.exit too, so the harness teardown covers it

const h = await harness({ width: 1280, height: 720, noServer: true });
const fail = async (why) => { console.error('[FAIL]', why); stopChild(); await h.bye(1, why); };

async function serve(label, command, env) {
  let out = '';
  child = spawn(command, { cwd: ROOT, shell: true, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const c = child;
  const gone = new Promise((res) => c.on('exit', res));
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}: no address after 30 s. Output: ${out.slice(-300)}`)), 30000);
    const on = (d) => {
      out += d.toString();
      const m = out.replace(/\x1b\[[0-9;]*m/g, '').match(/Local:\s+(http:\/\/\S+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    };
    c.stdout.on('data', on); c.stderr.on('data', on);
    c.on('exit', (code) => { clearTimeout(timer); reject(new Error(`${label}: stopped with code ${code} before serving. Output: ${out.slice(-300)}`)); });
  }).catch(async (e) => { await fail(e.message); });

  const before = h.errors.length;
  await h.page.goto(url);
  await h.page.waitForFunction(() => !!window.__game, null, { timeout: 20000 });
  const r = await h.page.evaluate(() => {
    const G = window.__game;
    G.setManual(true);
    const title = G.advance(30, {}).state;
    G.advance(1, { start: 1 });
    const x0 = G.info().x;
    const i = G.advance(60, { right: 1 });
    return { title, state: i.state, x0, x1: i.x };
  });
  if (r.title !== 'title') await fail(`${label}: no title screen (state ${r.title})`);
  if (r.state !== 'play' || !(r.x1 > r.x0 + 40)) await fail(`${label}: the game did not start and move: ${JSON.stringify(r)}`);
  if (h.errors.length > before) await fail(`${label}: console errors: ${h.errors.slice(before, before + 3).join(' | ')}`);
  console.log(`[dev] ${label}: serving ${url}; title screen up, start pressed, fox ran from x=${r.x0} to x=${r.x1}; no console errors`);
  await h.page.goto('about:blank');
  stopChild();
  await gone;
}

await serve('pnpm run dev', 'pnpm run dev', process.env);

// what `npm run dev` does: the script's own command line, with node_modules/.bin first on the PATH
const env = { ...process.env };
const key = Object.keys(env).find((k) => k.toLowerCase() === 'path') || 'PATH';
env[key] = path.join(ROOT, 'node_modules', '.bin') + path.delimiter + (env[key] || '');
await serve(`"${script}" with node_modules/.bin on the PATH (what npm run dev runs)`, script, env);

console.log(`[PASS] the dev script ("${script}") starts the game both ways`);
await h.bye(0);
