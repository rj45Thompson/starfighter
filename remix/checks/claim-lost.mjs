// someone else claiming a world you were paying for tells you what you lost
import {newWorld, addShip, step, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3), a = addShip(w, 'a'), b = addShip(w, 'b'); b.name = 'BOT Vesk'; w.rocks = []; w.refill = 1e9; a.safe = b.safe = 1e9;
const p = w.worlds[0]; p.claim.a = 7; (p.paid ||= {}).a = 0; a.x = p.x + 800; b.x = p.x; b.y = p.y; b.bar = 10; b.points = 3;
const got = [];
for (let t = 0; t < 12 / DT && p.owner !== 'b'; t++) { step(w, {}); got.push(...w.events); }
ok(p.owner === 'b', 'the other captain claims it');
const lost = got.filter((e) => e.k === 'lost');
ok(lost.length === 1 && lost[0].by === 'a' && lost[0].text.includes('BOT Vesk') && lost[0].text.includes(p.name) && /\b7\b/.test(lost[0].text), 'the payer is told: ' + (lost[0]?.text ?? 'nothing'));
process.exit(bad ? 1 : 0);
