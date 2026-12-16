// fresh eyes: "your home: hover to cash in" never said what cashing in buys; the label names the building the gems go to
import {newWorld, addShip, homeOf, worldNote, BUILDS, MAX_LEVEL} from '../sim.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const w = newWorld(3), p = homeOf(w, addShip(w, 'me'));
for (const k in BUILDS) { p.build = k; const t = worldNote(p, 'me'); ok(t.includes(BUILDS[k].name) && /home/.test(t) && /gems/.test(t) && t.length <= 42, `${k}: ${t}`); }
for (const k in BUILDS) p.levels[k] = MAX_LEVEL;
ok(worldNote(p, 'me') === 'your home: all built', 'finished: ' + worldNote(p, 'me'));
process.exit(bad ? 1 : 0);
