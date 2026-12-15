// arena: a captain who leaves takes their crashpad along; join-and-leave must not mint free worlds that count toward the win
import * as S from '../sim.js';
import {createArena} from '../server/arena.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const ar = createArena({bots: 3, seed: 9}); let now = 0;
const run = (s) => { for (let k = 0; k < s * 10; k++) ar.tick(now += .1); };
ar.tick(0);
ar.join(() => {}); run(1);
const before = ar.world().worlds.length;
for (let k = 0; k < 5; k++) { const p = ar.join(() => {}); run(.5); p.leave(); run(.5); }
let w = ar.world();
ok(w.worlds.length === before, `five visits leave ${before} worlds (there are ${w.worlds.length})`);
ok(!w.worlds.some((p) => !p.owner && /Crashpad|Couch|Garage|Van/.test(p.name)), 'no ownerless crashpad to claim');
ok(new Set(w.worlds.map((p) => p.id)).size === w.worlds.length, 'world ids stay unique');
// a visitor whose home has built a guard ship
const a = ar.join(() => {}), b = ar.join(() => {}); w = ar.world();
const id = w.ships.at(-2).id, h = S.homeOf(w, w.ships.at(-2));
w.drones.push({id: 'dx', by: id, home: h.id, x: h.x, y: h.y, vx: 0, vy: 0, a: 0, hp: 22, cool: 1});
a.leave();
let err = ''; try { run(1); } catch (e) { err = e.message; }
ok(!err, 'the match runs on after a visitor with a guard ship leaves ' + err);
ok(!w.drones.some((d) => d.id === 'dx'), 'their guard ship is gone');
ok(new Set(w.worlds.map((p) => p.id)).size === w.worlds.length, 'ids unique with a later visitor still in');
b.leave();
process.exit(bad ? 1 : 0);
