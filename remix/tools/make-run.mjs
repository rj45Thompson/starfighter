// plays a real solo match with a scripted beginner who flies the gems home and buys, and saves the world as it stands: the page starts from it with ?test=1&minute=12
// usage: node tools/make-run.mjs [seed] [minutes, comma separated]   writes checks/runs/minute-<n>.json
import {writeFileSync} from 'node:fs'; import * as S from '../sim.js'; import {human} from './playthrough.mjs';
const seed = +process.argv[2] || 3, at = (process.argv[3] || '6,12').split(',').map(Number); let st0 = 7; const rng = () => (st0 = (st0 * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; let k = 20; while (!S.settler(w, {id: 'bot' + k})) k++; const id = 'bot' + k, me = S.addShip(w, id); me.bot = false; S.addBot(w); S.addBot(w);
const WANT = ['bay', 'up:shield', 'up:damage', 'up:energy', 'tower', 'up:speed', 'bot', 'up:shield', 'up:fire', 'up:damage', 'bot'], st = {cmd: {}, next: 0, err: 0, rng}, log = []; let home = false;
while (at.length && w.t < 1500 && !w.winner && !me.out) {
  const p = S.homeOf(w, me); let o = human(w, me, st); for (const b of ['spend', 'evolve', 'build', 'make']) delete o[b];
  if (p) { const [dx, dy] = S.delta(me.x, me.y, p.x, p.y), d = Math.hypot(dx, dy); if (me.bar >= S.hold(me) * .7) home = true; if (!me.bar) home = false;
    if (home && !w.scraps.length) { const vx = dx / d * Math.min(170, d) - me.vx, vy = dy / d * Math.min(170, d) - me.vy, a = Math.atan2(vy, vx); o = {aim: a, thrust: Math.hypot(vx, vy) > 25 && Math.cos(a - me.a) > .7 ? 1 : 0}; }
    if (d < p.r + 60 && WANT.length && S.buy(w, me, WANT[0])) log.push(`${Math.round(w.t)}s ${WANT.shift()}`); }
  S.step(w, {[id]: o});
  if (w.t >= at[0] * 60 && p && me.hp > 0 && !w.scraps.length && !w.rent?.live && (w.rent?.in ?? 99) > 20) { const n = at.shift(); const names = w.ships.map((s) => s.id);
    const text = JSON.stringify({...w, events: [], shots: []}, (key, v) => typeof v === 'number' && key !== 'rs' && key !== 'seed' ? Math.round(v * 100) / 100 : v).replaceAll(`"${id}"`, '"me"');
    writeFileSync(new URL(`../checks/runs/minute-${n}.json`, import.meta.url), text); console.log(`minute ${n}: ${text.length} bytes, bank ${me.bank}, levels ${JSON.stringify(p.levels)}, stat ${JSON.stringify(me.stat)}, worlds ${w.worlds.filter((q) => q.owner === id).length}, ships ${names}, hull ${me.hp | 0}, deaths ${me.deaths}`); }
}
console.log(log.join(', '), '| ended at', Math.round(w.t), 'home', !!S.homeOf(w, me), 'winner', w.winner);
