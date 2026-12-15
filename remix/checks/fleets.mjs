// worlds build ships that guard them or follow you; losing all worlds matters
import {newWorld, addShip, step, hurt, dist, stats, BUILDS, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const own = () => { const w = Object.assign(newWorld(3), {noHome: true}), a = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; const p = w.worlds[0]; p.owner = 'a'; p.pop = 3; a.founded = true; a.x = p.x; a.y = p.y + p.r + 60; return {w, a, p}; };
const run = (w, sec, i = {}) => { for (let t = 0; t < sec / DT; t++) step(w, i); };
const yard = (w, p, n = 1) => { p.build = 'yard'; for (let t = 0; t < 900 / DT && (p.levels.yard || 0) < n; t++) step(w, {}); };
ok(BUILDS.yard && BUILDS.yard.name === 'Dockyard', 'a world can build a Dockyard');
let {w, a, p} = own(); yard(w, p); run(w, 1);
ok(w.drones && w.drones.length === 1 && w.drones[0].by === 'a', 'it launches a guard ship of yours');
p.build = 'yard'; for (let t = 0; t < 900 / DT; t++) { p.build = 'yard'; step(w, {}); }
ok(w.drones.filter((d) => d.home === p.id).length === 3, `up to three a world (${w.drones.length})`);
a.x = p.x + 700; run(w, 4); ok(w.drones.every((d) => dist(d, p) < p.r + 90), 'guards stay with their world');
step(w, {a: {rally: 1}}); run(w, 8); ok(a.rally && w.drones.every((d) => dist(d, a) < 140), 'called, they follow you');
step(w, {a: {rally: 1}}); run(w, 10); ok(!a.rally && w.drones.every((d) => dist(d, p) < p.r + 90), 'called off, they go home');
const foe = addShip(w, 'b'); foe.safe = 0; foe.x = p.x + p.r + 130; foe.y = p.y; run(w, 3);
ok(foe.shield < stats(foe).shieldMax && a.shield === stats(a).shieldMax, 'they shoot strangers, never you');
({w, a, p} = own()); yard(w, p); run(w, 1); const d = w.drones?.[0];
if (d) { p.build = 'foundry'; w.shots.push({x: d.x, y: d.y, vx: 0, vy: 0, life: 1, dmg: 999, by: 'z'}); step(w, {}); }
ok(d && w.drones.length === 0 && p.levels.yard === 0, 'enemy fire destroys a guard, and the yard must build it again');
({w, a, p} = own()); yard(w, p); const b = addShip(w, 'b'); b.x = p.x; b.y = p.y; b.bar = 10; b.safe = 99;
for (let k = 0; k < 6 && p.owner !== 'b'; k++) { b.bar = 10; run(w, 1.5); }
ok(p.owner === 'b' && !(w.drones || []).some((q) => q.by === 'a'), 'a taken world takes its ships out of your fleet');
a.safe = 0; hurt(w, a, 9999); run(w, 8);
ok(a.out && a.hp === 0, 'a captain who lost every world and is then destroyed is out');
const c = addShip(w, 'c'); c.safe = 0; hurt(w, c, 9999); run(w, 8); ok(!c.out && c.hp > 0, 'one who never held a world simply returns');
process.exit(bad ? 1 : 0);
