// base checks every item must keep: the same seed and inputs give the same world; a thrusting ship moves
import {newWorld, addShip, step} from './sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const run = () => { const w = newWorld(7), s = addShip(w, 'a'); for (let i = 0; i < 600; i++) step(w, {a: {thrust: i < 120, turn: i % 90 < 30 ? 1 : 0}}); return {w, s}; };
const x = run(), y = run();
ok(JSON.stringify(x.w) === JSON.stringify(y.w), 'the same seed and inputs give the same world');
ok(Math.hypot(x.s.x - 1200, x.s.y - 1200) > 50, 'a thrusting ship moves');
ok(x.w.rocks.length > 0 && x.w.rocks.every((o) => o.x >= 0 && o.y >= 0), 'rocks stay in the arena');
console.log(bad ? 'FAIL sim' : 'PASS sim'); process.exit(bad ? 1 : 0);
