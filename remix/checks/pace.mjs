// climbing to a maxed third ship takes a real match: not under 10 minutes of nonstop mining, not over 40
import {newWorld, addBot, step, maxed, CLASSES, STATS, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const times = [], mark2 = [];
for (const seed of [1, 2, 3]) { // a lone computer miner: no worlds, no rivals
  const w = newWorld(seed); w.worlds = []; w.giants = []; w.rocks = w.rocks.filter((o) => !o.g); /* (the giants are measured by giants.mjs) */ const s = addBot(w); let second = null;
  while (w.t < 45 * 60 && !(CLASSES[s.cls].tier === 3 && maxed(s))) { step(w, {}); w.winner = null; if (!second && CLASSES[s.cls].tier === 2) second = w.t; }
  times.push(w.t / 60); mark2.push(second / 60);
}
ok(times.every((t) => t >= 10), `maxed third ship after ${times.map((t) => t.toFixed(1)).join(', ')} minutes`);
ok(times.every((t) => t <= 40), 'but it can be reached');
ok(mark2.every((t) => t > 0 && t <= 4), `the first refit still comes early (${mark2.map((t) => t.toFixed(1)).join(', ')} minutes)`);
process.exit(bad ? 1 : 0);
