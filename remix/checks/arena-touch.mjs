// phone: a stick and a fire button. PC: keys and mouse. Both turn into the same controls, and a newcomer scores within a minute.
import {newWorld, addShip, step, controls, delta, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const lone = () => { const w = newWorld(3), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; return [w, s]; };
const hold = (raw, sec) => { const [w, s] = lone(); s.a = Math.PI / 2; const x0 = s.x, y0 = s.y; for (let t = 0; t < sec / DT; t++) step(w, {a: controls(raw, s)}); return {w, s, moved: Math.hypot(s.x - x0, s.y - y0)}; };
let r = hold({stick: {x: 1, y: 0}}, 1);
ok(Math.abs(r.s.a) < .05 && r.moved > 50, `stick right: the ship swings right and flies (heading ${r.s.a.toFixed(2)}, ${r.moved.toFixed(0)} flown)`);
r = hold({stick: {x: -.3, y: 0}}, 1.5);
ok(Math.abs(Math.cos(r.s.a) + 1) < .02 && r.moved < 1, 'a light touch on the stick only turns');
r = hold({stick: {x: 0, y: 0}, fire: true}, .1);
ok(r.w.shots.length >= 1 && Math.abs(r.s.a - Math.PI / 2) < .01, 'the fire button fires and leaves the heading');
r = hold({mouse: {dx: -100, dy: -100}}, 1);
ok(Math.abs(Math.sin(r.s.a - (-.75 * Math.PI))) < .05 && r.moved < 1, 'the mouse aims');
r = hold({mouse: {dx: 100, dy: 0, left: true, right: true}}, 1);
ok(r.w.shots.length >= 1 && r.moved > 50, 'left button fires, right button thrusts');
r = hold({keys: {KeyD: 1, KeyW: 1, Space: 1}}, .3);
ok(r.s.a > Math.PI / 2 + .5 && r.moved > 5 && r.w.shots.length >= 1, 'keys turn, thrust and fire');
r = hold({keys: {KeyA: 1}, mouse: {dx: 0, dy: 100}}, .3);
ok(r.s.a < Math.PI / 2 - .5, 'a turn key wins over the resting mouse');
for (const [name, raw] of [['thumbs', (dx, dy, go) => { const d = Math.hypot(dx, dy) || 1, push = go ? 1 : .4; return {stick: {x: dx / d * push, y: dy / d * push}, fire: true}; }], ['mouse', (dx, dy, go) => ({mouse: {dx, dy, left: true, right: go}})]]) {
  const w = newWorld(21), s = addShip(w, 'a'); let got = null;
  for (let t = 0; t < 60 / DT && got === null; t++) {
    const to = [...(w.gems.length ? w.gems : w.rocks)].map((o) => delta(s.x, s.y, o.x, o.y)).sort((p, q) => Math.hypot(...p) - Math.hypot(...q))[0];
    step(w, {a: controls(raw(to[0], to[1], w.gems.length > 0 || Math.hypot(...to) > 220), s)}); // push to a gem, or to a far rock if (s.bar) got = w.t;
  }
  ok(got !== null, `with ${name} alone the first gem is in the bar after ${got && got.toFixed(1)} s`);
}
process.exit(bad ? 1 : 0);
