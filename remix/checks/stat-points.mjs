// a full bar gives one point; a point raises one of six stats; each stat has a cap and a measurable effect
import {newWorld, addShip, step, BAR, STATS, spend, cap, stats} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const lone = () => { const w = newWorld(3), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; return [w, s]; };
let [w, s] = lone();
for (let k = 0; k < BAR; k++) w.gems.push({x: s.x, y: s.y, vx: 0, vy: 0});
step(w, {});
ok(s.points === 1 && s.bar === 0, `a full bar is one point and the bar empties (points ${s.points}, bar ${s.bar})`);
ok(STATS.join() === 'shield,energy,speed,turn,damage,fire', 'the six stats: ' + STATS.join());
ok(spend(w, s, 'speed') && s.points === 0 && s.stat.speed === 1, 'spending raises the stat and takes the point');
ok(!spend(w, s, 'speed'), 'no point, no raise');
s.points = 20; let n = 1; while (spend(w, s, 'speed')) n++;
ok(n === cap(s) && s.stat.speed === cap(s) && s.points === 20 - n + 1, `the cap holds at ${cap(s)}`);
// each stat changes its own number
for (const k of STATS) {
  [w, s] = lone(); const before = stats(s); s.points = 1; spend(w, s, k); const after = stats(s);
  const changed = Object.keys(after).filter((q) => after[q] !== before[q]);
  ok(changed.length >= 1, `${k} raises ${changed.join(', ')}`);
}
// the effect is real in flight: speed, turn, fire rate
const fly = (lv, k, i, n) => { const [w, s] = lone(); s.stat[k] = lv; let shots = 0; const seen = new Set(); for (let t = 0; t < n; t++) { step(w, {a: i}); for (const b of w.shots) if (!seen.has(b)) { seen.add(b); shots++; } } return {s, shots, w}; };
ok(fly(2, 'speed', {thrust: 1}, 60).s.vx > fly(0, 'speed', {thrust: 1}, 60).s.vx * 1.1, 'a faster ship is faster after one second');
ok(fly(2, 'turn', {turn: 1}, 30).s.a > fly(0, 'turn', {turn: 1}, 30).s.a * 1.1, 'a nimbler ship turns further');
ok(fly(2, 'fire', {fire: 1}, 120).shots > fly(0, 'fire', {fire: 1}, 120).shots, 'a quicker gun fires more shots');
// the key press: one point per press, not one per frame
[w, s] = lone(); s.points = 3; for (let t = 0; t < 30; t++) step(w, {a: {spend: 'shield'}});
ok(s.stat.shield === 1 && s.points === 2, `holding the key spends once (level ${s.stat.shield})`);
step(w, {a: {}}); step(w, {a: {spend: 'shield'}}); ok(s.stat.shield === 2, 'a second press spends again');
process.exit(bad ? 1 : 0);
