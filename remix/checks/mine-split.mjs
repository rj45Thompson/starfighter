// a shot fired at a big rock splits it into two smaller ones and drops gems
import {newWorld, addShip, step} from '../sim.js';
const w = newWorld(3), s = addShip(w, 'a'); s.a = 0;
w.rocks = [{x: s.x + 160, y: s.y, r: 40, vx: 0, vy: 0}];
for (let i = 0; i < 180; i++) step(w, {a: {fire: i < 2}});
const good = w.rocks.length === 2 && w.rocks.every((o) => o.r < 40) && w.gems.length >= 1;
console.log((good ? 'ok   ' : 'FAIL ') + `rocks ${w.rocks.length}, gems ${w.gems.length}`); process.exit(good ? 0 : 1);
