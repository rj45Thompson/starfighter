// computer captains mine, grow and fight by the same rules as the player, and are marked BOT
import {newWorld, addShip, addBot, botInput, step, stats, DT, CLASSES, STATS} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const play = (seed, sec) => { const w = newWorld(seed); for (let i = 0; i < 4; i++) addBot(w); const best = {}; for (let t = 0; t < sec / DT; t++) { step(w, {}); for (const s of w.ships) best[s.id] = Math.max(best[s.id] || 1, CLASSES[s.cls].tier); } return {w, best}; };
const a = play(9, 240);
ok(a.w.ships.length === 4 && a.w.ships.every((s) => s.bot && /^BOT /.test(s.name)) && new Set(a.w.ships.map((s) => s.name)).size === 4, 'four captains, each with its own name marked BOT: ' + a.w.ships.map((s) => s.name).join(', '));
// a refit inside four minutes depends on the seed's luck, so it is counted over twelve matches, not read from one
const refits = Array.from({length: 12}, (_, i) => Object.values(play(i + 1, 240).best).some((t) => t >= 2)).filter(Boolean).length;
const grew = a.w.ships.filter((s) => a.best[s.id] >= 2 || a.w.worlds.some((p) => p.owner === s.id) || STATS.some((k) => s.stat[k]));
ok(refits >= 7 && grew.length >= 3, `in four minutes they mine and grow (a refit in ${refits} of 12 matches, ${grew.length} with upgrades or worlds)`);
ok(a.w.ships.reduce((n, s) => n + s.deaths, 0) <= 30, `they are not forever wrecking themselves (${a.w.ships.map((s) => s.deaths).join()} deaths)`);
ok(JSON.stringify(a.w) === JSON.stringify(play(9, 240).w), 'the same seed plays the same match');
const w = newWorld(2), me = addShip(w, 'me'), b = addBot(w); w.rocks = []; w.refill = 1e9; w.t = 100;
b.x = me.x + 250; b.y = me.y; b.a = Math.PI / 2; b.safe = me.safe = 0;
const keys = Object.keys(botInput(w, b));
ok(keys.every((k) => ['turn', 'thrust', 'fire', 'spend', 'evolve', 'build', 'rally'].includes(k)), 'a bot only presses the same controls: ' + keys.join());
let lost = false; for (let t = 0; t < 10 / DT; t++) { step(w, {}); if (me.shield < stats(me).shieldMax) { lost = true; break; } }
ok(lost, 'a captain nearby gets shot at');
const e = newWorld(2), p = addShip(e, 'me'), q = addBot(e); e.rocks = []; e.refill = 1e9; q.x = p.x + 250; q.y = p.y; q.a = Math.PI; q.safe = p.safe = 0;
for (let t = 0; t < 20 / DT; t++) step(e, {});
ok(p.shield === stats(p).shieldMax, 'but not in the opening half minute');
process.exit(bad ? 1 : 0);
