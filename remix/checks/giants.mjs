// the heart of the match: two giants from the first second, between the homes; cut a neck and what hangs on it breaks off; an arrow to the biggest ore; a quiet field at every home; a map 18% wider
import {newWorld, addShip, step, W, H, DT, GIANT_AT, deposits, delta, dist} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
ok(W >= 2800 && W <= 2900 && H === W, `the map is ${W} wide (was 2400, +${Math.round((W / 2400 - 1) * 100)} %)`);
const w = newWorld(5), me = addShip(w, 'me'), you = addShip(w, 'you');
ok(w.giants.length === 2 && GIANT_AT.length === 2, 'exactly two giants from the first second');
const mid = {x: W / 2, y: H / 2};
ok(w.giants.every((G) => Math.abs(dist(G, mid) - 380) < 6), 'both giants are as far from the middle of the map, on either side');
const avg = w.rocks.filter((o) => !o.g).reduce((n, o) => n + o.r, 0) / w.rocks.filter((o) => !o.g).length;
const ext = (G) => Math.max(...G.parts.map((o) => Math.hypot(...delta(G.x, G.y, o.x, o.y)) + o.r));
ok(w.giants.every((G) => ext(G) >= 8 * avg), `a giant reaches ${w.giants.map((G) => Math.round(ext(G))).join(' and ')} from its middle, a normal rock is ${avg.toFixed(0)} (8 to 12 times)`);
const dep = deposits(w);
ok(dep[0].giant && dep[1].giant && dep[0].gems >= 60, `the arrow's first two deposits are the giants (${dep[0].gems} and ${dep[1].gems} gems)`);
const G = w.giants[0], core = G.parts.find((o) => o.core), total = G.parts.reduce((n, o) => n + (o.rich || 0) + 1 + Math.floor(o.r0 / 30), 0);
ok(core.rich / total >= .5, `half of a giant's gems lie in its core (${core.rich} of ${total})`);
ok(w.worlds.every((p) => w.giants.every((g) => dist(p, g) > 520)), 'no world is under a giant');
ok(w.ships.every((s) => w.giants.every((g) => dist(s, g) > 300)), 'nobody starts on a giant');
// a neck cut through: take two ring sections away and the outer section that hung on both of them breaks off (crack, drifts, can be mined on)
const gone = [G.id + 'p1', G.id + 'p2'], hung = G.id + 'p7';
w.worlds = []; w.rocks = w.rocks.filter((o) => !gone.includes(o.id));
let cracks = 0; for (let i = 0; i < 30; i++) { step(w, {}); for (const e of w.events) if (e.k === 'crack') cracks++; }
const loose = w.rocks.find((o) => o.id === hung);
ok(loose && loose.free && !loose.g && (loose.vx || loose.vy) && cracks === 1, `the section that lost both necks is loose and drifts away (${cracks} crack)`);
ok(G.parts.some((o) => o.core && !o.free) && G.parts.length >= 9, 'the core and what still hangs on it stay in the giant');
// the core cut away: the whole giant breaks apart
let breaks = 0; w.rocks = w.rocks.filter((o) => o.id !== core.id); for (let i = 0; i < 30; i++) { step(w, {}); for (const e of w.events) { if (e.k === 'gbreak') breaks++; } }
ok(breaks === 1 && w.rocks.filter((o) => o.fromG === G.id).length >= 10 && !w.giants.some((g) => g.id === G.id), 'with the core gone the giant is loose pieces, each one a rock to mine on');
// the quiet field
const w2 = newWorld(7), a = addShip(w2, 'a'), home = w2.worlds.find((p) => p.home === 'a');
const belt = w2.rocks.filter((o) => o.safe === home.id);
ok(belt.length >= 6 && belt.every((o) => o.r <= 28 && dist(o, home) > home.r + 150 && dist(o, home) < home.r + 360), `a quiet belt of ${belt.length} small rocks round each home`);
process.exit(bad ? 1 : 0);
