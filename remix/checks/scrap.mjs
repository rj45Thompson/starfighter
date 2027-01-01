// the newcomer's first fight: one weak scrap drone 60-75 s in, from the side the player faces, announced 2 s ahead, slow red bolts, never wrecks, dies to a few bolts and pays 10 gems
import {newWorld, addShip, addBot, settler, step, stats, SCRAP, delta, dist, DT} from '../sim.js';
import {play, human} from '../tools/playthrough.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
{ const w = newWorld(4), me = addShip(w, 'me'); w.rts = w.gentle = true; me.bot = false; me.safe = 1e9; me.a = 1.0; let warn = null, shots = 0, front = null, first = null;
  for (let i = 0; i < 60 * 80; i++) { me.energy = 999; step(w, {}); for (const e of w.events) { if (e.k === 'scrapwarn' && !warn) warn = w.t; if (e.k === 'scrapshot') { shots++; first ??= w.t; } }
    const d = w.scraps[0]; if (d && !front) { const [dx, dy] = delta(me.x, me.y, d.x, d.y), a = Math.atan2(dy, dx) - 1; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .35 && Math.hypot(dx, dy) < 330) front = w.t; } }
  ok(warn >= 58 && warn <= 75, `the drone is announced at ${warn?.toFixed(1)} s (58-75)`);
  ok(front && front - warn < 5 && first - front >= 2, `it flies round to where the ship looks in ${(front - warn).toFixed(1)} s (at most 5), and its first bolt comes ${(first - front).toFixed(1)} s later (at least 2)`);
  ok(shots >= 1 && shots <= 12, `it fires slowly (${shots} bolts in its first seconds)`); }
{ const w = newWorld(4), me = addShip(w, 'me'); me.bot = false; me.safe = 0; let wreck = 0; const hp0 = 1e9; for (let i = 0; i < 60 * 130; i++) { me.energy = 0; step(w, {}); for (const e of w.events) if (e.k === 'wreck' && e.by === 'me') wreck++; if (me.hp <= 0) break; }
  ok(me.hp > 0 && !wreck, `a player who does nothing is never wrecked by it (hull ${Math.round(me.hp)})`); }
{ const w = newWorld(4), me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; let t = null, gems0 = 0, pop = 0;
  for (let i = 0; i < 60 * 120 && !pop; i++) { const d = w.scraps[0]; if (d) { me.x = d.x - 160; me.y = d.y; me.a = 0; } me.energy = 999; step(w, {me: {aim: 0, fire: d ? 1 : 0}}); for (const e of w.events) if (e.k === 'scrappop') { pop = 1; gems0 = w.gems.reduce((n, g) => n + (g.n || 1), 0); t = w.t; } }
  ok(pop && gems0 >= SCRAP.prize, `shooting it down pays ${gems0} gems at ${t?.toFixed(0)} s`); }
// a lost first fight is not the end of it: the drone comes back ONCE, warned, weaker, and never while the hull is under half
{ const w = newWorld(4), me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; const warns = [], seen = []; let low = 0, early = 0, shots2 = 0;
  for (let i = 0; i < 60 * 330; i++) {
    if (warns.length === 1 && !w.scraps.length) { low += DT; me.hp = low < 60 ? 20 : 60; if (low < 60 && w.scraps.length) early++; }   // hurt for a minute after the first fight, then mended
    me.energy = 0; step(w, {}); if (warns.length === 1 && low > 0 && low < 60 && w.scraps.length) early++;
    for (const e of w.events) { if (e.k === 'scrapwarn') { warns.push({t: w.t, again: e.again}); seen.push({...w.scraps[0]}); } if (e.k === 'scrapshot' && warns.length === 2) shots2++; } }
  ok(warns.length === 2, `after a lost fight the drone comes back once (${warns.length} visits in 330 s)`);
  ok(!early, 'not while the hull is under half');
  ok(warns[1]?.again === 1 && !warns[0]?.again, 'the second visit is announced as a second visit');
  ok(seen[1] && seen[1].hp < seen[0].hp && shots2 > 0, `it is weaker (${seen[0]?.hp} hull, then ${seen[1]?.hp})`); }
{ const w = newWorld(4), me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; let warns = 0, pops = 0;
  for (let i = 0; i < 60 * 300; i++) { const d = w.scraps[0]; if (d) { me.x = d.x - 160; me.y = d.y; me.a = 0; } me.hp = 60; me.energy = 999; step(w, {me: {aim: 0, fire: d ? 1 : 0}}); for (const e of w.events) { if (e.k === 'scrapwarn') warns++; if (e.k === 'scrappop') pops++; } }
  ok(warns === 1 && pops === 1, `a won fight is over: no second drone (${warns} visit, ${pops} kill)`); }
let st = 7; const rng = () => (st = (st * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng; const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const r = []; for (let k = 1; k <= 20; k++) r.push(play('solo', k, rng)); const f = r.filter((x) => x.fight != null);
ok(f.length >= 18 && med(f.map((x) => x.fight)) <= 75, `scripted newcomers, 20 seeds: the fight starts by ${Math.round(med(f.map((x) => x.fight)))} s (median, limit 75), in ${f.length} of 20`);
ok(r.filter((x) => x.scrapWon || x.backWon).length >= .9 * f.length, `and they win it, the second visit counted, ${r.filter((x) => x.scrapWon || x.backWon).length} of ${f.length} times (90 %)`);
{ // how hard it is, on 60 seeds: the same scripted newcomer, the drone called at 12 s; then a good aim; then 60 who have lost to it once already
  const F = [], B = [], G = [], wr = (a) => Math.atan2(Math.sin(a), Math.cos(a)); st = 7;
  for (const [good, again] of [[0, 0], [1, 0], [0, 1]]) for (let seed = 1; seed <= 60; seed++) { const w = newWorld(seed); w.gentle = w.rts = true; addBot(w); addBot(w); let k = 20; while (settler(w, {id: 'bot' + k})) k++; const me = addShip(w, 'bot' + k), hs = {cmd: {}, next: 0, err: 0, rng}; me.bot = false; me.scrapAt = 12; if (again) me.scrapLost = 1; let cur = null;
    while (w.t < 150 && !me.scrapDone) { const o = human(w, me, hs), b = me.hp + me.shield; delete o.spend; delete o.evolve;
      const d = w.scraps.find((q) => q.for === me.id);
      if (good && d) {   // a good aim: the test hook's finger, steering at where the drone will be and keeping 170 away
        const [dx, dy] = delta(me.x, me.y, d.x, d.y), D = Math.hypot(dx, dy), T = D / 520, v = Math.max(-60, Math.min(170, (D - 170) * 1.2)), ax = dx / D * v - me.vx, ay = dy / D * v - me.vy; let aim = Math.atan2(dy + (d.vy - me.vy) * T, dx + (d.vx - me.vx) * T), push = 0;
        if (Math.hypot(ax, ay) > (D < 230 ? 90 : 25)) { aim = Math.atan2(ay, ax); push = Math.abs(wr(aim - me.a)) < 1 ? 1 : 0; }
        for (const k2 in o) delete o[k2]; o.turn = Math.max(-1, Math.min(1, wr(aim - me.a) * 1.6)); o.thrust = push; o.fire = (hs.near ||= D < 300) ? 1 : 0; }
      step(w, {[me.id]: o}); for (const e of w.events) if (e.by === me.id) { if (e.k === 'scrapwarn') (good ? (e.again ? [] : G) : e.again ? B : F).push(cur = {t: w.t, dmg: 0, won: 0}); if (e.k === 'scrappop') { cur.won = 1; cur.end = w.t; } }
      if (cur && !cur.end) { cur.dmg += Math.max(0, b - me.hp - me.shield) / stats(me).shieldMax; if (!w.scraps.length) cur.end = w.t; } } }
  const say = (l) => ({n: l.length, won: Math.round(100 * l.filter((x) => x.won).length / l.length), secs: med(l.filter((x) => x.won).map((x) => x.end - x.t)), loss: Math.round(100 * med(l.map((x) => x.dmg)))}), a = say(F), z = say(B), h = say(G), low = [...G].sort((x, y) => x.dmg - y.dmg)[6].dmg * 100;
  ok(a.won >= 82 && a.won <= 93, `the first drone is beaten ${a.won} % of ${a.n} times (aim 85 to 90)`); ok(a.secs >= 20 && a.secs <= 30, `in ${a.secs.toFixed(0)} s (20 to 30)`); ok(a.loss >= 20 && a.loss <= 40, `for ${a.loss} % of the shield (20 to 40)`);
  ok(h.loss >= 20 && h.loss <= 40 && low >= 15, `a good aim pays too: ${h.loss} % of the shield (20 to 40), at least ${Math.round(low)} % in nine of ten fights, ${h.won} % won in ${h.secs.toFixed(0)} s`);
  ok(z.n && z.won >= 85 && z.secs < a.secs && z.loss < a.loss, `the one that comes back is easier: ${z.won} % of ${z.n}, ${z.secs?.toFixed(0)} s, ${z.loss} % of the shield`); }
ok(med(r.map((x) => x.planet ?? 1e9)) <= 83 && med(r.map((x) => x.upgrade ?? 1e9)) <= 376, `first planet at ${Math.round(med(r.map((x) => x.planet ?? 1e9)))} s (was 83) and first upgrade at ${Math.round(med(r.map((x) => x.upgrade ?? 1e9)))} s (was 376 before): not later`);
process.exit(bad ? 1 : 0);
