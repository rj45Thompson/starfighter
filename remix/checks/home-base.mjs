// RJ: "maybe I should start with a planet ... I bring crystals back to the base"; "when you die you lose everything"; "a ship is way upgraded and beats me right away"
import {newWorld, addShip, addBot, step, hurt, homeOf, dist, DT, CLASSES, STATS, REACH, power} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const quiet = (w) => { w.rocks = []; w.refill = 1e9; w.gems = []; };
{ // everyone starts beside a small home world of their own
  const w = newWorld(5), a = addShip(w, 'me'), b = addBot(w), c = addBot(w);
  const homes = [a, b, c].map((s) => homeOf(w, s));
  ok(homes.every(Boolean), 'each captain has a home world at the start');
  ok(new Set(homes.map((p) => p?.id)).size === 3, 'and they are three different worlds');
  ok(homes.every((p, i) => p && dist(p, [a, b, c][i]) < p.r + 100), 'each ship starts right beside its home');
  ok(homes.every((p) => p && p.pop > 0 && p.pop <= 3), 'a home is a small base (population 1 to 3)');
}
{ // crystals carried to the base go into its project
  const w = newWorld(5), a = addShip(w, 'me'); quiet(w); const p = homeOf(w, a); a.x = p.x; a.y = p.y; a.vx = a.vy = 0; a.bar = 6; a.safe = 0; const before = p.stock;
  for (let i = 0; i < 4 / DT; i++) step(w, {me: {}});
  ok(a.bar === 0 && p.stock - before >= 30, `hovering over the home world unloads the cargo into it (bar ${a.bar}, stock +${(p.stock - before).toFixed(0)})`);
  const q = w.worlds.find((x) => !x.owner); a.x = q.x; a.y = q.y; a.bar = 3; for (let i = 0; i < 3 / DT; i++) step(w, {me: {}});
  ok(q.claim.me === 3, 'a free world still takes the gems as a claim (claiming comes after)');
}
{ // a wreck costs the cargo, not the ship's marks or the base
  const w = newWorld(5), a = addShip(w, 'me'); quiet(w); a.safe = 0; a.cls = 'kite'; STATS.forEach((k, i) => a.stat[k] = i % 3); a.bar = 5; a.points = 2; const stat = STATS.map((k) => a.stat[k]).join(), p = homeOf(w, a);
  hurt(w, a, 1e6); step(w, {me: {}}); const spilled = w.gems.length, empty = a.bar === 0;
  for (let i = 0; i < 6 / DT; i++) step(w, {me: {}});
  ok(a.hp > 0 && a.cls === 'kite' && STATS.map((k) => a.stat[k]).join() === stat, `a wreck keeps the ship's mark and upgrades (${a.cls} ${STATS.map((k) => a.stat[k]).join('')})`);
  ok(spilled >= 5 && empty, `the cargo is spilled where it fell (${spilled} gems) and the bar is empty`);
  ok(homeOf(w, a) === p && !a.out, 'the base is still yours');
  ok(dist(a, p) < p.r + 100, 'and you come back beside it');
}
{ // a late arrival is issued a mark below the strongest ship and protected for a while
  const w = newWorld(5); for (let i = 0; i < 3; i++) addBot(w); w.ships[0].cls = 'heron'; quiet(w); w.t = 300;
  const n = addShip(w, 'new');
  ok(CLASSES[n.cls].tier >= 2, `a newcomer meets a tier-3 fleet as a tier-${CLASSES[n.cls].tier} ship`);
  ok(n.safe >= 25, `and is protected for ${n.safe} s`);
  const v = newWorld(5); addBot(v); v.t = 300; ok(addShip(v, 'n2').cls === 'cinder', 'with only first-mark ships about, a newcomer is a first-mark ship');
  const x = newWorld(5); for (let i = 0; i < 4; i++) addBot(x); x.worlds.forEach((p, i) => { if (!p.owner) p.owner = 'bot' + (1 + i % 4); }); x.t = 300;
  const y = addShip(x, 'late'); ok(homeOf(x, y), 'with every world taken, a newcomer is still given a home');
}
{ // a captain far stronger than a newcomer does not go hunting it
  const shots = (strong) => {
    const w = newWorld(3), a = addShip(w, 'bot1'); a.bot = true; const t = addShip(w, 'me'); quiet(w); w.worlds.forEach((p) => { p.owner = null; p.home = null; }); w.t = 100;
    if (strong) { a.cls = 'heron'; STATS.forEach((k) => a.stat[k] = 3); } a.x = 1000; a.y = 1000; a.a = 0; t.x = 1150; t.y = 1000; t.safe = 0; t.cls = 'cinder';
    let n = 0; for (let i = 0; i < 4 / DT; i++) { step(w, {me: {}}); n += w.shots.filter((b) => b.by === 'bot1' && b.life > 1.1).length ? 1 : 0; } return n;
  };
  ok(shots(true) === 0 && power({cls: 'cinder', stat: {shield: 0, energy: 0, speed: 0, turn: 0, damage: 0, fire: 0}}) < power({cls: 'heron', stat: {shield: 3, energy: 3, speed: 3, turn: 3, damage: 3, fire: 3}}) * .6, `a tier-3 captain holds fire on a fresh ship (${shots(true)} volleys)`);
  ok(shots(false) > 0, `but a captain of the same strength still fights it (${shots(false)} volleys)`);
}
process.exit(bad ? 1 : 0);
