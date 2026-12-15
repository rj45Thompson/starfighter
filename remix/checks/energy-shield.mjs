// shots cost energy that refills; a shield takes hits before the hull and refills after a delay
import {newWorld, addShip, step, hurt, stats, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const lone = () => { const w = newWorld(3), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; s.safe = 0; return [w, s]; };
const run = (w, sec, i = {}) => { for (let t = 0; t < Math.round(sec / DT); t++) step(w, i); };
let [w, s] = lone(); const m = stats(s);
ok(s.energy === m.energyMax && s.shield === m.shieldMax && s.hp === m.hullMax, 'a new ship is full');
step(w, {a: {fire: 1}});
ok(Math.abs(s.energy - (m.energyMax - m.cost)) < 1, `a shot costs ${m.cost} energy (left ${s.energy.toFixed(1)})`);
const before = s.energy; run(w, .5);
ok(s.energy > before, `energy refills (${before.toFixed(1)} to ${s.energy.toFixed(1)})`);
s.energy = 0; s.cool = 0; w.shots = []; step(w, {a: {fire: 1}});
ok(w.shots.length === 0, 'an empty ship cannot fire');
hurt(w, s, 15);
ok(s.shield === m.shieldMax - 15 && s.hp === m.hullMax, 'the shield takes the hit first');
hurt(w, s, m.shieldMax);
ok(s.shield === 0 && s.hp === m.hullMax - 15, `what is left over reaches the hull (hull ${s.hp})`);
run(w, 2); ok(s.shield === 0, 'no shield refill inside the delay');
run(w, 3); ok(s.shield > 0, `the shield refills after the delay (${s.shield.toFixed(1)})`);
// an enemy bolt hurts, your own does not
[w, s] = lone(); const t = addShip(w, 'b'); t.safe = 0; t.x = s.x + 120; t.y = s.y;
run(w, .6, {a: {fire: 0}}); step(w, {a: {fire: 1}}); run(w, .6);
ok(t.shield < stats(t).shieldMax && s.shield === stats(s).shieldMax, 'a bolt hurts the other captain, not the shooter');
// flying into a rock hurts once and bounces you off
[w, s] = lone(); w.rocks = [{x: s.x + 60, y: s.y, r: 30, vx: 0, vy: 0}]; s.vx = 200;
run(w, .5);
const lost = stats(s).shieldMax - s.shield + stats(s).hullMax - s.hp;
ok(lost > 0 && lost < 30 && s.vx < 0, `ramming a rock costs ${lost.toFixed(1)} and throws you back`);
process.exit(bad ? 1 : 0);
