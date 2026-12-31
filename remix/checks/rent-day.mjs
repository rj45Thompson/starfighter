// rent day: repo ships come for your home on a clock; shot down they pay, left alone they take the world
import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const make = (raids) => { const w = S.newWorld(5); w.gentle = true; w.raids = raids; const me = S.addShip(w, 'me'); me.delivered = 1; me.brought = 1e4; /* a rich one: the rent has room to grow */ w.rocks = []; w.refill = 1e9; return {w, me, home: S.homeOf(w, me)}; };
const seen = [];
const run = (w, me, secs, each = () => {}) => { for (let k = 0; k < secs * 30; k++) { me.safe = 1e9; me.hp = 999; each(); S.step(w, {me: {}}, 1 / 30); w.rocks = []; seen.push(...w.events); } };
const repo = (w) => w.drones.filter((d) => d.repo);
let {w, me, home} = make(false); run(w, me, 200);
ok(!repo(w).length && !w.rent, 'nothing comes unless the match asks for it');
({w, me, home} = make(true)); run(w, me, 75);
ok(!repo(w).length, 'the first minute and more is yours');
run(w, me, 6);
ok(repo(w).length === 2 && seen.some((e) => e.k === 'raid'), 'then two repo ships come, and you are told');
const d0 = S.dist(repo(w)[0], home); run(w, me, 3);
ok(S.dist(repo(w)[0], home) < d0 - 100, 'they fly at your home world');
w.gems = []; for (const d of repo(w)) d.hp = 0;
S.step(w, {me: {}}, 1 / 30); seen.push(...w.events);
ok(w.gems.length >= 2 * S.RENT.loot, `shot down, they spill gems (${w.gems.length})`);
ok(seen.some((e) => e.k === 'rent'), 'none landed: rent dodged, with a bonus');
ok(!w.rent.live && w.rent.in > S.RENT.every - 2, 'and the clock starts again');
run(w, me, S.RENT.every + 2);
ok(repo(w).length === 3, 'the next wave is bigger');
for (const d of repo(w)) d.hp = 0; run(w, me, S.RENT.every + 3);
ok(repo(w).length === 4 && repo(w).filter((d) => d.big).length === 1, 'the third brings the bailiff');
ok(repo(w).find((d) => d.big).hp > 4 * repo(w).find((d) => !d.big).hp, 'who takes a lot of killing');
({w, me, home} = make(true)); seen.length = 0; home.levels = {}; home.build = 'foundry';
run(w, me, 112);
ok(home.owner === 'me' && seen.some((e) => e.k === 'lost' && /landed/.test(e.text)), 'the first wave ignored: they land and take people, the world holds');
ok(w.rent.notices === 1, 'that is the first notice');
for (let k = 0; k < 6 && home.owner; k++) run(w, me, 60, () => { home.levels = {}; home.pop = Math.min(home.pop, 1.4); });
ok(home.owner === null && seen.some((e) => e.k === 'lost' && /repossessed/.test(e.text)), 'keep ignoring them and the world is repossessed');
ok(seen.some((e) => e.k === 'lost' && /before your next wreck/.test(e.text)), 'and you are told that the next wreck ends it');
{ // a new player meets no bailiff before the first delivery, however long it takes
  const {w, me} = make(true); me.delivered = me.brought = 0; for (let t = 0; t < 400 / S.DT; t++) S.step(w, {});
  ok(!w.drones.some((d) => d.repo) && (!w.rent || w.rent.n === 0), 'no bailiff comes in the first 400 s if nothing has been delivered');
  me.delivered = 1; me.brought = 39; for (let t = 0; t < 60 / S.DT; t++) S.step(w, {}); ok(!w.rent.n, '39 gems brought home: 20 of rent would be more than half, so none comes');
  me.brought = 60; for (let t = 0; t < 120 / S.DT; t++) S.step(w, {});
  ok(w.drones.some((d) => d.repo) || w.rent.n > 0, 'and after a first delivery the rent clock runs as before');
}
{ // never more than half of what you banked, all rent days together, however long and however rich
  let worst = 0; for (const rate of [.2, .5, 1, 3, 8]) { const {w, me} = make(true); me.brought = 0; w.keep = 1; for (let t = 0; t < 900 / S.DT; t++) { me.safe = 1e9; me.hp = 999; me.brought += rate * S.DT; for (const d of repo(w)) d.hp = 0; S.step(w, {}); w.rocks = []; w.gems = []; if (w.rent?.asked) worst = Math.max(worst, w.rent.asked / me.brought); } }
  ok(worst > .2 && worst <= .5, `15 minutes at five speeds of earning: all rent together is at most ${Math.round(worst * 100)} % of what was brought home`); }
process.exit(bad ? 1 : 0);
