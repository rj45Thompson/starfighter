// Two headless Chrome pages share an arena served by `wrangler dev`.  node server/test.mjs [shots-dir]
// Needs wrangler and playwright-core: set WRANGLER_DIR / PLAYWRIGHT_DIR, or they are taken from the npx cache.
import {spawn, execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync, readdirSync, mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert';

const here = path.dirname(fileURLToPath(import.meta.url)), remix = path.resolve(here, '..');
const find = (name, env) => {
  if (process.env[env]) return process.env[env];
  const cache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  for (const d of readdirSync(cache)) { const p = path.join(cache, d, 'node_modules', name); if (existsSync(p)) return p; }
  throw new Error(name + ' not found: set ' + env);
};
const {chromium} = createRequire(import.meta.url)(find('playwright-core', 'PLAYWRIGHT_DIR'));
const PORT = 8788, shots = process.argv[2] || path.join(tmpdir(), 'ember-net');
mkdirSync(shots, {recursive: true});

const types = {'.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp'};
const web = createServer(async (req, res) => {
  const file = path.join(remix, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try { const body = await readFile(file); res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'}); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => web.listen(0, '127.0.0.1', ok));
const dev = spawn(process.execPath, [path.join(find('wrangler', 'WRANGLER_DIR'), 'bin', 'wrangler.js'), 'dev', '--port', String(PORT), '--ip', '127.0.0.1',
  '--persist-to', path.join(shots, 'state')], {cwd: here, stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, WRANGLER_SEND_METRICS: 'false'}});
let devLog = '';
for (const s of [dev.stdout, dev.stderr]) s.on('data', (d) => { devLog += d; });
let browser;
try {
  const until = async (what, fn, ms = 60000) => {
    const end = Date.now() + ms;
    for (;;) { if (await fn().catch(() => false)) return; if (Date.now() > end) throw new Error('timed out: ' + what); await new Promise((r) => setTimeout(r, 250)); }
  };
  await until('wrangler dev', async () => (await fetch(`http://127.0.0.1:${PORT}/health`)).ok);
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/play`, {headers: {Origin: 'https://evil.example'}})).status, 403);

  browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding']});
  const url = `http://127.0.0.1:${web.address().port}/index.html?online=1&room=TEST1&server=ws://127.0.0.1:${PORT}`, errors = [];
  const open = async () => {
    const page = await (await browser.newContext({viewport: {width: 900, height: 600}})).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => window.game?.me?.id?.startsWith('p'), null, {timeout: 20000});
    return page;
  };
  const a = await open(), b = await open();
  const view = (p) => p.evaluate(() => ({id: game.me.id, seed: game.w.seed, t: game.w.t, ships: game.w.ships.map((s) => s.id), a: Object.fromEntries(game.w.ships.map((s) => [s.id, [s.x, s.y]]))}));
  const [va, vb] = [await view(a), await view(b)];
  assert.notEqual(va.id, vb.id);
  assert.equal(va.seed, vb.seed);
  assert(vb.ships.includes(va.id) && vb.ships.includes(vb.id), 'both ships are in the same world');
  // A thrusts; B sees A's ship move
  await a.evaluate(() => { game.inputs = {thrust: 1, turn: 0}; });
  await new Promise((r) => setTimeout(r, 1500));
  const later = await view(b), [x0, y0] = vb.a[va.id], [x1, y1] = later.a[va.id];
  assert(Math.hypot(x1 - x0, y1 - y0) > 30, 'B sees A move');
  assert(later.t > vb.t + 1, 'the world runs at about real time');
  await a.screenshot({path: path.join(shots, 'a.png')});
  await b.screenshot({path: path.join(shots, 'b.png')});
  await a.close();
  await until('A leaves the world', async () => !(await view(b)).ships.includes(va.id), 10000);
  assert.deepEqual(errors, []);
  console.log('PASS: world time', (later.t - vb.t).toFixed(2), 's in 1.5 s; screenshots in', shots);
} catch (e) {
  console.error(devLog.slice(-3000));
  throw e;
} finally {
  await browser?.close();
  web.close();
  // only the process tree started above
  if (process.platform === 'win32') try { execFileSync('taskkill', ['/PID', String(dev.pid), '/T', '/F'], {stdio: 'ignore'}); } catch {}
  else dev.kill();
}
