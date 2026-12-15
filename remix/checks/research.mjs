// research from people and labs unlocks a small tree of technologies that change the ship and the worlds
import {newWorld, addShip, step, stats, maxPop, industry, TECH, science, magnet, price, BAR, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const own = () => { const w = newWorld(3), a = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; const p = w.worlds[0]; p.owner = 'a'; p.pop = 3; return {w, a, p}; };
const ids = Object.keys(TECH || {});
ok(ids.length >= 6 && ids.every((i) => TECH[i].name && TECH[i].about && TECH[i].cost > 0 && TECH[i].needs.every((n) => TECH[n])), `${ids.length} technologies, each named and priced`);
ok(ids.some((i) => TECH[i].needs.length), 'some need others first: it is a tree');
let {w, a, p} = own(); const s1 = science(w, a); p.levels.lab = 2;
ok(s1 > 0 && science(w, a) > s1 * 1.5, `people research a little, labs much more (${s1.toFixed(2)} to ${science(w, a).toFixed(2)} a second)`);
const root = ids.find((i) => !TECH[i].needs.length), leaf = ids.find((i) => TECH[i].needs.length);
step(w, {a: {research: leaf}}); ok(a.studying !== leaf, 'a locked technology cannot be picked');
step(w, {a: {research: root}}); ok(a.studying === root, 'an open one can');
for (let t = 0; t < 600 / DT && !a.tech.includes(root); t++) step(w, {});
ok(a.tech.includes(root), `and is learned (${TECH[root].name} after ${w.t.toFixed(0)} s)`);
({w, a} = own()); w.worlds[0].owner = null; for (let t = 0; t < 30 / DT; t++) step(w, {a: {research: root}});
ok(!a.tech.includes(root), 'with no world there is no research');
// every technology changes a number you can measure
const snap = (tech) => { const {w, a, p} = own(); a.tech = tech; p.tech = tech; step(w, {}); p.pop = 3; return JSON.stringify([stats(a), magnet(a), maxPop(p), +industry(p).toFixed(3), price(p)]); };
for (const i of ids) ok(snap([i]) !== snap([]), `${TECH[i].name}: ${TECH[i].about}`);
process.exit(bad ? 1 : 0);
