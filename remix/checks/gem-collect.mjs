// flying near a gem pulls it in and fills the cargo bar; a far gem stays; the arena does not run out of rocks
import {newWorld, addShip, step} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3), s = addShip(w, 'a'); w.rocks = [];
w.gems = [{x: s.x + 70, y: s.y, vx: 0, vy: 0}, {x: s.x + 400, y: s.y, vx: 0, vy: 0}];
step(w, {}); step(w, {}); const d1 = w.gems[0].x - s.x;
ok(d1 < 70, `a gem at 70 is pulled (now ${d1.toFixed(2)})`);
for (let i = 0; i < 120; i++) step(w, {});
ok(s.bar === 1 && w.gems.length === 1, `it is collected into the bar (bar ${s.bar}, gems left ${w.gems.length})`);
ok(w.gems.length === 1 && Math.abs(w.gems[0].x - s.x - 400) < 1, 'a gem at 400 does not move');
const e = newWorld(4); addShip(e, 'a'); e.rocks = [];
for (let i = 0; i < 60 * 60; i++) step(e, {});
ok(e.rocks.length >= 20, `an emptied arena refills within a minute (${e.rocks.length} rocks)`);
const g = newWorld(5); addShip(g, 'a'); g.rocks = []; g.gems = [{x: 100, y: 100, vx: 0, vy: 0}];
for (let i = 0; i < 60 * 100; i++) step(g, {});
ok(!g.gems.some((q) => q.x === 100 && q.y === 100), 'a gem nobody takes fades out');
process.exit(bad ? 1 : 0);
