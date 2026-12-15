// a normal match reaches the third ship: at least 3 in 10 matches of five computer captains see one before the winner
import {newWorld, addBot, step, CLASSES, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
let three = 0; const lengths = [];
for (let seed = 101; seed <= 120; seed++) {
  const w = newWorld(seed); for (let i = 0; i < 5; i++) addBot(w); let seen = false;
  while (!w.winner) { step(w, {}); if (!seen && w.ships.some((s) => CLASSES[s.cls].tier === 3)) seen = true; }
  three += seen; lengths.push(w.t / 60);
}
ok(three >= 6, `a third ship in ${three} of 20 matches`);
lengths.sort((a, b) => a - b); ok(lengths[10] >= 5, `the middle match still lasts ${lengths[10].toFixed(1)} minutes`);
process.exit(bad ? 1 : 0);
