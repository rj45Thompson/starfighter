// the hull mends slowly after a long calm spell
import {newWorld, addShip, step, hurt, stats, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; s.safe = 0;
const run = (sec) => { for (let t = 0; t < sec / DT; t++) step(w, {}); };
hurt(w, s, stats(s).shieldMax + 30); const low = s.hp;
run(8); ok(s.hp === low, `nothing mends in the first 8 s (${s.hp})`);
run(10); ok(s.hp > low + 5 && s.hp < stats(s).hullMax, `then slowly (${s.hp.toFixed(0)} after 18 s)`);
hurt(w, s, stats(s).shieldMax + 1); const again = s.hp; run(5); ok(s.hp === again, 'a new hit stops it');
run(60); ok(s.hp === stats(s).hullMax, 'and it ends full, never over');
process.exit(bad ? 1 : 0);
