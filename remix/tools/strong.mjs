// How strong is a fully upgraded human ship against each threat, and how strong are the rivals by then? (RJ 12-30: "I had a fully upgraded ship ... somewhat invincible")
// Solo matches run to minute 5, 10, 20; then a maxed mark 3 ship (a steady human hand, not the perfect bot) is put into each fight and the seconds until it is wrecked are counted (cap 90).
// usage: node tools/strong.mjs [matches] [folder of sim.js] [fresh: the same with a fresh Rustbucket]
import {pathToFileURL} from 'node:url'; import path from 'node:path';
const N = +process.argv[2] || 8, S = await import(process.argv[3] && process.argv[3] !== '-' ? pathToFileURL(path.resolve(process.argv[3], 'sim.js')).href : '../sim.js'), FRESH = process.argv[4] === 'fresh';
let r0 = 7; const rng = () => (r0 = (r0 * 1664525 + 1013904223) >>> 0) / 4294967296; const TOP = ['heron', 'bastion', 'hornet', 'disco', 'rail', 'crab'];
export const med = (a) => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN;
function world(seed, min) {   // a match in which the human sits safe at home while the rivals grow
  const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; const me = S.addShip(w, 'me'); S.addBot(w); S.addBot(w);
  while (w.t < min * 60) { me.safe = 9; me.scrapDone = 1; me.bank = 500; if (w.rent) w.rent.in = 99; if (w.t > (min * 60 - 200)) arm(me, seed); S.step(w, {me: {}}); if (w.winner) w.winner = null; }
  me.safe = 0; me.bank = 0; return {w, me};
}
function arm(me, seed) { if (FRESH) return; me.cls = TOP[seed % TOP.length]; for (const k of S.STATS) me.stat[k] = S.cap(me); if (me.arms !== 1) { me.arms = 1; S.refill(me); } }
// a human hand: looks five times a second, aims a little off, keeps a distance and circles
function hand(w, me, st, want) {
  if (w.t >= st.next) { st.next = w.t + .2; st.err = (rng() - .5) * .3; const foe = want || w.ships.filter((s) => s !== me && s.hp > 0).sort((a, b) => S.dist(a, me) - S.dist(b, me))[0], o = {}; if (foe) { const [dx, dy] = S.delta(me.x, me.y, foe.x, foe.y), d = Math.hypot(dx, dy), t = d / 520; o.aim = Math.atan2(dy + ((foe.vy || 0) - me.vy) * t, dx + ((foe.vx || 0) - me.vx) * t); o.thrust = d > 230 && Math.hypot(me.vx, me.vy) < 200 ? 1 : 0; o.fire = d < 420 ? 1 : 0; } st.o = o; }
  return {...st.o, aim: st.o.aim == null ? null : st.o.aim + st.err};
}
const fights = {
  'one rival attacks (you fight)': (g) => rivals(g, 1), 'two rivals attack (you fight)': (g) => rivals(g, 2), 'three rivals attack (you fight)': (g) => rivals(g, 3),
  'over a world with tower 1': (g) => tower(g, 1, 1), 'over a world with tower 3': (g) => tower(g, 3, 1), 'over two worlds with towers 3': (g) => tower(g, 3, 2),
  'repo men, a wave of 9': (g) => { const {w, me} = g, h = S.homeOf(w, me); me.x = h.x; me.y = S.wrap(h.y + h.r + 40, S.H); me.bank = 0; w.rent.n = 8; w.rent.in = .01; w.rent.at = h.id; me.delivered = 1; return 'hand'; },
  'flying blind through a giant': (g) => { const {w, me} = g; const G = w.giants[0]; if (!G) return null; me.x = S.wrap(G.x - 400, S.W); me.y = G.y; g.blind = G; return 'blind'; },
};
function rivals({w, me}, n) { const list = w.ships.filter((s) => s.bot); while (list.length < n) { const b = S.addBot(w), o = list[0]; b.cls = o.cls; b.stat = {...o.stat}; list.push(b); } list.slice(0, n).forEach((b, k) => { S.refill(b); b.hp ||= 1; b.down = 0; b.x = S.wrap(me.x + Math.cos(k * 2.1) * 320, S.W); b.y = S.wrap(me.y + Math.sin(k * 2.1) * 320, S.H); b.vx = b.vy = 0; b.lastBy = 'me'; b.calm = 0; b.safe = 0; }); for (const b of list.slice(n)) { b.x = S.wrap(me.x + 1400, S.W); b.y = S.wrap(me.y + 1400, S.H); } w.rocks = w.rocks.filter((o) => S.dist(o, me) > 700); return 'fight'; }
function tower({w, me}, lvl, n) { const p = w.worlds.find((q) => q.owner && q.owner !== 'me'); if (!p) return null; p.levels.battery = lvl; p.levels.yard = 0; w.drones = []; if (n > 1) { const q = w.worlds.find((o) => o !== p && o.owner !== 'me'); q.owner = p.owner; q.x = S.wrap(p.x + 170, S.W); q.y = p.y; q.levels.battery = lvl; q.levels.yard = 0; } for (const b of w.ships) if (b.bot) { b.x = S.wrap(p.x + 1400, S.W); b.y = S.wrap(p.y + 1400, S.H); } me.x = p.x; me.y = p.y; me.bar = 0; return 'sit'; }
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const min of [5, 10, 20]) {
  const marks = [], pow = [], rows = {}; for (let seed = 1; seed <= N; seed++) {
    const base = JSON.stringify(world(seed, min).w); { const w = JSON.parse(base); for (const s of w.ships) if (s.bot) { marks.push(S.CLASSES[s.cls].tier); pow.push(S.power(s)); } }
    for (const [k, set] of Object.entries(fights)) {
      const w = JSON.parse(base); for (const G of w.giants) G.parts = G.parts.map((o) => w.rocks.find((r) => r.id === o.id) || o); const me = w.ships.find((s) => s.id === 'me'), g = {w, me}, at = {x: me.x, y: me.y}; S.refill(me); me.safe = 0; me.calm = 9; const how = set(g); if (!how) continue; const st = {next: 0, err: 0, o: {}}, t0 = w.t; let low = 1, pos = {x: me.x, y: me.y};
      while (w.t - t0 < 90 && me.hp > 0) { if (how === 'sit') { me.x = pos.x; me.y = pos.y; me.vx = me.vy = 0; } if (how === 'fight') for (const b of w.ships) if (b.bot && b.calm > 2 && b.lastBy !== 'me') b.lastBy = 'me'; const i = how === 'sit' ? {} : how === 'blind' ? {aim: Math.atan2(S.delta(me.x, me.y, g.blind.x, g.blind.y)[1], S.delta(me.x, me.y, g.blind.x, g.blind.y)[0]), thrust: 1} : hand(w, me, st); S.step(w, {me: i}); low = Math.min(low, (me.hp + me.shield) / (S.stats(me).hullMax + S.stats(me).shieldMax)); }
      (rows[k] ||= []).push([me.hp > 0 ? 99 : w.t - t0, low]);
    } }
  console.log(`\nMINUTE ${min}: rivals' ship marks ${[1, 2, 3].map((t) => `mark ${t} ${marks.filter((m) => m === t).length}`).join(', ')}; median power ${med(pow)} (yours ${FRESH ? 10 : 54})`);
  for (const [k, a] of Object.entries(rows)) console.log(`  ${k.padEnd(34)} wrecked in ${String(a.filter((x) => x[0] < 99).length).padStart(2)} of ${a.length}, median ${med(a.map((x) => x[0])) >= 99 ? 'survives 90 s' : med(a.map((x) => x[0])).toFixed(0) + ' s'}, lowest ${Math.round(med(a.map((x) => x[1])) * 100)} % left`);
}
