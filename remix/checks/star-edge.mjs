// the starfield does not jump when the ship crosses the arena edge, and is not a visible lattice
import {follow, starAt, stars, W, H} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const S = stars(260), view = [1340, 620];
let worst = 0;
for (const [from, to] of [[[W - .5, 500], [.5, 500]], [[700, H - .5], [700, .5]]]) {
  const cam = follow(null, {x: from[0], y: from[1]}), before = S.map((s) => starAt(s, cam, ...view));
  follow(cam, {x: to[0], y: to[1]});
  S.forEach((s, i) => { const a = starAt(s, cam, ...view), b = before[i]; const d = (p, q, m) => Math.min(Math.abs(p - q), m - Math.abs(p - q)); worst = Math.max(worst, Math.hypot(d(a[0], b[0], view[0]), d(a[1], b[1], view[1]))); });
}
ok(worst < 2, `a one-step camera move across an edge shifts stars ${worst.toFixed(2)} px at most`);
const steps = new Set(S.slice(1).map((s, i) => Math.round(s.x - S[i].x) + ',' + Math.round(s.y - S[i].y)));
ok(steps.size > 200, `stars are scattered, not stepped (${steps.size} different gaps)`);
process.exit(bad ? 1 : 0);
