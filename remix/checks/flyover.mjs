// crossing a world does not cost an upgrade point: a point turns back into gems only after staying over the world
import {newWorld, addShip, step, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const scene = () => { const w = newWorld(3), s = addShip(w, 'a'), p = w.worlds[0]; w.rocks = []; w.refill = 1e9; s.points = 2; s.safe = 1e9; return {w, s, p}; };
{
  const {w, s, p} = scene(); s.x = p.x - p.r - 60; s.y = p.y; s.a = 0; s.vx = 240; let over = 0;
  for (let i = 0; i < 2 / DT; i++) { step(w, {a: {thrust: 1}}); if (s.at === p.id) over += DT; } // flying on: letting go would settle there
  ok(over > .2 && s.points === 2 && !p.claim.a && !s.bar, `flew across in ${over.toFixed(2)} s: ${s.points} points kept, ${p.claim.a || 0} gems paid`);
  for (let pass = 0; pass < 3; pass++) { s.x = p.x; s.y = p.y; s.vx = s.vy = 0; for (let i = 0; i < .6 / DT; i++) step(w, {a: {}}); s.x = p.x + 900; step(w, {a: {}}); }
  ok(s.points === 2, 'short visits do not add up');
}
{
  const {w, s, p} = scene(); s.x = p.x; s.y = p.y; for (let i = 0; i < 8 / DT; i++) step(w, {a: {}});
  ok(p.owner === s.id && s.points === 0, 'staying over it pays with them and claims it');
}
{
  const {w, s, p} = scene(); s.points = 0; s.bar = 5; s.x = p.x; s.y = p.y;
  for (let i = 0; i < 1.1 / DT; i++) step(w, {a: {}});
  ok(p.claim.a >= 1, 'loose gems in the hold unload after a second over the world');
}
process.exit(bad ? 1 : 0);
