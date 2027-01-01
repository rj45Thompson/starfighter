// RJ played on a phone: "as soon as I started figuring out the game, the match ended". A new player's match is long enough to learn in:
// nothing can end it before minute 14 (no countdown starts before minute 10, a rival's hold takes 4 minutes, the last-standing 3), a solo match has no time limit,
// (12-31: who plays well can win from minute 8, and from minute 14 holding more worlds than anybody else is enough, so a match comes to an end by itself and does not drag on)
// a shared one 35 minutes with the clock shown in its last five, and KEEP PLAYING turns the countdowns off.
import {play} from '../tools/playthrough.mjs';
import {newWorld, addShip, addBot, step, MOST, HOLD, HOLD_RIVAL, LAST, LAST_RIVAL, GATE, LIMIT, SOLO, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
ok(GATE >= 600 && HOLD_RIVAL >= 240 && LAST_RIVAL >= 180 && HOLD === 120 && LAST === 60 && LIMIT === 35 * 60, `gate ${GATE} s, rival hold ${HOLD_RIVAL} s, rival last ${LAST_RIVAL} s, your hold ${HOLD} s, shared limit ${LIMIT / 60} min`);
// 1 a slow, learning player over 20 seeds: nothing ends before minute 14
let st = 7; const rng = () => (st = (st * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
const quick = process.argv.includes('quick'), N = quick ? 1 : 20;   // quick: the same rules on fewer maps, and the staged matches start at minute 9, for publishing
const ends = []; for (let k = 1; k <= N; k++) { const r = play('solo', k, rng); ends.push(r); }
const early = ends.filter((r) => !r.won && r.end < 14 * 60 - .01), earlyWin = ends.filter((r) => r.won && r.end < 8 * 60 - 1);   // a player's own hold needs 90 s after 6:30, so a win can come at 8; a loss never before 14
console.log('ends (min):', ends.map((r) => `${(r.end / 60).toFixed(1)}${r.won ? 'W' : ''}${r.why ? ':' + r.why : ''}`).join(' '));
ok(!early.length && !earlyWin.length, `${N} seeds with a slow player: no loss before minute 14, no win before minute 8 (earliest ${(Math.min(...ends.map((r) => r.end)) / 60).toFixed(1)} min; before the change 16 of 20 ended by a hold at 5-14 min)`);
// 2 a rival who holds four worlds from minute 1 starts no countdown before minute 10, then needs 4 minutes
{
  const w = newWorld(5); w.raids = true; const me = addShip(w, 'me'); me.bot = false; const rv = addBot(w); w.rocks = []; w.refill = 1e9; me.safe = rv.safe = 1e9;
  for (const p of w.worlds.slice(0, MOST + 1)) { p.owner = rv.id; p.pop = 1; } w.worlds.forEach((p) => { if (p.home) p.home = false; });
  let started = null; if (quick) w.t = 540; for (let t = quick ? 540 / DT : 0; t < 13.9 * 60 / DT && !w.winner; t++) { step(w, {}); if (!started && w.lead) started = w.t; }
  ok(started === null, `solo: no countdown starts while the eight missions are not done (${started === null ? 'none before minute 14' : 'started at ' + (started / 60).toFixed(1) + ' min'})`);
  w.t = 9 * 60; me.done8 = 1; let t0 = null, end = null; for (let t = 0; t < 10 * 60 / DT && !w.winner; t++) { step(w, {}); if (!t0 && w.lead) t0 = w.t; } end = w.winner ? w.t : null;
  ok(t0 !== null && t0 >= GATE - 1, `with the missions done the countdown starts at ${(t0 / 60).toFixed(1)} min, not before 10`);
  ok(end !== null && end - t0 >= HOLD_RIVAL - 1 && end >= 14 * 60, `and the rival needs ${(end - t0).toFixed(0)} s to win (at least ${HOLD_RIVAL}), not before the clock shows 14:00 (${end.toFixed(2)} s)`);
}
// 3 KEEP PLAYING: with w.keep no countdown runs
{
  const w = newWorld(6); w.raids = true; const me = addShip(w, 'me'); me.bot = false; me.done8 = 1; w.keep = 1; w.rocks = []; w.refill = 1e9; me.safe = 1e9;
  for (const p of w.worlds.slice(0, MOST + 1)) { p.owner = me.id; p.pop = 1; }
  if (quick) w.t = 540; for (let t = quick ? 540 / DT : 0; t < 14 * 60 / DT; t++) step(w, {});
  ok(!w.winner && !w.lead, 'after KEEP PLAYING nothing counts down and nobody wins, however many worlds you hold');
}
// 4 your own four worlds: a win at minute 8, not sooner
{ const w = newWorld(5); w.raids = true; const me = addShip(w, 'me'); me.bot = false; addBot(w); w.rocks = []; w.refill = 1e9; me.safe = 1e9; for (const p of w.worlds.filter((q) => !q.home).slice(0, MOST)) { p.owner = 'me'; p.pop = 1; }
  while (!w.winner && w.t < 900) { for (const s of w.ships) if (s.bot) s.hp = 0, s.down = 9; step(w, {}); } ok(w.winner === 'me' && w.t >= 479 && w.t < 485, `your four worlds win at ${(w.t / 60).toFixed(1)} min`); }
// 5 from minute 14 more worlds than anybody else is enough: his ends at 18:00 at the earliest, yours after 90 s; as many as you is not more
{ const end = (mine, his, from = SOLO.late - 5) => { const w = newWorld(7); w.raids = true; const me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; const b = addBot(w); w.rocks = []; w.refill = 1e9; w.t = from; w.worlds.filter((p) => !p.home).forEach((p, i) => { p.owner = i < mine ? 'me' : i < mine + his ? b.id : null; p.pop = 1; }); while (!w.winner && w.t < 1500) { b.hp = 0; b.down = 9; step(w, {}); } return [w.winner, w.t / 60]; };
  const a = end(3, 2), b = end(2, 3), c = end(2, 2), d = end(0, 1), e = end(2, 3, 660); ok(a[0] === 'me' && Math.abs(a[1] - 15.5) < .1, `3 to 2 is yours at ${a[1].toFixed(1)}`); ok(b[0] === 'bot1' && b[1] >= 17.9 && b[1] < 18.2, `2 to 3 is his at ${b[1].toFixed(1)}`); ok(c[0] === 'me', 'as many as he has: yours'); ok(d[0] === 'bot1' && d[1] >= 17.9, `none against one: his at ${d[1].toFixed(1)}`); ok(e[1] >= 17.9, 'three worlds start nothing before minute 14'); }
// 6 a solo match has no time limit
{ const w = newWorld(7); w.raids = true; const me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; w.rocks = []; w.refill = 1e9; w.t = LIMIT + 5; step(w, {}); ok(!w.winner, 'solo: past the old time limit nobody has won'); }
process.exit(bad ? 1 : 0);
