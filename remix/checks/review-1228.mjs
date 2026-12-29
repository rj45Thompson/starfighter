// NOT RUN YET (written 12-28 while no browser was allowed on the PC): the first run may show faults of this check itself.
// node checks/review-1228.mjs <repo root> [844x390 390x780] : four faults of the 12-28 review in a real browser: 3D stays after buying a ship, PLAY with storage blocked,
// no laser hum in the pause menu or the shop, no broken gunner's seat after buying a ship
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('file:///D:/code/Tami/.opus-tools/agi_proto/starfighter/node_modules/playwright-core/index.mjs');
const [,, ROOT, ...given] = process.argv, sizes = given.length ? given : ['844x390', '390x780'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webmanifest': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const until = (p, f, ms = 30000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
// the short loops that are sounding (the laser hum; the music bed is a loop of 16 s)
const SPY = () => { const P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop; window.hums = new Set(); P.start = function (...a) { if (this.loop && this.buffer && this.buffer.duration < 12) hums.add(this); return start.apply(this, a); }; P.stop = function (...a) { hums.delete(this); return stop.apply(this, a); }; };
const BLOCK = () => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); };
// home with everything a Skimmer needs, nobody about
const RICH = () => { const { w, me, S } = game, h = S.homeOf(w, me); Object.assign(h.levels, { bay: 1, yard: 1, stage: 2 }); me.bank = 999; me.delivered = 1; me.scrapDone = 1; me.safe = 1e9; me.x = h.x; me.y = h.y; me.vx = me.vy = 0; };
const BUY = () => { const { w, me, S } = game, h = S.homeOf(w, me); me.x = h.x; me.y = h.y; me.vx = me.vy = 0; game.hq.show(); return game.hq.open && __astro.tap('tile:ship:kite') && game.me.cls === 'kite'; };
for (const sz of sizes) {
  const [w, h] = sz.split('x').map(Number);
  const open = async (query, ...init) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); for (const f of init) await p.addInitScript(f);
    await p.goto(`http://127.0.0.1:${srv.address().port}/remix/?${query}`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3000); return p; };
  const run = 'test=1&seed=4&bots=0&raids=0&tut=0&intro=0', close = async (p, m) => { ok(!p.errs.length, `${sz} ${m}: no page errors ${p.errs.slice(0, 2).join(' | ')}`); await p.context().close(); };
  try {
    // 1: a new hull in the 3D view
    let p = await open(run + '&cam=b'); await p.click('#play', { timeout: 8000 });
    ok(await until(p, () => game.cams.on() && window.__astro), `${sz} new ship: the run starts in 3D`);
    await p.evaluate(RICH); ok(await p.evaluate(BUY), `${sz} new ship: a Skimmer is bought by touch`);
    ok(await until(p, () => game.cams.on() && game.cams.pose?.name === 'shipPose', 3000), `${sz} new ship: the camera comes round to the new hull`);
    ok(await until(p, () => !game.cams.pose), `${sz} new ship: the look ends`); await p.waitForTimeout(1000);
    ok(await p.evaluate(() => game.cams.on() && game.v3.loaded('kite') && game.v3.canvas.style.display === 'block'), `${sz} new ship: the picture is still 3D`);
    await close(p, 'new ship');

    // 8: the same from the gunner's seat, in both views
    for (const cam of ['b', 'a']) {
      p = await open(run + '&cam=' + cam); await p.click('#play', { timeout: 8000 }); await until(p, () => window.__astro);
      await p.evaluate(RICH); await p.evaluate(() => game.gun.enter()); ok(await until(p, () => game.gun.on), `${sz} gunner, view ${cam}: in the seat`);
      ok(await p.evaluate(BUY), `${sz} gunner, view ${cam}: a Skimmer is bought`);
      ok(await p.evaluate(() => !game.gun.on && !game.cams.extra && !document.body.classList.contains('gunning') && document.querySelector('#gun').textContent === 'GUNNER'), `${sz} gunner, view ${cam}: you are the pilot again`);
      await p.waitForTimeout(500); await until(p, () => !game.cams.pose); await p.waitForTimeout(500);
      ok(await p.evaluate((c) => !game.gun.on && game.cams.on() === (c === 'b'), cam), `${sz} gunner, view ${cam}: and the view you chose is back`);
      await close(p, 'gunner ' + cam);
    }

    // 7: the hum ends when the match stands still, though the finger stays on MINE
    p = await open(run + '&cam=a', SPY); await p.click('#play', { timeout: 8000 }); await until(p, () => window.__astro); await p.waitForTimeout(3000); await p.evaluate(RICH);
    ok(await p.evaluate(() => __astro.hold('mine')) && await until(p, () => hums.size === 1, 8000), `${sz} hum: it sounds while MINE is held`);
    ok(await p.evaluate(() => __astro.tap('pause')) && await until(p, () => !hums.size, 1500), `${sz} hum: silent in the pause menu`);
    await p.waitForTimeout(1000); ok(await p.evaluate(() => !hums.size), `${sz} hum: and it stays silent`);
    await p.evaluate(() => { __astro.hold('mine', false); __astro.tap('resume'); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => __astro.hold('mine')) && await until(p, () => hums.size === 1, 8000), `${sz} hum: it sounds again after RESUME`);
    ok(await p.evaluate(() => { game.hq.show(); return game.hq.open; }) && await until(p, () => !hums.size, 1500), `${sz} hum: silent in the shop`);
    await close(p, 'hum');

    // 2: cookies and site data blocked
    p = await open('seed=4', BLOCK); ok(await p.evaluate(() => { try { return !localStorage; } catch { return true; } }), `${sz} blocked: storage really throws`);
    ok(await p.evaluate(() => !!window.game && document.querySelector('#start').style.display !== 'none'), `${sz} blocked: the title is up`);
    await p.click('#play', { timeout: 8000 }); const t0 = await p.evaluate(() => game.w.t);
    ok(await until(p, `document.querySelector('#start').style.display === 'none' && game.w.t > ${t0} + 2`), `${sz} blocked: PLAY starts the run and time passes`);
    await p.evaluate(() => { game.retreat.press(); game.cams.set('b', true); }); await p.waitForTimeout(3000);   // two things that write to storage
    await close(p, 'blocked');
  } catch (e) { ok(false, `${sz} ${String(e.stack).slice(0, 400)}`); }
}
await b.close(); srv.close(); console.log(bad ? 'REVIEW CHECK FAILED' : 'REVIEW CHECK PASSED'); process.exit(bad ? 1 : 0);
