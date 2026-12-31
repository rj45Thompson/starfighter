// a bolt that strikes the visible nose or tail of a hull hits it
// The half lengths are the opaque ends of the sprites in art/pc, in world units; the hit circle alone stopped well short.
import {newWorld, addShip, step, stats, CLASSES} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const HALF = {cinder: 16.5, kite: 24, maul: 27.9, heron: 32.1, bastion: 37.9, mole: 26.9, needle: 28.9, blunder: 26.9, hornet: 29.9, disco: 25.9, rail: 35.9, crab: 31.9};
// a slow bolt flying across the hull, `ahead` units along the heading and coming in from the side
function struck(cls, heading, ahead, side = 30) {
  const w = newWorld(3), s = addShip(w, 'a'); w.rocks.length = 0; w.worlds.length = 0;
  Object.assign(s, {cls, a: heading, safe: 0, x: 600, y: 600}); s.shield = stats(s).shieldMax; s.hp = stats(s).hullMax;
  const c = Math.cos(heading), n = Math.sin(heading);
  w.shots.push({x: 600 + c * ahead - n * side, y: 600 + n * ahead + c * side, vx: n * 120, vy: -c * 120, life: .5, dmg: 5, ore: 5, by: 'other'});
  const before = s.shield;
  for (let i = 0; i < 30; i++) step(w, {});
  return s.shield < before || s.hp < stats(s).hullMax;
}
for (const cls of Object.keys(CLASSES)) {
  const h = HALF[cls], r = CLASSES[cls].r, turns = [0, 1.1, 2.7, -2];
  ok(turns.every((a) => struck(cls, a, h - 1) && struck(cls, a, 1 - h)), `${cls}: a bolt across the nose or tail (${h} out) hits`);
  ok(turns.every((a) => !struck(cls, a, h + 9) && !struck(cls, a, -h - 9)), `${cls}: one that passes well beyond it does not`);
  // and sideways it is no wider than before
  const beside = (d) => { const w = newWorld(3), s = addShip(w, 'a'); w.rocks.length = 0; Object.assign(s, {cls, a: 0, safe: 0, x: 600, y: 600}); w.shots.push({x: 600, y: 600 + d, vx: 1, vy: 0, life: .02, dmg: 5, ore: 5, by: 'o'}); step(w, {}); return s.shield < stats({...s, cls}).shieldMax && s.calm === 0; };
  ok(beside(r + 2) && !beside(r + 5), `${cls}: from the side it is as wide as it was (${r})`);
}
process.exit(bad ? 1 : 0);
