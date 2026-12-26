// how long a home stands against rent day: scripted beginners over many matches, 15 minutes each
// kinds: miner (mines, flies nothing home on purpose, never spends) and child (brings gems home, buys the cheapest thing, keeps the rent once it is announced)
// usage: node tools/survival.mjs [miner|child] [none|yard|both] [matches] [folder of sim.js] [first seed]    yard / both: a shipyard (and a gun tower) is given at 2:30, to measure what they are worth
import {pathToFileURL} from 'node:url'; import path from 'node:path'; import {human} from './playthrough.mjs';
const kind = process.argv[2] || 'child', given = process.argv[3] || 'none', N = +process.argv[4] || 20, first0 = +process.argv[6] || 1, S = await import(process.argv[5] ? pathToFileURL(path.resolve(process.argv[5], 'sim.js')).href : '../sim.js');
let st0 = 7; const rng = () => (st0 = (st0 * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
const T = {kind, given, runs: N, kept: 0, days: 0, came: 0, landed: 0, landedPct: 0, guardAlive: 0, guardAliveRaid: 0, paid: 0, deaths: 0, guardsLost: 0, bought: {}, lostAt: [], won: 0};
const A = {t: 0, up: 0, rt: 0, rup: 0};   // share of the time with a shipyard that at least one guard ship is there: all the time, and while repo men are about
for (let seed = first0; seed < first0 + N; seed++) {
  const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; S.addBot(w); S.addBot(w); let k = 20; while (S.settler(w, {id: 'bot' + k})) k++;
  const me = S.addShip(w, 'bot' + k), st = {cmd: {}, next: 0, err: 0, rng}; me.bot = false; let gave = given === 'none', had = new Set(), home = false, last = 0, lost = false;
  while (w.t < 900 && !w.winner) {
    const p = S.homeOf(w, me); let o = human(w, me, st); for (const b of ['spend', 'evolve', 'build', 'make', 'rally']) delete o[b];
    if (!p || me.out) { lost = true; T.lostAt.push(Math.round(w.t)); break; }
    if (!gave && w.t > 150) { gave = true; p.levels.bay = 1; if (given === 'both') p.levels.battery = 1; const keep = me.bank; me.bank = 999; S.buy(w, me, 'yard'); me.bank = keep; }
    if (kind === 'child') {
      const [dx, dy] = S.delta(me.x, me.y, p.x, p.y), d = Math.hypot(dx, dy); if (me.bar >= S.hold(me) * .7) home = true; if (!me.bar) home = false;
      if (home && !w.scraps.length) { const vx = dx / d * Math.min(170, d) - me.vx, vy = dy / d * Math.min(170, d) - me.vy, a = Math.atan2(vy, vx); o = {aim: a, thrust: Math.hypot(vx, vy) > 25 && Math.cos(a - me.a) > .7 ? 1 : 0}; }
      const r = w.rent, hold = r?.at && !r.live && r.in < S.RENT.show ? S.rentDue(r.n + 1) : 0;   // the rent is on the screen: that much stays in the bank
      if (d < p.r + 60 && w.t > last + 2) { last = w.t; const it = S.shop(w, me).filter((q) => !q.why && !q.done && q.id !== 'harvester' && S.purse(w, me) - q.cost >= hold).sort((a, b) => a.cost - b.cost)[0]; if (it && S.buy(w, me, it.id)) T.bought[it.id] = (T.bought[it.id] || 0) + 1; }
    }
    const live = w.rent?.live || 0, before = live ? w.rent.landed : 0; S.step(w, {[me.id]: o});
    for (const e of w.events) if (e.by === me.id) { if (e.k === 'raid') { T.days++; T.came += w.drones.filter((d) => d.repo).length; } if (e.k === 'paid') T.paid++; }
    if (live) T.landed += w.rent.landed - before;
    if (p.levels.yard) { const up = w.drones.some((d) => d.by === me.id && d.home === p.id && d.hp > 0); A.t++; A.up += up; if (live) { A.rt++; A.rup += up; } }
    const g = new Set(w.drones.filter((d) => d.by === me.id).map((d) => d.id)); for (const id of had) if (!g.has(id)) T.guardsLost++; had = g;
  }
  T.deaths += me.deaths || 0; if (!lost) T.kept++; if (w.winner === me.id) T.won++;
}
T.guardAlive = Math.round(100 * A.up / Math.max(1, A.t)); T.guardAliveRaid = Math.round(100 * A.rup / Math.max(1, A.rt)); T.landedPct = Math.round(100 * T.landed / Math.max(1, T.came)); T.lostAt.sort((a, b) => a - b); console.log(JSON.stringify(T));
