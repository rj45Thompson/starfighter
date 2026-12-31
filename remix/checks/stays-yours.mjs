// The owner on the phone: "I fly over them pay gems but he still owns the planet?" A world you paid for is yours at once and stays yours for at least a minute, with two living rivals and nobody guarding it.
// After that they may come and pay for it again: that is the fight. (seeds 2, 3 and 5 are the ones where it was lost soonest: after 135, 116 and 73 s; in 6 of 9 seeds it was still yours after 4 minutes)   node checks/stays-yours.mjs
import {newWorld, addShip, addBot, step, homeOf, dist, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
for (const seed of [2, 3, 5]) {
  const w = newWorld(seed); w.gentle = w.rts = w.raids = true; const me = addShip(w, 'me'); me.bot = false; addBot(w); addBot(w); me.scrapDone = me.done8 = 1;
  const sit = (p) => { me.x = p.x; me.y = p.y; me.vx = me.vy = 0; me.safe = 1e9; if (w.rent) w.rent.in = 99; step(w, {me: {}}); };
  while (w.t < 480) sit(homeOf(w, me));
  const h = homeOf(w, me), p = w.worlds.filter((q) => q.owner && q.owner !== 'me' && !q.home).sort((a, b) => dist(a, h) - dist(b, h))[0], from = p.owner; me.bar = 80;
  let t0 = w.t; while (p.owner !== 'me' && w.t < t0 + 20) sit(p); ok(p.owner === 'me', `map ${seed}: ${p.name}, ${from}'s until now, is yours after ${(w.t - t0).toFixed(1)} s`);
  t0 = w.t; while (p.owner === 'me' && w.t < t0 + 60) sit(homeOf(w, me)); ok(p.owner === 'me', `and still yours a minute later, with you at home (${(w.t - t0).toFixed(0)} s)`);
}
process.exit(bad ? 1 : 0);
