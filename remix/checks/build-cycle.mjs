// tapping a world card visits every project that is still unfinished
import {newWorld, addShip, step, nextBuild, BUILDS, MAX_LEVEL} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3); addShip(w, 'a'); w.rocks = []; const p = w.worlds[0]; p.owner = 'a'; p.pop = 1; p.levels.battery = MAX_LEVEL;
const seen = new Set();
for (let i = 0; i < 8; i++) { const order = nextBuild(p); step(w, {a: {build: order}}); seen.add(p.build); step(w, {a: {}}); }
const open = Object.keys(BUILDS).filter((k) => k !== 'battery');
ok(open.every((k) => seen.has(k)) && !seen.has('battery'), 'with the battery finished, taps reach ' + [...seen].join(', '));
for (const k of Object.keys(BUILDS)) p.levels[k] = MAX_LEVEL;
ok(typeof nextBuild(p) === 'string', 'a fully built world still answers a tap');
process.exit(bad ? 1 : 0);
