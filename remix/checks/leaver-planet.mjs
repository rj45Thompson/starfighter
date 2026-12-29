// online 3D: a captain leaves and only their planet and buildings go; every other planet, your own too, stays, and someone who joins later gets theirs
import {hideGone} from '../view3d.js';
import {createArena} from '../server/arena.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const ar = createArena({bots: 1, seed: 9}); let now = 0; ar.tick(0);
const join = () => { const p = {}; p.h = ar.join((t) => { const m = JSON.parse(t); if (m.id) p.id = m.id; }); ar.tick(now += .1); p.world = ar.world().worlds.find((q) => q.home === p.id).id; return p; };
// what view3d.js does each frame: a planet and its buildings are made once per world and shown, then hideGone
const planets = {}, bld = {};
const draw = () => { const l = ar.world().worlds; for (const p of l) { (planets[p.id] ||= {}).visible = true; (bld[p.id] ||= {root: {}}).root.visible = true; } hideGone(l, planets, bld);
  const want = l.map((p) => p.id).sort().join(), seen = (o, f) => Object.keys(o).filter((id) => f(o[id])).sort().join(); return want === seen(planets, (g) => g.visible) && want === seen(bld, (b) => b.root.visible); };
const a = join(), me = join(), c = join();
ok(draw(), 'three captains: every planet is there');
a.h.leave(); ok(draw() && draw() && !planets[a.world].visible && planets[me.world].visible && planets[c.world].visible, 'the first leaves: only their planet and buildings are gone');
const d = join(); ok(draw() && draw() && planets[d.world].visible && !planets[a.world].visible, `someone new joins: their planet (${d.world}) is there, the old one (${a.world}) stays away`);
d.h.leave(); ok(draw() && !planets[d.world].visible && !bld[d.world].root.visible, 'the last in the list leaves: planet and buildings are gone');
ok(planets[me.world].visible && bld[me.world].root.visible, 'your own planet was there all along');
process.exit(bad ? 1 : 0);
