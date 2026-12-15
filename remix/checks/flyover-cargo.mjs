// crossing a world in under a second keeps the cargo aboard; staying over it pays, and computer captains still manage to
import {newWorld, addShip, addBot, step, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const scene = () => { const w = newWorld(3), s = addShip(w, 'a'), p = w.worlds[0]; w.rocks = []; w.refill = 1e9; s.bar = 7; s.safe = 1e9; return {w, s, p}; };
{
  const {w, s, p} = scene(); s.x = p.x - p.r - 30; s.y = p.y; s.a = 0; s.vx = 200; let over = 0;
  for (let i = 0; i < 2 / DT; i++) { step(w, {a: {thrust: 1}}); if (s.at === p.id) over += DT; } // flying on: letting go would settle there
  ok(over > .3 && over < 1 && s.bar === 7 && !p.claim.a, `flew across in ${over.toFixed(2)} s: ${s.bar} of 7 aboard`);
}
{
  const {w, s, p} = scene(); s.x = p.x; s.y = p.y; for (let i = 0; i < 2.5 / DT; i++) step(w, {a: {}});
  ok(p.claim.a === 7 && s.bar === 0, `staying over it unloads all (${p.claim.a || 0} paid)`);
}
let claimed = 0; const first = [];
for (let seed = 1; seed <= 12; seed++) {
  const w = newWorld(seed); for (let i = 0; i < 5; i++) addBot(w);
  while (w.t < 360 && !w.worlds.some((p) => p.owner)) step(w, {});
  if (w.worlds.some((p) => p.owner)) { claimed++; first.push(Math.round(w.t)); }
}
ok(claimed >= 11, `computer captains still stop and claim: ${claimed} of 12 within 6 minutes (${first.join(', ')} s)`);
process.exit(bad ? 1 : 0);
