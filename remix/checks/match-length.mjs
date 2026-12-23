// RJ played on a phone: "as soon as I started figuring out the game, the match ended". A new player's match is long enough to learn in:
// nothing can end it before minute 14 (no countdown starts before minute 10, a rival's hold takes 4 minutes, the last-standing 3), a solo match has no time limit,
// a shared one 35 minutes with the clock shown in its last five, and KEEP PLAYING turns the countdowns off.
import {play} from '../tools/playthrough.mjs';
import {newWorld, addShip, addBot, step, MOST, HOLD, HOLD_RIVAL, LAST, LAST_RIVAL, GATE, LIMIT, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
ok(GATE >= 600 && HOLD_RIVAL >= 240 && LAST_RIVAL >= 180 && HOLD === 120 && LAST === 60 && LIMIT === 35 * 60, `gate ${GATE} s, rival hold ${HOLD_RIVAL} s, rival last ${LAST_RIVAL} s, your hold ${HOLD} s, shared limit ${LIMIT / 60} min`);
// 1 a slow, learning player over 20 seeds: nothing ends before minute 14
let st = 7; const rng = () => (st = (st * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
const ends = []; for (let k = 1; k <= 20; k++) { const r = play('solo', k, rng); ends.push(r); }
const early = ends.filter((r) => !r.won && r.end < 14 * 60 - 1), earlyWin = ends.filter((r) => r.won && r.end < 12 * 60 - 1);   // a player's own hold needs 2 minutes after minute 10, so a win can come at 12; a loss never before 14
console.log('ends (min):', ends.map((r) => `${(r.end / 60).toFixed(1)}${r.won ? 'W' : ''}${r.why ? ':' + r.why : ''}`).join(' '));
ok(!early.length && !earlyWin.length, `20 seeds with a slow player: no loss before minute 14, no win before minute 12 (earliest ${(Math.min(...ends.map((r) => r.end)) / 60).toFixed(1)} min; before the change 16 of 20 ended by a hold at 5-14 min)`);
// 2 a rival who holds four worlds from minute 1 starts no countdown before minute 10, then needs 4 minutes
{
  const w = newWorld(5); w.raids = true; const me = addShip(w, 'me'); me.bot = false; const rv = addBot(w); w.rocks = []; w.refill = 1e9; me.safe = rv.safe = 1e9;
  for (const p of w.worlds.slice(0, MOST + 1)) { p.owner = rv.id; p.pop = 1; } w.worlds.forEach((p) => { if (p.home) p.home = false; });
  let started = null; for (let t = 0; t < 16 * 60 / DT && !w.winner; t++) { step(w, {}); if (!started && w.lead) started = w.t; }
  ok(started === null, `solo: no countdown starts while the eight missions are not done (${started === null ? 'none in 16 min' : 'started at ' + (started / 60).toFixed(1) + ' min'})`);
  me.done8 = 1; let t0 = null, end = null; for (let t = 0; t < 10 * 60 / DT && !w.winner; t++) { step(w, {}); if (!t0 && w.lead) t0 = w.t; } end = w.winner ? w.t : null;
  ok(t0 !== null && t0 >= GATE - 1, `with the missions done the countdown starts at ${(t0 / 60).toFixed(1)} min, not before 10`);
  ok(end !== null && end - t0 >= HOLD_RIVAL - 1, `and the rival needs ${(end - t0).toFixed(0)} s to win (at least ${HOLD_RIVAL})`);
}
// 3 KEEP PLAYING: with w.keep no countdown runs
{
  const w = newWorld(6); w.raids = true; const me = addShip(w, 'me'); me.bot = false; me.done8 = 1; w.keep = 1; w.rocks = []; w.refill = 1e9; me.safe = 1e9;
  for (const p of w.worlds.slice(0, MOST + 1)) { p.owner = me.id; p.pop = 1; }
  for (let t = 0; t < 14 * 60 / DT; t++) step(w, {});
  ok(!w.winner && !w.lead, 'after KEEP PLAYING nothing counts down and nobody wins, however many worlds you hold');
}
// 4 a solo match has no time limit
{ const w = newWorld(7); w.raids = true; const me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; w.rocks = []; w.refill = 1e9; w.t = LIMIT + 5; step(w, {}); ok(!w.winner, 'solo: past the old time limit nobody has won'); }
process.exit(bad ? 1 : 0);
