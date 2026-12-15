// a captain who flies at a world and lets go on reaching it settles there long enough to pay
import {newWorld, addShip, step, dist, REACH, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
for (const run of [150, 300, 500]) {
  const w = newWorld(3), s = addShip(w, 'a'), p = w.worlds[0]; w.rocks = []; w.refill = 1e9; s.safe = 1e9; s.bar = 7;
  s.x = p.x - p.r - REACH - run; s.y = p.y; s.a = 0;
  for (let i = 0; i < 6 / DT; i++) step(w, {a: {thrust: dist(s, p) < p.r + REACH || s.at || i * DT > 4 ? 0 : 1}});
  ok((p.claim.a || 0) > 0, `run-up ${run} px: ${p.claim.a || 0} of 7 gems paid`);
}
process.exit(bad ? 1 : 0);
