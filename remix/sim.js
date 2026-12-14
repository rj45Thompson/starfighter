// Ember Reach rules: pure and seeded (no DOM, no drawing), so every requirement is measured headless and the server can run the same file.
export const W = 2400, H = 2400, DT = 1 / 60;
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export function newWorld(seed = 1) {
  const r = rng(seed || 1), rocks = [];
  for (let i = 0; i < 60; i++) rocks.push({x: r() * W, y: r() * H, r: 16 + r() * 34, vx: (r() - .5) * 30, vy: (r() - .5) * 30});
  return {seed, t: 0, rocks, ships: [], gems: [], shots: []};
}
export function addShip(w, id) { const s = {id, x: W / 2, y: H / 2, vx: 0, vy: 0, a: 0, gems: 0}; w.ships.push(s); return s; }
const wrap = (v, m) => ((v % m) + m) % m;
export function step(w, inputs = {}, dt = DT) {
  w.t += dt;
  for (const o of w.rocks) { o.x = wrap(o.x + o.vx * dt, W); o.y = wrap(o.y + o.vy * dt, H); }
  for (const s of w.ships) {
    const i = inputs[s.id] || {};
    s.a += (i.turn || 0) * 3.5 * dt;
    if (i.thrust) { s.vx += Math.cos(s.a) * 260 * dt; s.vy += Math.sin(s.a) * 260 * dt; }
    s.cool = Math.max(0, (s.cool || 0) - dt);
    if (i.fire && !s.cool) { s.cool = .25; w.shots.push({x: s.x, y: s.y, vx: Math.cos(s.a) * 520, vy: Math.sin(s.a) * 520, life: 1.2, by: s.id}); }
    s.vx *= 1 - .5 * dt; s.vy *= 1 - .5 * dt; s.x = wrap(s.x + s.vx * dt, W); s.y = wrap(s.y + s.vy * dt, H);
  }
  // shots fly and crack rocks: a big rock becomes two smaller ones, every break drops gems
  for (const b of w.shots) {
    b.life -= dt; b.x = wrap(b.x + b.vx * dt, W); b.y = wrap(b.y + b.vy * dt, H);
    const i = w.rocks.findIndex((o) => Math.hypot(o.x - b.x, o.y - b.y) < o.r);
    if (i < 0 || b.life <= 0) continue;
    const o = w.rocks[i]; b.life = 0; w.rocks.splice(i, 1);
    if (o.r > 22) for (const side of [-1, 1]) w.rocks.push({x: o.x, y: wrap(o.y + side * o.r * .6, H), r: o.r * .6, vx: o.vx - b.vy * side * .05, vy: o.vy + b.vx * side * .05});
    for (let k = 0; k < Math.ceil(o.r / 14); k++) w.gems.push({x: wrap(o.x + (k - 1) * 9, W), y: o.y});
  }
  w.shots = w.shots.filter((b) => b.life > 0);
}
