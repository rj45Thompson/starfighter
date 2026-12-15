// rocks have toughness, so heavier guns mine faster: each refit mines at least as fast as the maxed ship it replaced
import {newWorld, addShip, step, CLASSES, STATS, cap, refill, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
function mine(cls, max, only) {
  const w = newWorld(3), s = addShip(w, 'a'); w.refill = 1e9; w.worlds = []; s.cls = cls;
  if (max) for (const k of STATS) s.stat[k] = cap(s); if (only) s.stat[only] = cap(s); refill(s);
  // one boulder too tough to break: how much of it wears away in a minute of holding the trigger
  w.rocks = [{x: s.x + 150, y: s.y, r: 40, vx: 0, vy: 0, hp: 1e9}];
  for (let t = 0; t < 60 / DT; t++) step(w, {a: {fire: 1}});
  return Math.round(1e9 - w.rocks[0].hp);
}
const w = newWorld(3), s = addShip(w, 'a'); w.refill = 1e9; w.rocks = [{x: s.x + 100, y: s.y, r: 40, vx: 0, vy: 0}];
for (let t = 0; t < 30; t++) step(w, {a: {fire: t < 2}});
ok(w.rocks.length === 1 && w.rocks[0].hp > 0, `one small bolt only wears a big rock down (toughness left ${w.rocks[0].hp})`);
ok(mine('cinder', false, 'damage') > mine('cinder', false), `the Damage stat mines faster (${mine('cinder', false)} to ${mine('cinder', false, 'damage')} a minute)`);
for (const [id, k] of Object.entries(CLASSES)) for (const n of k.next) { const a = mine(id, true), b = mine(n, false); ok(b >= a, `a fresh ${CLASSES[n].name} mines ${b} a minute, the maxed ${k.name} ${a}`); }
process.exit(bad ? 1 : 0);
