// which captain settles early (the rest arm first) changes from match to match: bot 3 was the only one every time, so
// the same captain won and the other three were passive scenery (24 bot-only matches: 12 wins for bot 3, 10 for the always-settling bot 'p', 2 for the rest)
import {newWorld, addBot, settler} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const who = new Set(), counts = [0, 0, 0, 0];
for (let seed = 1; seed <= 30; seed++) { const w = newWorld(seed); for (let i = 0; i < 4; i++) addBot(w); const e = w.ships.filter((s) => settler(w, s)); who.add(e.map((s) => s.id).join()); w.ships.forEach((s, i) => { if (settler(w, s)) counts[i]++; }); }
ok(who.size >= 3, 'different captains settle early in different matches: ' + [...who].join(' | '));
ok(counts.every((c) => c >= 6 && c <= 16), 'each of four captains settles early in 6-16 of 30 matches: ' + counts);
process.exit(bad ? 1 : 0);
