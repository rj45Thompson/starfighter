// A newcomer with random thumbs on a phone page (fresh storage, lesson and opening on): when is the first load home, when does rent start, how much lies on the screen, does the open MORE menu cover FIRE.
// usage: node tools/newcomer.mjs <out folder> <space|dunes> [seeds 1,2,3] [land|port] [seconds 75]
import {createServer} from 'node:http'; import {readFileSync, mkdirSync} from 'node:fs'; import {extname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const {chromium} = await import(process.env.PLAYWRIGHT || 'playwright');
const [out, world = 'dunes', seeds = '1,2,3', fmt = 'land', secs = '75'] = process.argv.slice(2), [W, H] = fmt === 'land' ? [844, 390] : [390, 844]; mkdirSync(out, {recursive: true});
const root = fileURLToPath(new URL('..', import.meta.url)), type = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json'};
const srv = createServer((q, r) => { try { const p = decodeURIComponent(q.url.split('?')[0]), b = readFileSync(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, {'content-type': type[extname(p) || '.html'] || 'application/octet-stream'}); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const b = await chromium.launch({channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--mute-audio']}), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const seed of seeds.split(',')) {
  let sd = +seed * 7919 + 1; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const c = await b.newContext({viewport: {width: W, height: H}, hasTouch: true, isMobile: true, deviceScaleFactor: 1}), p = await c.newPage(), cdp = await c.newCDPSession(p), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/?${world === 'dunes' ? 'world=dunes&' : ''}seed=${seed}&cam=b`); await p.waitForFunction(() => window.game?.v3, null, {timeout: 60000}); await sleep(2500);
  await p.evaluate(() => { const L = window.__long = []; let l = performance.now(), t0 = 0; document.getElementById('play').addEventListener('click', () => t0 = performance.now()); const go = (n) => { if (t0 && n - l > 45) L.push([+((n - t0) / 1000).toFixed(1), Math.round(n - l)]); l = n; requestAnimationFrame(go); }; requestAnimationFrame(go);
    window.__see = () => { const {w, me} = window.game, vis = (id) => { const e = document.getElementById(id); if (!e) return null; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .1 && r.width > 4 && r.height > 4 ? r : null; };
      const on = ['stick', 'fire', 'laser', 'tray', 'pauseq', 'bell', 'build', 'retreat', 'place', 'adv', 'alert', 'clock', 'note', 'tut', 'vitals', 'coach'].filter(vis), a = vis('traypanel'), f = vis('fire'), hit = a && f && a.left < f.right && a.right > f.left && a.top < f.bottom && a.bottom > f.top;
      return {t: w.t, bar: me.bar, bank: me.bank || 0, shop: document.body.classList.contains('hq'), bay: !!window.game.S.homeOf(w, me)?.levels.bay, brought: me.brought || 0, up: Object.keys(me.stat || {}).length, live: !!(w.rent?.live || w.rent?.in < 30),  on, menu: !!a, hit: !!hit, hp: me.hp}; }; });
  await p.locator('#play').tap(); await p.waitForFunction('game.w.t > .3', null, {timeout: 60000});
  const at = async (id) => { const q = await p.locator('#' + id).boundingBox({timeout: 300}).catch(() => null); return q && [q.x + q.width / 2, q.y + q.height / 2]; };
  let hold = {}, r = {}, most = 0, mostOn, covers = 0, menus = 0, next = 0, shots = 0, end = Date.now() + secs * 1000 * 1.6; const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});
  const all = () => Object.entries(hold).map(([id, q]) => ({id: +id, x: q[0], y: q[1]}));
  while (Date.now() < end) {
    const s = await p.evaluate('__see()'); if (s.t > +secs) break;
    if (s.bar > 0) r.first ??= +s.t.toFixed(1); if (s.bar + s.bank >= 12) r.twelve ??= +s.t.toFixed(1); if (s.bay) r.bay ??= +s.t.toFixed(1); r.brought = s.brought; if (s.brought >= 12) r.home ??= +s.t.toFixed(1); if (s.live) r.rent ??= +s.t.toFixed(1); if (s.t < 60 && s.on.length > most) { most = s.on.length; mostOn = s.on.join(' '); } if (s.menu) menus++; if (s.hit) covers++;
    if (s.t > shots * 10) await p.screenshot({path: join(out, `new-${world}-${fmt}-${seed}-${String(shots++ * 10).padStart(2, '0')}.png`)});
    if (s.shop) { r.shop = (r.shop || 0) + 1; await sleep(700); const q = await p.evaluate(() => { const l = [...document.querySelectorAll('#base .tile, #base header button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.top >= 0 && r.bottom <= innerHeight), k = l[Math.floor(Math.random() * l.length)]; return k && [k.left + k.width / 2, k.top + k.height / 2]; }); if (q) await p.touchscreen.tap(q[0], q[1]); continue; }   // in the shop it taps any tile or BACK
    if (s.t > next) { next = s.t + .6 + rnd() * 1.4; const h0 = Object.keys(hold).length; if (h0) { hold = {}; await send('touchEnd', []); }
      const k = await at('stick'), a = rnd() * 6.283; if (k) { hold[1] = [k[0], k[1]]; await send('touchStart', all()); hold[1] = [k[0] + Math.cos(a) * 50, k[1] + Math.sin(a) * 50]; await send('touchMove', all()); }
      const d = rnd(), id = d < .45 ? 'laser' : d < .8 ? 'fire' : d < .86 ? 'tray' : d < .9 ? 'build' : ''; if (id) { const q = await at(id); if (q) { hold[2] = q; await send('touchStart', all()); } } }
    await sleep(60);
  }
  await p.screenshot({path: join(out, `new-${world}-${fmt}-${seed}-end.png`)}); if (Object.keys(hold).length) { hold = {}; await send('touchEnd', []); }
  console.log(world, fmt, 'seed', seed, JSON.stringify(r), '| most on screen', most, mostOn, '| menu open', menus, 'over FIRE', covers, '| long frames after Play', JSON.stringify((await p.evaluate('__long')).filter((q) => q[0] < 12)), errs.length ? 'ERRORS ' + errs[0] : ''); await c.close();
}
await b.close(); srv.close();
