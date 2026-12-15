// RJ's open question, default chosen: someone who joins the public arena when the match is well along gets a fresh match; an early match is joined as it is
import {createArena} from '../server/arena.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const make = (opts) => {
  const ar = createArena({bots: 2, seed: 40, late: true, ...opts}); let now = 0; ar.tick(0);
  const run = (s) => { for (let i = 0; i < s * 20; i++) ar.tick(now += .05); };
  const join = () => {
    const p = {msgs: []};
    p.h = ar.join((t) => { const m = JSON.parse(t); if (m.id) { p.id = m.id; p.fresh = !!m.fresh; } else p.w = m.w; });
    run(.2); return p;
  };
  return {ar, run, join};
};
let {ar, run, join} = make();
const a = join();
ar.world().t = 60; const b = join();
ok(b.w.seed === a.w.seed && !b.fresh, 'a minute in, a captain drops straight into the match');
ar.world().t = 200; const c = join();
ok(c.w.seed !== a.w.seed, 'past three minutes, a captain gets another match');
ok(c.w.t < 5 && c.fresh, 'it has only just begun, and they are told so');
ok(!c.w.ships.some((s) => s.id === a.id) && !a.w.ships.some((s) => s.id === c.id), 'neither match has the other one\'s ships');
const d = join();
ok(d.w.seed === c.w.seed, 'the next one along joins that fresh match, not a third');
run(1);
ok(a.w.t > 200 && c.w.t < 15, 'both matches run on, each on its own clock');
ar.world().winner = 'bot1'; run(16);
ok(a.w.seed === c.w.seed && a.w.ships.some((s) => s.id === c.id), 'when the older match ends its captains move over to the fresh one');
ok(ar.size() === 4, 'nobody was lost on the way');
for (const p of [a, b, c, d]) p.h.leave();
ok(ar.size() === 0, 'and all can leave');

({ar, run, join} = make());
const e = join(); ar.world().lead = {id: 'bot1', left: 90}; 
for (const p of ar.world().worlds.filter((q) => !q.home).slice(0, 4)) Object.assign(p, {owner: 'bot1', pop: 3});
const f = join();
ok(f.w.seed !== e.w.seed, 'with a win countdown running, a captain gets another match however young it is');
f.h.leave(); run(1);
ok(e.w.seed === ar.world().seed, 'the fresh match emptying does not disturb the old one');

({ar, run, join} = make());
ar.world().t = 500; const lone = join();
ok(lone.w.t < 5 && !lone.fresh, 'an arena left running with nobody in it is dealt again for the first captain');

({ar, run, join} = make({late: false}));
const g1 = join(); ar.world().t = 400; const g2 = join();
ok(g1.w.seed === g2.w.seed, 'a private room is for friends: a late friend still joins it');
process.exit(bad ? 1 : 0);
