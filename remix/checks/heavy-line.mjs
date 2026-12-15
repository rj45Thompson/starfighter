// both refit lines can win a fight: scripted duels, both leading their shots and closing to 190, new ships and maxed ones
import {newWorld, addShip, step, refill, wrap, delta, cap, CLASSES, STATS, DT, W, H} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
function pilot(s, foe) {
  const [dx, dy] = delta(s.x, s.y, foe.x, foe.y), d = Math.hypot(dx, dy), t = d / CLASSES[s.cls].guns[0][3];
  const [ax, ay] = delta(s.x, s.y, foe.x + (foe.vx - s.vx) * t, foe.y + (foe.vy - s.vy) * t);
  const off = wrap(Math.atan2(ay, ax) - s.a + Math.PI, 2 * Math.PI) - Math.PI;
  return {aim: Math.atan2(ay, ax), thrust: d > 190 && Math.abs(off) < .9 ? 1 : 0, fire: Math.abs(off) < .14 && d < 460 ? 1 : 0};
}
export function duel(a, b, max, seed) {
  const w = newWorld(seed); w.rocks = []; w.worlds = []; w.refill = 1e9;
  let k = seed * 7919 % 233280; const rnd = () => (k = (k * 9301 + 49297) % 233280) / 233280;
  const ships = [a, b].map((cls, i) => { const s = addShip(w, 'x' + i); s.cls = cls; if (max) for (const n of STATS) s.stat[n] = cap(s); refill(s); s.safe = 0; s.a = rnd() * 6.283; s.x = wrap(W / 2 + (i ? 1 : -1) * (150 + rnd() * 150), W); s.y = wrap(H / 2 + (rnd() - .5) * 300, H); return s; });
  const [p, q] = ships;
  for (let t = 0; t < 60 / DT && p.hp > 0 && q.hp > 0; t++) step(w, {x0: pilot(p, q), x1: pilot(q, p)});
  return p.hp <= 0 && q.hp <= 0 ? .5 : q.hp <= 0 ? 1 : p.hp <= 0 ? 0 : .5;
}
export const share = (a, b, max, n = 60) => { let won = 0; for (let k = 1; k <= n; k++) won += duel(a, b, max, k); return won / n; };
if (process.argv[1].endsWith('heavy-line.mjs')) {
  for (const [a, b] of [['kite', 'maul'], ['heron', 'bastion']]) for (const max of [false, true]) {
    const s = share(a, b, max);
    ok(s >= .3 && s <= .7, `${max ? 'maxed' : 'new'} ${a} wins ${Math.round(s * 100)}% against ${b}`);
  }
  process.exit(bad ? 1 : 0);
}
