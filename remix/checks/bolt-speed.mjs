// bolts carry the ship's speed, so a fast ship never outruns its own fire
import {newWorld, addShip, step, CLASSES, STATS, cap, dist, DT, W} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
for (const id of Object.keys(CLASSES)) {
  const w = newWorld(3), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; w.worlds = []; s.cls = id; for (const k of STATS) s.stat[k] = cap(s);
  for (let t = 0; t < 8 / DT; t++) step(w, {a: {thrust: 1}});
  const top = s.vx; step(w, {a: {thrust: 1, fire: 1}}); for (let t = 0; t < .5 / DT; t++) step(w, {a: {thrust: 1}});
  const ahead = Math.max(...w.shots.map((b) => ((b.x - s.x + W * 1.5) % W) - W / 2));
  ok(ahead > 100, `${CLASSES[id].name} at ${top.toFixed(0)}: its bolt is ${ahead.toFixed(0)} ahead half a second later`);
}
process.exit(bad ? 1 : 0);
