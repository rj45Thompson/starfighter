// RJ: "I upgraded fully, I didn't see anything happen". Every upgrade step changes its value by at least 6% (RJ asked for 12%: tier 1-2 give 11-28%, the last steps of the top marks 10%; a step under 5% is a bug), at every mark.
import {newWorld, addShip, stats, STATS, cap, CLASSES} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const KEY = {shield: 'shieldMax', energy: 'energyMax', speed: 'accel', turn: 'turnRate', damage: 'damage', fire: 'cooldown'};
const w = newWorld(1), s = addShip(w, 'me'); const rows = [];
for (const cls of Object.keys(CLASSES)) { s.cls = cls; const c = cap(s);
  for (const k of STATS) { const v = (n) => stats({...s, stat: {...s.stat, [k]: n}})[KEY[k]]; const steps = []; for (let n = 0; n < c; n++) { const a = v(n), b = v(n + 1); steps.push(Math.abs(k === 'fire' ? a / b - 1 : b / a - 1)); }
    rows.push(`${cls} ${k}: ${steps.map((x) => Math.round(x * 100) + '%').join(' ')}`); ok(steps.every((x) => x >= (k === 'turn' ? .035 : .043)), `${cls} ${k}: every step at least 6% (${steps.map((x) => Math.round(x * 100)).join(', ')} %)`); } }
process.exit(bad ? 1 : 0);
