// node checks/review-1228b.mjs <repo root> <folder for stills> [online words double first] : the rest of the 12-28 review in a real browser: a captain leaves the 3D arena and only their planet
// goes, a line that goes dead says so, the top view's words, a double tap buys once, and a first visit on a phone with every file 2.5 s late
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { chromium } = await import('file:///D:/code/Tami/.opus-tools/agi_proto/starfighter/node_modules/playwright-core/index.mjs');
const [,, ROOT, OUT, ...parts] = process.argv, wants = (k) => !parts.length || parts.includes(k); let late = 0;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webmanifest': 'application/json', '.svg': 'image/svg+xml' };
const missing = [], srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); setTimeout(() => fs.readFile(f, (e, d) => { if (e) { missing.push(p); r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } }), p.endsWith('.html') ? 0 : late); }).listen(0);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-blink-features=AutomationControlled'] });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; }, errs = [];
const until = (p, f, ms = 20000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
const PHONE = (w, h) => ({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), DESK = { viewport: { width: 1280, height: 720 } };
const open = async (query, view, ...init) => { const p = await (await b.newContext(view)).newPage(); p.on('pageerror', (e) => errs.push(e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' '))); for (const f of init) await p.addInitScript(f); await p.goto(`http://127.0.0.1:${srv.address().port}/remix/${query}`, { waitUntil: 'domcontentloaded' }); return p; };
const guard = async (name, f) => { if (!wants(name)) return; try { await f(); } catch (e) { ok(false, `${name} ${String(e.stack).slice(0, 400)}`); } };
// a line that can go dead: nothing comes in, nothing goes out, and the browser says nothing about it
const WIRE = () => { const Real = WebSocket; window.WebSocket = class extends Real { set onmessage(f) { super.onmessage = (e) => { if (!window.__cut) f(e); }; } set onclose(f) { super.onclose = (e) => { if (!window.__cut) f(e); }; } send(d) { if (!window.__cut) super.send(d); } }; };

await guard('online', async () => {
  const { serve } = await import(pathToFileURL(path.join(ROOT, 'remix/server.mjs')).href), arena = await serve({ port: 0, bots: 1, seed: 11 }), url = `?online=1&cam=b&intro=0&server=ws://127.0.0.1:${arena.port}`, joined = () => until(p2, () => window.game?.me?.id?.startsWith('p') && game.cams.on(), 40000);
  const p1 = await open(url, DESK); await until(p1, () => window.game?.me?.id?.startsWith('p')); const p2 = await open(url, PHONE(844, 390), WIRE); ok(await joined(), 'online: two captains are in, the second one in 3D');
  const id1 = await p1.evaluate(() => game.me.id), id2 = await p2.evaluate(() => game.me.id), worlds = arena.world().worlds; for (const q of worlds) if (q.home === id1 || q.home === id2) q.levels = { battery: 1 };
  await p2.evaluate(() => { game.cams.extra = ({ scene }) => { window.__scene = scene; }; }); await p2.waitForTimeout(1500);
  const seen = () => p2.evaluate(() => { const S = game.S, me = game.me, at = (q) => { const [x, y] = S.delta(me.x, me.y, q.x, q.y); return [x, y]; }, near = (o, [x, y]) => Math.hypot(o.position.x - x, o.position.z - y) < 60, on = __scene.children.filter((o) => o.visible && o.isGroup), balls = on.filter((o) => o.userData.look), roots = on.filter((o) => !o.userData.look && o.children.length && o.getObjectByName('lamp') && !o.userData.inner); const mine = game.w.worlds.find((q) => q.home === me.id);
    return { worlds: game.w.worlds.length, balls: balls.length, right: game.w.worlds.filter((q) => balls.some((o) => near(o, at(q)))).length, home: balls.some((o) => near(o, at(mine))), based: game.w.worlds.filter((q) => q.levels.battery).length, roots: roots.length }; });
  const a = await seen(); ok(a.balls === a.worlds && a.right === a.worlds && a.home && a.roots === a.based && a.based >= 2, 'online: every world has its planet, every tower stands: ' + JSON.stringify(a));
  await p1.context().close(); await until(p2, (`!game.w.ships.some((s) => s.id === '${id1}')`)); await p2.waitForTimeout(800);
  const c = await seen(); ok(c.worlds === a.worlds - 1 && c.balls === c.worlds && c.right === c.worlds && c.home && c.roots === c.based, 'online: the first captain left, their planet and tower are gone, all others and your own are there: ' + JSON.stringify(c)); if (OUT) await p2.screenshot({ path: path.join(OUT, 'online-left.png') });
  await p2.evaluate(() => { window.__cut = 1; }); await p2.waitForTimeout(3000); ok(!/Connection lost/.test(await p2.innerText('#note')), 'online: 3 s of silence is not yet a lost line');
  ok(await until(p2, () => /Connection lost/.test(document.querySelector('#note').innerText) && !!document.querySelector('#retry'), 6000), 'online: a dead line says so and offers RETRY'); ok(/RETRY starts you over with a new ship/.test(await p2.innerText('#note')), 'online: and that you start over');
  for (const [w, h] of [[844, 390], [390, 844]]) { await p2.setViewportSize({ width: w, height: h }); await p2.waitForTimeout(500); ok(await p2.evaluate(() => ['#note .pill', '#retry', '#solo'].every((k) => { const r = document.querySelector(k).getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })), `online: the card fits ${w}x${h}`); if (OUT) await p2.screenshot({ path: path.join(OUT, `lost-${w}x${h}.png`) }); }
  await p2.context().close(); await arena.close();
});

for (const [tag, view] of [['desktop', DESK], ['phone', PHONE(390, 844)]]) await guard('words', async () => {
  const p = await open('?test=1&seed=4&bots=0&raids=0&tut=0&intro=0&cam=a', view); await until(p, () => window.__astro && window.game?.me); await p.click('#play'); await p.waitForTimeout(1000); await p.evaluate(() => { game.me.safe = 1e9; }); await until(p, () => game.w.t > 2 && !document.querySelector('#note').textContent.trim());   // (a phone shows one card at a time: the opening tip first)
  await p.evaluate(() => { game.me.founded = true; game.me.scrapAt = game.w.t + 2.2; });
  ok(await until(p, () => !game.cams.on() && /DRONE COMING/.test(document.querySelector('#alert').innerText), 15000), `words ${tag}: the top view says DRONE COMING`);
  await p.evaluate(() => { const { me, w } = game; me.scrapDone = 1; w.scraps = []; w.shots = []; const G = w.giants[0]; window.__hold = setInterval(() => { const o = G.parts.find((q) => q.core), a = G.a + .82; me.x = o.x + Math.cos(a) * 80; me.y = o.y + Math.sin(a) * 80; me.vx = me.vy = 0; me.a = a + Math.PI; me.hp = 60; me.energy = 99; game.inputs = { aim: a + Math.PI, turn: 0, thrust: 0, fire: 0, laser: 1 }; }, 8); });
  ok(await until(p, () => !game.cams.on() && /CORE SEALED|BREAK THE SHELL/.test(document.querySelector('#alert').innerText), 15000), `words ${tag}: and why the core cannot be mined: "${await p.innerText('#alert')}"`); if (OUT) await p.screenshot({ path: path.join(OUT, `words-${tag}.png`) }); await p.context().close();
});

await guard('double', async () => {
  const p = await open('?test=1&seed=4&bots=0&raids=0&tut=0&intro=0&cam=a', PHONE(390, 844)); await until(p, () => window.__astro && window.game?.me); await p.click('#play'); await p.waitForTimeout(1000);
  await p.evaluate(() => { const { w, me, S } = game, h = S.homeOf(w, me); h.levels.bay = 1; me.bank = 999; me.delivered = 1; me.scrapDone = 1; me.safe = 1e9; me.x = h.x; me.y = h.y; me.vx = me.vy = 0; game.hq.show(); document.querySelector('#base .tile[data-id="up:shield"]').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(500);
  const spot = () => p.evaluate(() => { const r = document.querySelector('#base .tile[data-id="up:shield"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), lv = () => p.evaluate(() => game.me.stat.shield), [x, y] = await spot();
  await p.touchscreen.tap(x, y); await p.touchscreen.tap(x, y); await p.waitForTimeout(100); ok(await lv() === 1, `double: two quick taps buy one level (${await lv()})`);
  await p.waitForTimeout(500); await p.touchscreen.tap(...await spot()); await p.waitForTimeout(100); ok(await lv() === 2, `double: a later tap buys the next (${await lv()})`); await p.context().close();
});

for (const [w, h] of [[390, 844], [844, 390]]) await guard('first', async () => {
  late = 2500; const n = errs.length, p = await open('', PHONE(w, h)); ok(await until(p, () => window.game?.me && document.querySelector('#online'), 90000), `first ${w}x${h}: the title comes up`);
  await p.tap('#play'); ok(await until(p, () => document.querySelector('#start').style.display === 'none' && game.w.t > 3, 60000), `first ${w}x${h}: PLAY starts the run`); ok(await until(p, () => game.cams.on(), 60000), `first ${w}x${h}: in 3D`); await p.waitForTimeout(4000);
  if (OUT) await p.screenshot({ path: path.join(OUT, `first-${w}x${h}.png`) }); ok(errs.length === n, `first ${w}x${h}: no page errors`); await p.context().close(); late = 0;
});
ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | ')); if (missing.length) console.log('     not found: ' + [...new Set(missing)].slice(0, 6).join(' '));
await b.close(); srv.close(); console.log(bad ? 'REVIEW CHECK B FAILED' : 'REVIEW CHECK B PASSED'); process.exit(bad ? 1 : 0);
