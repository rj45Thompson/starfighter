// a bought guard ship is SEEN (solo with rent days): it flies straight out of the yard, patrols close to the world, and when repo men come it goes for them, shoots, and comes home
import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const make = (raids) => { const w = S.newWorld(5); w.gentle = w.rts = true; w.raids = raids; const me = S.addShip(w, 'me'); me.delivered = 1; me.bank = 28; const p = S.homeOf(w, me); p.levels.bay = 1; w.rocks = []; w.refill = 1e9; me.x = p.x; me.y = S.wrap(p.y - p.r - 30, S.H); return {w, me, p}; };
const run = (w, t, each = () => {}) => { for (let k = 0; k < t / S.DT; k++) { S.step(w, {}); each(); } };
const {w, me, p} = make(true); w.rent = {n: 1, in: 60, at: null, live: 0, landed: 0};
ok(S.buy(w, me, 'yard') && me.bank === 0, 'the last 28 gems buy a shipyard'); const d = w.drones[0], away = () => S.dist(d, p); let from = away();
run(w, S.GUARD.out - .1); ok(away() > from + 100 && S.dist(d, me) > 150, `it flies straight out, away from you (${Math.round(from)} to ${Math.round(away())} from the middle of the world)`);
let far = 0, turn = 0, last = null; run(w, 3); run(w, 12, () => { far = Math.max(far, away()); const [x, y] = S.delta(p.x, p.y, d.x, d.y), a = Math.atan2(y, x); if (last !== null) turn += Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))); last = a; });
ok(far < p.r + 90 && turn > 6.2, `then it patrols close by (at most ${Math.round(far)} out, ${(turn / 6.28).toFixed(1)} rounds in 12 s)`);
me.safe = 1e9; w.rent.in = .1; let went = 0, shots = 0, near = 1e9, first = 1e9; const seen = new Set();
run(w, 40, () => { if (d.goes) { went = Math.max(went, away()); for (const q of w.drones) if (q.repo) { near = Math.min(near, S.dist(d, q)); } } for (const b of w.shots) if (b.by === 'me' && !seen.has(b)) { seen.add(b); shots++; const q = w.drones.filter((z) => z.repo).map((z) => S.dist(z, p)).sort((a, b) => a - b)[0]; first = Math.min(first, shots === 1 ? q : first); } });
ok(went > p.r + 120 && near < 120 && shots > 3, `rent day: it goes out to them (${Math.round(went)} from the world, as near as ${Math.round(near)}), first shot with them still ${Math.round(first)} away, ${shots} shots`);
ok(!w.drones.some((q) => q.repo) && w.drones.includes(d), 'they are gone, the guard is not'); run(w, 5); ok(!d.goes && away() < p.r + 90, 'and it is back on patrol');
{ const {w, me, p} = make(false); S.buy(w, me, 'yard'); const q = w.drones[0]; ok(q.born === undefined && Math.abs(S.dist(q, p) - p.r) < 1, 'the shared arena (no rent days) keeps its old guard'); }
process.exit(bad ? 1 : 0);
