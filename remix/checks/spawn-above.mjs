// review (phone): the ship spawned on top of its home world's "your home: hover to cash in" label, so the first screen showed overprinted text; the label is under the world, so the ship now starts on its upper side
import {newWorld, addShip, addBot, homeOf, W, H} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const wrapd = (d, n) => ((d + n * 1.5) % n) - n / 2; // shortest signed gap on the wrapped map
let under = 0, near = 0;
for (let seed = 1; seed <= 60; seed++) {
  const w = newWorld(seed), a = addShip(w, 'me'); addBot(w); addBot(w); const p = homeOf(w, a);
  const dx = wrapd(a.x - p.x, W), dy = wrapd(a.y - p.y, H);
  if (Math.abs(dx) < 75 && dy > p.r * .5 && dy < p.r + 50) under++; // inside the label box under the world
  if (Math.hypot(dx, dy) > p.r + 110) near++;
}
ok(under === 0, `the ship never starts inside the label box under its home, 60 seeds (${under} did)`);
ok(near === 0, `and still right beside it (${near} far)`);
process.exit(bad ? 1 : 0);
