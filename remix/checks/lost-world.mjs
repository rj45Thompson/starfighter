// you are told when a world is being claimed from you, and who took it
import {newWorld, addShip, step, alerts, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3), a = addShip(w, 'a'), b = addShip(w, 'b'); b.name = 'BOT Vesk'; w.rocks = []; w.refill = 1e9;
const p = w.worlds[0]; p.owner = 'a'; p.pop = 1; a.x = p.x + 800;
ok(typeof alerts === 'function' && alerts(w, 'a').length === 0, 'quiet while nobody presses');
const visit = (n) => { b.x = p.x; b.y = p.y; b.vx = b.vy = 0; b.bar = n; const got = []; for (let t = 0; t < 2 / DT; t++) { step(w, {}); got.push(...w.events); } return got; };
visit(6);
const now = alerts(w, 'a').join(' | ');
ok(/BOT Vesk/.test(now) && now.includes(p.name) && /\d+\/\d+/.test(now), 'a claim on your world is shown: ' + now);
ok(alerts(w, 'b').length === 0, 'only to the one losing it');
let lost = null; for (let k = 0; k < 6 && !lost; k++) lost = visit(9).find((e) => e.k === 'lost');
ok(lost && lost.by === 'a' && lost.text === `BOT Vesk took ${p.name}`, 'a capture says who took what: ' + (lost && lost.text));
process.exit(bad ? 1 : 0);
