// Who is wrecked again right after coming back, and by what: whole solo matches with the pilot. usage: node tools/spawnkill.mjs [matches] [first seed] [folder of sim.js] [win|calm|idle] [seconds 15]
import {pathToFileURL} from 'node:url'; import path from 'node:path'; import {make} from './pilot.mjs';
export async function count(S, N, first, style = 'win', soon = 15, end = 900, say = () => {}) {
  let r0 = 7; const rnd = () => (r0 = (r0 * 1664525 + 1013904223) >>> 0) / 4294967296, all = {}, quick = {};
  for (let seed = first; seed < first + N; seed++) {
    const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; const me = S.addShip(w, 'me'); S.addBot(w); S.addBot(w); const p = make(S, style, rnd), last = {}, how = {};
    while (!w.winner && !me.out && w.t < end) {
      if (w.t > 240) me.done8 = 1; const i = style === 'idle' ? {} : p.look(w, me); if (i.buy) { S.buy(w, me, i.buy); p.st.plan.buy = null; } const d = w.ships.map((s) => s.deaths), life = w.ships.map((s) => s.hp + s.shield), shots = w.shots; S.step(w, {me: i});
      w.ships.forEach((s, k) => {
        if (s.hp + s.shield < life[k] - .01) { const b = shots.filter((q) => q.life === 0 && q.by !== s.id && S.dist(q, s) < 70).sort((x, y) => S.dist(x, s) - S.dist(y, s))[0]; how[s.id] = b ? !b.auto ? 'gun' : Math.abs(Math.hypot(b.vx, b.vy) - 420) < 5 ? 'tower' : 'guard' : 'rock'; }
        if (s.deaths > d[k]) { const key = (s.bot ? 'rival by ' : 'YOU by ') + how[s.id], gap = w.t - (last[s.id] ?? -99); all[key] = (all[key] || 0) + 1; if (gap < soon) { quick[key] = (quick[key] || 0) + 1; say(`seed ${seed} at ${Math.round(w.t)} s: ${s.name || 'YOU'} again after ${gap.toFixed(1)} s, ${how[s.id]} of ${s.lastBy}`); } last[s.id] = w.t; } });
    } }
  return {all, quick};
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const a = process.argv, S = await import(a[4] && a[4] !== '-' ? pathToFileURL(path.resolve(a[4], 'sim.js')).href : '../sim.js'); console.log(JSON.stringify(await count(S, +a[2] || 6, +a[3] || 1, a[5] || 'win', +a[6] || 15, 900, console.log))); }
