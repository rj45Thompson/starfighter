// RJ: "a laser that digs into the asteroid, like carving a cave": a held beam bites craters out of a rock, the rock shrinks, gems pop out and fly to the ship
import {newWorld, addShip, step, dist, hold, LASER, DT, controls} from '../sim.js';
import {clean} from '../server/arena.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const scene = () => { const w = Object.assign(newWorld(3), {noHome: true}), s = addShip(w, 'a'), t = addShip(w, 'b'); w.rocks = []; w.refill = 1e9; w.worlds = []; w.gems = [];
  s.x = 1000; s.y = 1000; s.a = 0; s.vx = s.vy = 0; s.safe = 0; t.x = 1800; t.y = 1800; const o = {x: 1150, y: 1000, r: 40, vx: 0, vy: 0}; w.rocks.push(o); return {w, s, t, o}; };
const run = (w, i, sec) => { for (let k = 0; k < sec / DT; k++) step(w, i); };
{
  const {w, s, o} = scene(); const e0 = s.energy; run(w, {a: {laser: 1}}, 1.2);
  ok(o.holes && o.holes.length >= 2 && o.bites >= 2, `a second of beam bites craters into the rock (${o.holes?.length} craters)`);
  ok(o.r < 40 && o.r >= LASER.least, `and the rock is cut smaller (radius ${o.r.toFixed(1)} from 40)`);
  ok(o.holes.every((h) => Math.hypot(h.x, h.y) < 45), 'every crater is on the rock');
  ok(s.beam && s.beam.hit && Math.abs(s.beam.len - 110) < 16, `the beam stops at the rock face (length ${s.beam?.len.toFixed(0)}, face at 110)`);
  ok(e0 - s.energy > 8, `it costs energy (${(e0 - s.energy).toFixed(1)} used)`);
  ok(w.gems.length >= 1 || s.bar >= 1, 'gems pop out while it is cut');
}
{
  const {w, s, o} = scene(); let t = 0; const r0 = o.r; for (; t < 8 && w.rocks.includes(o); t += DT) step(w, {a: {laser: 1}});
  const carried = () => s.bar + s.points * hold(s);
  run(w, {a: {}}, 3);
  ok(!w.rocks.includes(o) && t < 6, `the rock is carved right through in ${t.toFixed(1)} s`);
  ok(w.rocks.length === 0, 'it crumbles: no halves are left to chase');
  ok(carried() >= Math.ceil(r0 / 14), `the gems reach the ship: ${carried()} aboard (a bolt-cracked rock of this size gives ${Math.ceil(r0 / 14)})`);
}
{ // no energy, no beam; the beam is for rock, not for captains
  const {w, s, t, o} = scene(); s.energy = 0; run(w, {a: {laser: 1}}, .1);
  ok(!o.holes && !s.beam, 'with no energy there is no beam');
  const q = scene(); q.t.x = 1070; q.t.y = 1000; q.t.safe = 0; const hp = q.t.hp + q.t.shield; run(q.w, {a: {laser: 1}}, 1);
  ok(q.t.hp + q.t.shield === hp, 'it does not hurt a ship in the way');
}
ok(controls({keys: {KeyE: 1}}).laser === 1 && controls({laser: true}).laser === 1 && controls({}).laser === 0, 'E, Shift or the LASER button hold the beam');
ok(clean({laser: 1}).laser === 1 && clean({laser: 'yes'}).laser === 1 && clean({}).laser === 0, 'the shared arena passes the beam through');
process.exit(bad ? 1 : 0);
