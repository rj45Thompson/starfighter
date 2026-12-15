// gems you carry stay spendable on a world: an unspent point turns back into gems over one; spent points do not
import {newWorld, addShip, step, spend, price, hold, GEM_STOCK} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const scene = (gems) => {
  const w = Object.assign(newWorld(3), {noHome: true}), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9;
  for (let k = 0; k < gems; k++) { w.gems.push({x: s.x, y: s.y, vx: 0, vy: 0, life: 90}); step(w, {a: {}}); }
  return {w, s};
};
const visit = (w, s, p) => { s.x = p.x; s.y = p.y; s.vx = s.vy = 0; for (let i = 0; i < 600; i++) step(w, {a: {}}); };
const carried = (s) => s.bar + s.points * hold(s);
{
  const {w, s} = scene(25), p = w.worlds[0], cost = price(p);
  ok(carried(s) === 25 && s.points === 2, `25 gems are 2 points and ${s.bar} in the bar`);
  visit(w, s, p);
  ok(p.owner === s.id, `a ${cost}-gem world is claimed in one visit (paid ${p.claim.a || cost})`);
  ok(carried(s) === 0 && p.stock >= (25 - cost) * GEM_STOCK - 1, `the rest goes into the new world's base: carried ${carried(s)}, stock ${p.stock}`);
}
{
  const {w, s} = scene(25), p = w.worlds[0]; spend(w, s, 'speed'); spend(w, s, 'turn'); visit(w, s, p);
  ok(p.owner !== s.id && p.claim.a === 5 && s.stat.speed === 1 && s.stat.turn === 1, `spent points stay spent: ${p.claim.a} gems paid`);
}
process.exit(bad ? 1 : 0);
