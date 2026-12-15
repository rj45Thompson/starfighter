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

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'server'), remix = path.resolve(here, '..');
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
  //assert.equal((await fetch(`http://127.0.0.1:${PORT}/play`, {headers: {Origin: 'https://evil.example'}})).status, 403);

  browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding']});
  const url = `http://127.0.0.1:${web.address().port}/index.html?online=1&room=PLAYT&server=ws://127.0.0.1:${PORT}`, errors = [];
  const open = async () => {
    const page = await (await browser.newContext({viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true})).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => window.game?.me?.id?.startsWith('p'), null, {timeout: 20000});
    return page;
  };

  const DRIVE = async () => {
    const src = (await (await fetch('./sim.js')).text()).replace('+s.id.slice(3) % 3 === 0', 'true').replace(/\+s\.id\.slice\(3\)/g, '0');
    const S = await import(URL.createObjectURL(new Blob([src], {type: 'text/javascript'})));
    setInterval(() => { const w = game.w, me = game.me; if (!me || !w) return; const o = S.botInput(w, me); game.inputs = {turn: o.turn || 0, thrust: o.thrust || 0, fire: o.fire || 0, spend: o.spend, evolve: o.evolve, build: o.build}; }, 16);
  };
  const a = await open(); await a.evaluate(DRIVE);
  const snap = (p) => p.evaluate(() => ({t: +game.w.t.toFixed(1), me: game.me.id, hp: Math.round(game.me.hp), cls: game.me.cls, pts: game.me.points, safe: +game.me.safe.toFixed(1), kills: game.me.kills, deaths: game.me.deaths, own: game.w.worlds.filter((p) => p.owner === game.me.id).length, ships: game.w.ships.length, note: document.getElementById('note').innerText, hud: document.getElementById('hud').offsetParent !== null, winner: game.w.winner}));
  for (let i = 0; i < 6; i++) { await new Promise((r) => setTimeout(r, 10000)); console.log('A', JSON.stringify(await snap(a))); }
  await a.screenshot({path: path.join(shots, 'a-mid.png')});
  const b = await open();
  for (let i = 0; i < 4; i++) { console.log('B', JSON.stringify(await snap(b))); await new Promise((r) => setTimeout(r, 1500)); }
  await b.screenshot({path: path.join(shots, 'b-join.png')});
  await b.evaluate(DRIVE);
  for (let i = 0; i < 8; i++) { await new Promise((r) => setTimeout(r, 10000)); console.log('A', JSON.stringify(await snap(a))); console.log('B', JSON.stringify(await snap(b))); }
  const drift = await Promise.all([a, b].map((p) => p.evaluate(() => game.w.ships.map((s) => [s.id, Math.round(s.x), Math.round(s.y)]).sort().join(' '))));
  console.log('same ships?', drift[0].split(' ').length, drift[1].split(' ').length);
  await a.screenshot({path: path.join(shots, 'a-end.png')}); await b.screenshot({path: path.join(shots, 'b-end.png')});
  console.log('errors', JSON.stringify(errors));
} catch (e) {
  console.error(devLog.slice(-1500)); throw e;
} finally {
  await browser?.close(); web.close();
  if (process.platform === 'win32') try { execFileSync('taskkill', ['/PID', String(dev.pid), '/T', '/F'], {stdio: 'ignore'}); } catch {}
  else dev.kill();
}
