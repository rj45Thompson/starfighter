// every ship of a mark has a fair chance against the others of its mark: scripted duels, each captain leading its shots and fighting from the distance its ship likes, fresh ships and maxed ones.
// A digger pays for its mining with fights: it may win less, never next to nothing. Run with --tune to have the hull weights worked out.
import {newWorld, addShip, step, refill, wrap, delta, cap, reach, CLASSES, STATS, DT, W, H} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const turnTo = (x, y, a) => wrap(Math.atan2(y, x) - a + Math.PI, 2 * Math.PI) - Math.PI;
function pilot(s, foe, side) {
  const k = CLASSES[s.cls], [dx, dy] = delta(s.x, s.y, foe.x, foe.y), d = Math.hypot(dx, dy), t = d / k.guns[0][3], keep = k.keep || 190;
  const [ax, ay] = delta(s.x, s.y, foe.x + (foe.vx - s.vx) * t, foe.y + (foe.vy - s.vy) * t), off = turnTo(ax, ay, s.a);
  if (d < keep * .55) { const a = Math.atan2(-dy, -dx) + side * .7; return {aim: a, gun: Math.atan2(ay, ax), thrust: Math.abs(turnTo(Math.cos(a), Math.sin(a), s.a)) < 1 ? 1 : 0, fire: k.guns.length > 6 && d < reach(s.cls) ? 1 : 0}; }   // too close for its gun: it draws away
  return {aim: Math.atan2(ay, ax), thrust: d > keep && Math.abs(off) < .9 ? 1 : 0, fire: (Math.abs(off) < .14 || k.guns.length > 6) && d < reach(s.cls) ? 1 : 0};
}
export function duel(a, b, max, seed) {
  const w = newWorld(seed); w.rocks = []; w.worlds = []; w.giants = []; w.refill = 1e9;
  let k = seed * 7919 % 233280; const rnd = () => (k = (k * 9301 + 49297) % 233280) / 233280;
  const ships = [a, b].map((cls, i) => { const s = addShip(w, 'x' + i); s.cls = cls; if (max) for (const n of STATS) s.stat[n] = cap(s); refill(s); s.safe = 0; s.a = rnd() * 6.283; s.x = wrap(W / 2 + (i ? 1 : -1) * (150 + rnd() * 150), W); s.y = wrap(H / 2 + (rnd() - .5) * 300, H); return s; });
  const [p, q] = ships, e = rnd() < .5 ? 1 : -1;
  for (let t = 0; t < 60 / DT && p.hp > 0 && q.hp > 0; t++) step(w, {x0: pilot(p, q, e), x1: pilot(q, p, -e)});
  return p.hp <= 0 && q.hp <= 0 ? .5 : q.hp <= 0 ? 1 : p.hp <= 0 ? 0 : .5;
}
export const DIGGERS = ['mole', 'crab'], FIRST = ['kite', 'maul', 'heron', 'bastion'];   // the first ships stay as they are: the new ones are weighed against them
export function table(tier, n = 24, from = 0) {
  const ids = Object.keys(CLASSES).filter((c) => CLASSES[c].tier === tier), T = {}; for (const a of ids) T[a] = {};
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { let won = 0; for (let k = 1; k <= n; k++) won += duel(ids[i], ids[j], k % 2 === 0, k + from); T[ids[i]][ids[j]] = won / n; T[ids[j]][ids[i]] = 1 - won / n; }
  const mean = {}; for (const a of ids) { const v = Object.values(T[a]); mean[a] = v.reduce((x, y) => x + y, 0) / v.length; } return {ids, T, mean};
}
const show = ({ids, T, mean}) => { console.log('              ' + ids.map((c) => c.slice(0, 7).padStart(8)).join('')); for (const a of ids) console.log(a.padEnd(9), String(Math.round(mean[a] * 100)).padStart(3) + '%', ids.map((b) => (a === b ? '-' : Math.round(T[a][b] * 100) + '').padStart(8)).join('')); };
if (process.argv[1].endsWith('ship-balance.mjs')) {
  const tune = +(process.argv[process.argv.indexOf('--tune') + 1] || 0);
  if (process.argv.includes('--tune')) { for (const tier of [2, 3]) for (let k = 0; k <= tune; k++) { const r = table(tier); if (k === tune || k === 0) { show(r); console.log(r.ids.map((c) => `${c} hull ${Math.round(CLASSES[c].hull)} gun ${CLASSES[c].guns.map((g) => g[2].toFixed(2)).join('/')}`).join('\n')); } if (k < tune) for (const c of r.ids) if (!FIRST.includes(c)) { const e = r.mean[c] - (DIGGERS.includes(c) ? .4 : .5), f = 1 / (1 + k * .12); CLASSES[c].hull = Math.max(80, Math.min(230, CLASSES[c].hull * Math.exp(-e * .35 * f))); for (const g of CLASSES[c].guns) g[2] *= Math.exp(-e * .5 * f); } } process.exit(0); }
  for (const tier of [2, 3]) { const r = table(tier, 60, 500); show(r); for (const a of r.ids) ok(r.mean[a] >= (DIGGERS.includes(a) ? .25 : .36) && r.mean[a] <= .64, `${CLASSES[a].name} wins ${Math.round(r.mean[a] * 100)}% of its fights in mark ${tier}`); }
  process.exit(bad ? 1 : 0);
}
