// your own gun or guard ship hitting a camper must not end YOUR respawn protection
import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
function run(kind) {
  const w = S.newWorld(5), me = S.addShip(w, 'me'), foe = S.addShip(w, 'foe'), p = S.homeOf(w, me);
  w.rocks = []; w.refill = 1e9;
  me.x = S.wrap(p.x + 500, S.W); me.y = p.y; me.safe = 3;
  foe.safe = 0; foe.x = S.wrap(p.x + 150, S.W); foe.y = p.y;
  if (kind === 'gun') { p.levels.battery = 1; p.build = 'foundry'; }
  else w.shots.push({x: foe.x, y: foe.y, vx: 0, vy: 0, life: 1, dmg: 4, by: 'me', auto: kind === 'guard'});
  let hit = false, t = 0;
  for (; t < 2 && !hit; t += S.DT) { foe.vx = foe.vy = 0; S.step(w, {}); hit = w.events.some((e) => e.k === 'hurt' && e.by === 'foe'); }
  return {hit, safe: me.safe, t};
}
let r = run('gun'); ok(r.hit, 'the home gun hits the camper');
ok(r.safe > 3 - r.t - .1, `protection survives the home gun's hit (left ${r.safe.toFixed(2)})`);
// a guard ship
{ const w = S.newWorld(5), me = S.addShip(w, 'me'), foe = S.addShip(w, 'foe'), p = S.homeOf(w, me);
  w.rocks = []; w.refill = 1e9; me.x = S.wrap(p.x + 700, S.W); me.y = p.y; me.safe = 3; foe.safe = 0; foe.x = S.wrap(p.x + 120, S.W); foe.y = p.y;
  w.drones.push({id: 'd1', by: 'me', home: p.id, x: p.x, y: p.y, vx: 0, vy: 0, a: 0, hp: 22, cool: 0});
  let hit = false, t = 0; for (; t < 2 && !hit; t += S.DT) { foe.vx = foe.vy = 0; S.step(w, {}); hit = w.events.some((e) => e.k === 'hurt' && e.by === 'foe'); }
  ok(hit, 'the guard ship hits the camper'); ok(me.safe > 3 - t - .1, `protection survives the guard's hit (left ${me.safe.toFixed(2)})`); }
r = run('mine'); ok(r.hit && r.safe === 0, 'your own shot landing on a ship still ends it');
process.exit(bad ? 1 : 0);
