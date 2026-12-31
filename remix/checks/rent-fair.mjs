// rent day is fair to a beginner who mines and never buys: the bank pays by itself, a home is never lost without two notices, and a lost home can be won back from the bank
import * as S from '../sim.js'; import {human} from '../tools/playthrough.mjs';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
let seedState = 7; const rng = () => (seedState = (seedState * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
const mine = (w) => w.worlds.some((p) => p.owner === w.me.id);
{ // scripted beginners, the first 6 minutes, nothing ever bought
  let lost = [], unwarned = 0, paid = 0, told = 0, due = 0;
  for (const seed of [1, 5, 7, 9, 3]) {
    const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; S.addBot(w); S.addBot(w); let k = 20; while (S.settler(w, {id: 'bot' + k})) k++; const me = w.me = S.addShip(w, 'bot' + k); me.bot = false; const st = {cmd: {}, next: 0, err: 0, rng}; let warn = [];
    while (w.t < 360 && !me.out && mine(w)) { const o = human(w, me, st); for (const b of ['spend', 'evolve', 'build', 'make']) delete o[b]; S.step(w, {[me.id]: o});
      for (const e of w.events) if (e.by === me.id) { if (e.k === 'due') warn.push(e.text); if (e.k === 'paid') paid++; if (e.k === 'raid') { due++; if (warn.length >= 2) told++; warn = []; } } }
    if (!mine(w)) lost.push(`seed ${seed} at ${Math.round(w.t)} s with ${me.bank || 0} gems in the bank`); }
  ok(!lost.length, `a beginner who only mines keeps the home for 6 minutes (lost: ${lost.join(', ') || 'none'})`);
  ok(due && told === due, `each rent day was announced twice before the ships came (${told} of ${due})`); ok(paid > 0, `the bank paid by itself (${paid} times)`);
}
const quiet = (bank) => { const w = S.newWorld(5); w.gentle = w.rts = w.raids = true; const me = w.me = S.addShip(w, 'me'); me.bot = false; me.delivered = 1; me.brought = 1e4; w.keep = 1; me.bank = bank; w.rocks = []; w.refill = 1e9; me.scrapDone = 1; w.seen = []; return w; };
const run = (w, secs, until = () => false) => { for (let k = 0; k < secs * 60 && !until(); k++) { const me = w.me; me.safe = 1e9; me.hp = 60; w.gems = []; S.step(w, {}); w.rocks = []; w.seen.push(...w.events.map((e) => ({...e, t: w.t}))); } };
{ const w = quiet(135), me = w.me, home = S.homeOf(w, me); run(w, 100); const v = S.wave(1);
  ok(me.bank === 135 - S.rentDue(1) && home.pop >= 2, `135 in the bank: rent day 1 takes ${S.rentDue(1)} gems and nobody leaves (bank ${me.bank}, people ${home.pop.toFixed(1)})`);
  const said = w.seen.filter((e) => e.k === 'due').map((e) => e.text); ok(said.length === 2 && said.every((t) => /Rent in \d+ s: 20 gems, your bank pays/.test(t)), `told twice, with the sum: ${said.join(' | ')}`); void v; }
{ const w = quiet(0), me = w.me, home = S.homeOf(w, me), ends = () => w.seen.filter((e) => e.k === 'due' && /not paid|Last notice/.test(e.text)).length; home.levels = {};
  run(w, 600, () => !mine(w)); const at = w.t; ok(!mine(w) && ends() >= 2 && at > 360, `an empty bank on every rent day: the home goes at ${Math.round(at)} s, after ${ends()} notices`);
  ok(/bank \d+ more gems or fight/.test(w.seen.find((e) => e.k === 'due')?.text), `the warning says what to do: ${w.seen.find((e) => e.k === 'due')?.text}`);
  const back = S.wayBack(w, me); ok(back?.p === home && back.cost === 20 && back.short === 20, `the way back: ${back?.p.name}, ${back?.cost} gems, ${back?.short} missing`);
  ok(S.wanted(w, me.id)[0]?.p === home, 'the arrow points there'); me.bank = 26; me.x = home.x; me.y = home.y; me.vx = me.vy = 0; run(w, 8, () => mine(w)); run(w, .1);
  ok(S.homeOf(w, me) === home && me.bank === 6, `docked with 26 in the bank: ${home.name} is home again and 20 are paid (bank ${me.bank})`); ok(!S.wayBack(w, me), 'and the hint is over');
  const n = w.seen.length; run(w, 60); ok(mine(w) && !w.seen.slice(n).some((e) => e.k === 'raid'), 'no rent day in the first minute back'); }
process.exit(bad ? 1 : 0);
