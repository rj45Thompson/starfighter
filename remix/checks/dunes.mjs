// The desert world's rules, without a browser: node checks/dunes.mjs
import * as S from '../sim.js'; import {rules} from '../worms.js';
const bad = [], ok = (v, m) => { console.log((v ? 'ok   ' : 'FAIL ') + m); if (!v) bad.push(m); };
S.RULES.dunes = rules(S); const minTell = {}, kinds = new Set(), states = new Set(); let mined = 0, hits = 0, aimed = 0, throat = 0, bells = 0; const moods = new Set();
for (let seed = 1; seed <= 4; seed++) {
  const w = S.newWorld(seed); w.world = 'dunes'; S.RULES.dunes.setup(w); const me = S.addShip(w, 'p'); const seen = new Set();
  for (let i = 0; i < 150 / S.DT; i++) {
    const up = (w.worms || []).flatMap((q) => q.st === 'up' ? q.parts.filter((p) => !p.dead) : []), near = (up.length ? up : w.rocks.filter((o) => !o.spire && !o.worm)).reduce((a, o) => !a || S.dist(o, me) < S.dist(a, me) ? o : a, null);
    const [dx, dy] = near ? S.delta(me.x, me.y, near.x, near.y) : [1, 0], d = Math.hypot(dx, dy) || 1, far = d > (near?.r || 0) + 90; let go = far ? {x: dx / d, y: dy / d} : {x: 0, y: 0};
    for (const t of w.tells || []) if (S.dist(t, me) < t.r + 40) { const [ex, ey] = S.delta(t.x, t.y, me.x, me.y), e = Math.hypot(ex, ey) || 1; go = {x: ex / e, y: ey / e}; if (w.t - t.t0 < .3) go = {x: 0, y: 0}; }   // a player who needs .3 s to see it
    const before = [...w.tells]; S.step(w, {p: {bell: i % 1800 === 600, drive: go, aim: Math.atan2(dy, dx), laser: !far}});
    for (const t of w.tells || []) if (!seen.has(t)) { seen.add(t); kinds.add(t.k); minTell[t.k] = Math.min(minTell[t.k] ?? 9, t.at - t.t0); }
    for (const q of w.worms || []) states.add(q.st); for (const t of before) if (t.hit) { aimed++; if (t.hit.includes('p')) hits++; } for (const e of w.events) { if (e.k === 'throat') throat++; if (e.k === 'bellhit' || e.k === 'belldown') bells++; } for (const q of w.worms) moods.add(q.mood); if (!Number.isFinite(me.x + me.y)) bad.push('NaN');
  }
  mined += (w.worms || []).reduce((n, q) => n + q.parts.filter((p) => p.dead).length, 0);
}
console.log({minTell, states: [...states], mined, strikes: aimed, hits, throat, bells, moods: [...moods]});
ok(Object.values(minTell).length >= 2 && Math.min(...Object.values(minTell)) >= .7, 'every strike is shown at least .7 s before it lands'); ok(states.has('travel') && states.has('up'), 'a worm travels and comes up'); ok(hits < aimed * .15, 'a player who reacts after .3 s gets clear of most strikes'); ok(throat > 0, 'the open mouth can be hit'); ok(bells > 0, 'a worm goes for the bell'); ok(moods.size === 3, 'three tempers turn up');
{ const w = S.newWorld(3); w.world = 'dunes'; S.RULES.dunes.setup(w); const me = S.addShip(w, 'p'), q = S.RULES.dunes.spawn(w, me, 'grub'); let t = 0; while (w.worms.includes(q) && t++ < 90 / S.DT) { me.hp = 60; if (q.st === 'up' && q.parts[5].in) for (const k of [4, 5]) if (q.parts[k].in) w.rocks.splice(w.rocks.indexOf(q.parts[k]), 1); S.step(w, {p: {}}); } ok(!w.worms.includes(q), 'a grub that lost its plates and ran does not keep the next worm away'); }
{ let still = 0; for (const seed of [5, 6, 7]) { const w = S.newWorld(seed), at = {}; w.gentle = w.rts = w.raids = true; w.world = 'dunes'; S.RULES.dunes.setup(w); S.addShip(w, 'p'); S.addBot(w); S.addBot(w); for (let i = 0; i < 300 / S.DT; i++) { S.step(w, {p: {}}); for (const s of w.ships) if (s.bot) { const a = at[s.id] ||= {x: s.x, y: s.y, t: w.t}; if (s.hp <= 0 || S.dist(a, s) > 12) Object.assign(a, {x: s.x, y: s.y, t: w.t}); else if (w.t - a.t > 20) { still++; a.t = 1e9; } } } } ok(!still, 'no rival stands still beside a stone spire'); }
{ const w = S.newWorld(2); w.rts = w.gentle = w.raids = true; w.world = 'dunes'; S.RULES.dunes.setup(w); const me = S.addShip(w, 'p'); me.bar = 199; for (let i = 0; i < 90; i++) { w.gems.push({x: me.x + 30, y: me.y, vx: 0, vy: 0, life: 60, n: 5}); S.step(w, {p: {}}); } ok(me.bar >= 200 && me.bar < 206, 'the tray is full at 200 and the rest stays on the sand: ' + me.bar); }
{ const w = S.newWorld(2); w.rts = w.gentle = w.raids = true; w.world = 'dunes'; S.RULES.dunes.setup(w); const me = S.addShip(w, 'p'), o = w.rocks.find((r) => !r.spire && r.r > 20); me.x = o.x - o.r - 40; me.y = o.y; me.hull = 0; w.wormAt = 1e9; const a = me.hp + me.shield; for (let i = 0; i < 120; i++) S.step(w, {p: {drive: {x: 1, y: 0}}}); ok(me.hp + me.shield >= a - .01, 'leaning on a stone costs nothing'); }
const s1 = S.newWorld(5); ok(!s1.worms && !s1.tells, 'the space world has no worms'); process.exit(bad.length ? 1 : 0);
