// nobody appears inside the picture: the scrap drone, the repo men, the rivals' guard ships and a rival who comes back after a wreck are looked at in the moment they come into being, through the 3D camera (view3d.js chasePose)
// of a phone on its side, a phone upright and a desk. A guard ship may come out of its own planet (it lifts off the yard); everybody else has to fly in from outside.   node checks/enemy-offscreen.mjs [folder of sim.js]   LOG=1 lists them
import {pathToFileURL} from 'node:url'; import path from 'node:path'; import {make} from '../tools/pilot.mjs';
const dir = process.argv[2], S = await import(dir ? pathToFileURL(path.resolve(dir, 'sim.js')).href : '../sim.js'), {newWorld, addShip, addBot, homeOf, step, delta, wrap, W, H, DT} = S;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; }, turnTo = (a, b) => ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const views = {'phone on its side': [844, 390], 'phone upright': [390, 844], desk: [1280, 720]}, size = 22, BIG = {scrap: 38, repo: 34, guard: 25, rival: 24};
// where a thing of that size stands in the picture: [x, y, half its width] in px, null behind the lens
function see(me, yaw, o, kind, [iw, ih]) {
  const tall = ih > iw, back = (size * 3.6 + 38) * (tall ? 1 : .9) * 1.05, up = back * .75, ahead = size * 3 + 60, fov = (tall ? 68 : 50) * Math.PI / 180, c = Math.cos(yaw), n = Math.sin(yaw), [dx, dy] = delta(me.x, me.y, o.x, o.y);
  const f = dx * c + dy * n + back, r = -dx * n + dy * c, pitch = Math.atan2((tall ? .46 : .52) * (ahead + back), ahead + back), z = f * Math.cos(pitch) + up * Math.sin(pitch), y = -up * Math.cos(pitch) + f * Math.sin(pitch); if (z < 2) return null;
  const k = ih / 2 / Math.tan(fov / 2) / z; return [iw / 2 + r * k, ih / 2 - y * k, BIG[kind] / 2 * k];
}
const inside = (q, [iw, ih]) => q && q[0] + q[2] > 0 && q[0] - q[2] < iw && q[1] + q[2] > 0 && q[1] - q[2] < ih;
const n = {}, hit = {}, list = [];
// the world goes on by one step; whoever is new is looked at
function watch(w, me, eye, input, tag) {
  const known = new Set([...w.scraps, ...w.drones].map((d) => d.id)), down = new Map(w.ships.map((s) => [s.id, s.down > 0 || s.hp <= 0])); step(w, {[me.id]: input}); if (me.hp > 0) eye.yaw += turnTo(eye.yaw, me.a) * (1 - Math.exp(-DT * 4.2));
  if (me.hp <= 0 || me.out) return;
  const fresh = [...w.scraps.filter((d) => !known.has(d.id)).map((d) => [d, 'scrap']), ...w.drones.filter((d) => !known.has(d.id) && d.by !== me.id).map((d) => [d, d.repo ? 'repo' : 'guard']), ...w.ships.filter((s) => s !== me && down.get(s.id) && s.hp > 0 && !(s.down > 0)).map((s) => [s, 'rival'])];
  for (const [o, kind] of fresh) {
    n[kind] = (n[kind] || 0) + 1; if (kind === 'guard' && o.born !== undefined && w.worlds.some((p) => p.id === o.home && S.dist(p, o) < p.r + 10)) continue;   // it lifts off its yard
    for (const [v, s] of Object.entries(views)) { const q = see(me, eye.yaw, o, kind, s); if (inside(q, s)) { (hit[kind] ||= {})[v] = (hit[kind][v] || 0) + 1; list.push(`${tag} ${w.t.toFixed(0)} s ${kind} on a ${v}, ${Math.hypot(...delta(me.x, me.y, o.x, o.y)).toFixed(0)} away, ${(q[2] * 2).toFixed(0)} px wide`); } }
  }
}
const solo = (seed) => { const w = newWorld(seed); w.gentle = w.rts = w.raids = true; const me = addShip(w, 'me'); addBot(w); addBot(w); return [w, me, {yaw: me.a}]; };
// whole matches: one who wins, one who never takes a world
let r0 = 7; const rnd = () => (r0 = (r0 * 1664525 + 1013904223) >>> 0) / 4294967296;
for (const [style, seeds] of [['win', [1, 2, 3]], ['calm', [4, 5]]]) for (const seed of seeds) {
  const [w, me, eye] = solo(seed), p = make(S, style, rnd);
  while (!w.winner && !me.out && w.t < 15 * 60) { if (w.t > 240) me.done8 = 1; const i = p.look(w, me); if (i.buy) { S.buy(w, me, i.buy); p.st.plan.buy = null; } watch(w, me, eye, i, `${style} ${seed}`); }
}
// the worst cases, staged: the first fight and rent days while the captain turns about; a rival shot down again and again by one who waits before his home and looks at it
for (let seed = 1; seed <= 12; seed++) {
  const [w, me, eye] = solo(seed); me.safe = 1e9; while (w.t < 420 && !w.winner) { me.hp = 60; me.brought = Math.max(me.brought || 0, 60); me.delivered = 1; me.bank = 200; const h = homeOf(w, me) || w.worlds[0]; if (Math.round(w.t / DT) % 600 === 0) { const a = seed + w.t; me.x = wrap(h.x + Math.cos(a) * 180, W); me.y = wrap(h.y + Math.sin(a) * 180, H); me.vx = me.vy = 0; } watch(w, me, eye, {turn: Math.sin(w.t * .7 + seed)}, `turning ${seed}`); }
  const [v, you, look] = solo(seed + 50); you.safe = 1e9; for (let k = 0; k < 8; k++) { const b = v.ships.find((s) => s.bot && !s.out), h = b && homeOf(v, b); if (!h) break; b.hp = 0; b.down = 2; b.safe = 0; for (let t = 0; t < 12 / DT && (b.hp <= 0 || b.down > 0); t++) { const far = 150 + k * 60, a = k + seed; you.hp = 60; you.x = wrap(h.x + Math.cos(a) * far, W); you.y = wrap(h.y + Math.sin(a) * far, H); you.vx = you.vy = 0; you.a = look.yaw = a + Math.PI; watch(v, you, look, {}, `waiting ${seed}`); } if (b.hp <= 0 || b.down > 0) ok(false, `waiting ${seed}: a rival never came back in 12 s`); }
}
for (const [kind, name, least] of [['scrap', "the newcomer's drone", 20], ['repo', 'repo men', 60], ['guard', "rivals' guard ships", 3], ['rival', 'rivals back from a wreck', 60]]) ok((n[kind] || 0) >= least && !hit[kind], `${name}: ${n[kind] || 0} came, inside the picture: ${hit[kind] ? Object.entries(hit[kind]).map(([v, c]) => `${c} on a ${v}`).join(', ') : 'none'}`);
if (process.env.LOG) console.log(list.join('\n')); process.exit(bad ? 1 : 0);
