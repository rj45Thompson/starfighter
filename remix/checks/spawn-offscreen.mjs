// fresh rocks never appear on screen
import {newWorld, addShip, step, delta, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const views = {phone: [844, 390], desk: [1280, 640], full: [1920, 1080]}, seen = {phone: 0, desk: 0, full: 0}; let spawned = 0;
for (let seed = 1; seed <= 6; seed++) {
  const w = newWorld(seed), s = addShip(w, 'a'); w.rocks = []; w.worlds = []; s.safe = 1e9;
  const known = new Set();
  for (let t = 0; t < 90 / DT; t++) {
    s.x = (s.x + 3) % 2400; s.y = (s.y + 1) % 2400;
    step(w, {});
    for (const o of w.rocks) if (!known.has(o)) {
      known.add(o); spawned++;
      for (const [k, [iw, ih]] of Object.entries(views)) { const zoom = Math.max(.6, Math.min(1.1, ih / 620)), [dx, dy] = delta(s.x, s.y, o.x, o.y); if (Math.abs(dx) < iw / zoom / 2 + o.r && Math.abs(dy) < ih / zoom / 2 + o.r) seen[k]++; }
    }
    if (w.rocks.length > 40) w.rocks.length = 0;
  }
}
ok(spawned > 150, `${spawned} rocks drifted in`);
for (const k in seen) ok(seen[k] === 0, `${k}: ${seen[k]} of them appeared on screen`);
process.exit(bad ? 1 : 0);
