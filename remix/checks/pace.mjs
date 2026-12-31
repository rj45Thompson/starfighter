// climbing to a maxed third ship takes a real match: about 10 minutes of nonstop mining on the average road, no road under 8.5, none over 40.
// Every road through the ships is timed (12-30: it used to be three bots on whatever road they happened to take).
import {newWorld, addBot, step, maxed, CLASSES} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const first = CLASSES.cinder.next, all = [], mark2 = [], roads = [];
for (const a of first) { const second = CLASSES[a].next; for (const b of second) {
  CLASSES.cinder.next = [a]; CLASSES[a].next = [b]; const t = [];
  for (const seed of [1, 2, 3]) { // a lone computer miner: no worlds, no rivals, no giants (giants.mjs measures those)
    const w = newWorld(seed); w.worlds = []; w.giants = []; w.rocks = w.rocks.filter((o) => !o.g); const s = addBot(w); let two = null;
    while (w.t < 45 * 60 && !(CLASSES[s.cls].tier === 3 && maxed(s))) { step(w, {}); w.winner = null; if (!two && CLASSES[s.cls].tier === 2) two = w.t; }
    t.push(w.t / 60); mark2.push(two / 60);
  }
  CLASSES[a].next = second; const m = t.reduce((x, y) => x + y) / t.length; all.push(m); roads.push(`${CLASSES[a].name} > ${CLASSES[b].name} ${m.toFixed(1)}`);
} }
CLASSES.cinder.next = first; console.log(roads.join('\n'));
const mean = all.reduce((x, y) => x + y) / all.length;
ok(mean >= 10, `maxed third ship after ${mean.toFixed(1)} minutes on the average road`);
ok(Math.min(...all) >= 8.5, `no road is a short cut (quickest ${Math.min(...all).toFixed(1)})`);
ok(Math.max(...all) <= Math.min(...all) * 1.5, `no road is far slower than another (slowest ${Math.max(...all).toFixed(1)})`);
ok(mark2.every((t) => t > 0 && t <= 4), `the first refit still comes early (at most ${Math.max(...mark2).toFixed(1)} minutes)`);
process.exit(bad ? 1 : 0);
