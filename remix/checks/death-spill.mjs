// a destroyed ship drops the cargo it carried (and half its unspent points); it keeps its mark and upgrades
import {newWorld, addShip, step, hurt, stats, STATS, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = Object.assign(newWorld(3), {noHome: true}), s = addShip(w, 'a'), t = addShip(w, 'b'); w.rocks = []; w.refill = 1e9; t.x += 600;
s.safe = 0; s.cls = 'maul'; for (const k of STATS) s.stat[k] = 1; s.bar = 8; s.points = 2; s.shield = 0; const at = {x: s.x, y: s.y};
hurt(w, s, 999, 'b'); step(w, {});
const n = w.gems.length;
ok(s.hp === 0 && n >= 8 && n < 8 + 20 + 10, `${n} gems spill: the 8 it carried plus scrap and the points it lost`);
ok(w.gems.every((q) => Math.hypot(q.x - at.x, q.y - at.y) < 120), 'they drop where it died');
ok(t.kills === 1 && s.deaths === 1, 'the kill is counted');
ok(s.bar === 0 && s.points === 1, `the loser keeps no cargo and half its points (${s.bar} in the bar, ${s.points} points)`);
step(w, {a: {fire: 1, thrust: 1}}); ok(w.shots.length === 0 && s.hp === 0, 'a wreck cannot act');
for (let i = 0; i < 4 / DT; i++) step(w, {});
ok(s.cls === 'maul' && s.hp === stats(s).hullMax && STATS.every((k) => s.stat[k] === 1), `it returns as the same ship, upgrades kept (${s.cls}, hull ${s.hp})`);
ok(Math.hypot(s.x - t.x, s.y - t.y) > 300 && s.safe > 0, 'away from the others, briefly protected');
process.exit(bad ? 1 : 0);
