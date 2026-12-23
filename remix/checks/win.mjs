// a match can be won: hold most worlds for two minutes, or be the last captain with a world
import {newWorld, addShip, addBot, step, MOST, HOLD, LAST, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const set = () => { const w = Object.assign(newWorld(3), {noHome: true}), a = addShip(w, 'a'), b = addShip(w, 'b'); w.rocks = []; w.refill = 1e9; b.x += 500; w.t = 600; return {w, a, b}; };   // a countdown may start from minute 10
const give = (w, s, n, from = 0) => { for (const p of w.worlds.slice(from, from + n)) { p.owner = s.id; p.pop = 1; } s.founded = true; };
const run = (w, sec) => { for (let t = 0; t < Math.round(sec / DT); t++) step(w, {}); };
ok(MOST === 4 && HOLD === 120, `most worlds is ${MOST} of 7, held ${HOLD} s`);
let {w, a, b} = set(); give(w, a, 4); give(w, b, 1, 4); run(w, 100); ok(!w.winner && w.lead?.id === 'a' && Math.abs(w.lead.left - 20) < 1, `the clock runs (${w.lead && w.lead.left.toFixed(0)} s left)`);
w.worlds[0].owner = 'b'; run(w, 1); ok(!w.lead, 'losing the majority stops it');
w.worlds[0].owner = 'a'; run(w, 60); ok(!w.winner, 'and it starts over'); run(w, 61); ok(w.winner === 'a' && w.why === 'most', 'two unbroken minutes win');
const t = w.t; run(w, 5); ok(w.t === t, 'a finished match stands still');
({w, a, b} = set()); give(w, a, 1); run(w, 200); ok(!w.winner, 'holding the only claimed world early on wins nothing');
({w, a, b} = set()); give(w, a, 1); give(w, b, 1, 1); run(w, 5); w.worlds[1].owner = 'a'; run(w, LAST - 5); ok(!w.winner, 'a rival with no world has a while to take one back');
run(w, 10); ok(w.winner === 'a' && w.why === 'last', `after ${LAST} s you are the last captain with a world`);
const m = Object.assign(newWorld(9), {noHome: true}); for (let i = 0; i < 4; i++) addBot(m); for (let i = 0; i < 1500 / DT && !m.winner; i++) step(m, {});
ok(!!m.winner && m.why !== 'time' && m.t > 150, `computer captains alone finish a match (${m.winner} by ${m.why} at ${(m.t / 60).toFixed(1)} min)`);
process.exit(bad ? 1 : 0);
