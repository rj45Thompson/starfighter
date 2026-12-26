// the newcomer's first fight: one weak scrap drone 60-75 s in, from the side the player faces, announced 2 s ahead, slow red bolts, never wrecks, dies to a few bolts and pays 10 gems
import {newWorld, addShip, step, SCRAP, delta, dist, DT} from '../sim.js';
import {play} from '../tools/playthrough.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
{ const w = newWorld(4), me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; me.a = 1.0; let warn = null, shots = 0, spawn = null;
  for (let i = 0; i < 60 * 80; i++) { me.energy = 999; step(w, {}); for (const e of w.events) { if (e.k === 'scrapwarn' && !warn) { warn = w.t; spawn = w.scraps[0]; } if (e.k === 'scrapshot') shots++; } }
  ok(warn >= 58 && warn <= 75, `the drone is announced at ${warn?.toFixed(1)} s (58-75)`); const [dx, dy] = delta(me.x, me.y, spawn.x, spawn.y), ang = Math.atan2(dy, dx);
  ok(Math.abs(Math.atan2(Math.sin(ang - 1), Math.cos(ang - 1))) < .6, `it comes from the side the ship faces (off by ${Math.abs(ang - 1).toFixed(2)} rad)`);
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
ok(r.filter((x) => x.scrapWon).length >= .9 * f.length, `and they win it ${r.filter((x) => x.scrapWon).length} of ${f.length} times (90 %)`);
ok(med(r.map((x) => x.planet ?? 1e9)) <= 83 && med(r.map((x) => x.upgrade ?? 1e9)) <= 376, `first planet at ${Math.round(med(r.map((x) => x.planet ?? 1e9)))} s (was 83) and first upgrade at ${Math.round(med(r.map((x) => x.upgrade ?? 1e9)))} s (was 376 before): not later`);
process.exit(bad ? 1 : 0);
