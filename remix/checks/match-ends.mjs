// every shared match reaches a result within 35 minutes: at the limit, the most worlds win (then wrecks, then gems held)
import {newWorld, addBot, addShip, step, LIMIT, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
ok(LIMIT === 35 * 60, 'the limit of a shared match is 35 minutes');
{
  const w = newWorld(3), a = addShip(w, 'a'), b = addShip(w, 'b'); w.rocks = []; w.refill = 1e9; a.safe = b.safe = 1e9; b.x += 500;
  const own = (p, s) => Object.assign(p, {owner: s.id, pop: 1}); own(w.worlds[0], a); own(w.worlds[1], b); own(w.worlds[2], b); w.t = LIMIT - DT / 2; step(w, {});
  ok(w.winner === 'b' && w.why === 'time', `time up: ${w.winner} by ${w.why}, two worlds against one`);
}
{
  const w = newWorld(3), a = addShip(w, 'a'), b = addShip(w, 'b'); w.rocks = []; w.refill = 1e9; a.safe = b.safe = 1e9; b.x += 500; a.kills = 3; w.t = LIMIT - DT / 2; step(w, {});
  ok(w.winner === 'a', `nobody holds a world: the most wrecks win (${w.winner})`);
}
const late = [];
const N = process.argv.includes('quick') ? 1 : 24;   // quick: the same rules on fewer maps, for publishing
for (let seed = 1; seed <= N; seed++) { const w = newWorld(seed); for (let i = 0; i < 5; i++) addBot(w); while (!w.winner && w.t < LIMIT + 60) step(w, {}); if (!w.winner) late.push(seed); }
ok(!late.length, `${N} bot matches all have a winner (none for seeds ${late.join(', ') || '-'})`);
process.exit(bad ? 1 : 0);
