// late game: a second captain reaching four worlds does not take over, or reset, the leader's countdown
import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const w = S.newWorld(3); w.noHome = true; S.addShip(w, 'a'); S.addShip(w, 'b'); w.rocks = []; w.refill = 1e9; w.t = 600;
w.worlds.push({...w.worlds[0], id: 'w7', name: 'Couch', claim: {}, levels: {}});
for (const s of w.ships) { s.x = s.y = -9999; s.safe = 999; }
w.worlds.forEach((p, i) => { p.owner = i >= 4 ? 'a' : null; });
for (let t = 0; t < 100; t += .1) S.step(w, {}, .1);
ok(w.lead?.id === 'a' && w.lead.left < 25, `a leads with ${w.lead?.left.toFixed(0)} s to go`);
const before = w.lead.left;
for (const p of w.worlds.slice(0, 4)) p.owner = 'b';
S.step(w, {}, .1);
ok(w.lead?.id === 'a', `still a's countdown (it is ${w.lead?.id}'s)`);
ok(w.lead && w.lead.left < before, `and not reset (${w.lead?.left.toFixed(0)} s left)`);
w.worlds[7].owner = null; S.step(w, {}, .1);
ok(w.lead?.id === 'b', 'when the leader drops under four, the other captain leads');
process.exit(bad ? 1 : 0);
