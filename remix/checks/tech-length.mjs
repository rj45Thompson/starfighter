// research and building last: one world with no Lab needs 15 minutes for the whole tree
import {newWorld, addShip, step, TECH, BUILDS, MAX_LEVEL, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
function run(lab) {
  const w = Object.assign(newWorld(3), {noHome: true}), a = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; const p = w.worlds[0]; p.owner = 'a'; p.pop = 1; p.levels.lab = lab;
  let tree = null, built = null;
  while (w.t < 60 * 60 && (!tree || !built)) {
    if (!lab) { p.levels.lab = 0; if (p.build === 'lab') p.build = Object.keys(BUILDS).find((k) => k !== 'lab' && !(p.levels[k] >= MAX_LEVEL)) || 'foundry'; }
    step(w, {}); w.winner = null; // the economy is measured past the match's own time limit
    if (!tree && a.tech.length === Object.keys(TECH).length) tree = w.t / 60;
    if (!built && Object.keys(BUILDS).every((k) => k === 'lab' || p.levels[k] >= MAX_LEVEL)) built = w.t / 60;
  }
  return {tree, built};
}
const bare = run(0), labs = run(MAX_LEVEL);
ok(bare.tree >= 15, `one world, no Lab: the whole tree takes ${bare.tree?.toFixed(1)} minutes`);
ok(labs.tree > 0 && labs.tree < bare.tree * .6, `full Labs shorten it (${labs.tree?.toFixed(1)} minutes)`);
ok(bare.built >= 12, `one world takes ${bare.built?.toFixed(1)} minutes to build out`);
process.exit(bad ? 1 : 0);
