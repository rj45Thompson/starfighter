// Ember Reach rules: pure and seeded (no DOM, no drawing), so every requirement is measured headless and the server can run the same file.
export const W = 2400, H = 2400, DT = 1 / 60;
export const BAR = 10, PICK = 16, MAGNET = 90, ROCKS = 45, GEM_LIFE = 90;
export const STATS = ['shield', 'energy', 'speed', 'turn', 'damage', 'fire'];
export const cap = (s) => 2;
// every number a captain's ship has, with the raised stats applied
export function stats(s) {
  const v = s.stat;
  return {shieldMax: 40 * (1 + .25 * v.shield), shieldRegen: 6 * (1 + .25 * v.shield), energyMax: 100 * (1 + .25 * v.energy), energyRegen: 20 * (1 + .25 * v.energy),
    accel: 260 * (1 + .18 * v.speed), turnRate: 3.5 * (1 + .18 * v.turn), damage: 10 * (1 + .25 * v.damage), cooldown: .28 / (1 + .2 * v.fire)};
}
export function spend(w, s, k) { if (!STATS.includes(k) || s.points < 1 || s.stat[k] >= cap(s)) return false; s.points--; s.stat[k]++; return true; }
// the dice live in the world (w.rs), so a world is plain data: it can be saved, sent and replayed
const rnd = (w) => (w.rs = (w.rs * 16807) % 2147483647) / 2147483647;
export const wrap = (v, m) => ((v % m) + m) % m;
// shortest way from a to b on the wrapping arena
export const delta = (ax, ay, bx, by) => [wrap(bx - ax + W / 2, W) - W / 2, wrap(by - ay + H / 2, H) - H / 2];
export const dist = (a, b) => Math.hypot(...delta(a.x, a.y, b.x, b.y));
function newRock(w, x, y) { return {x, y, r: 16 + rnd(w) * 34, vx: (rnd(w) - .5) * 30, vy: (rnd(w) - .5) * 30}; }
export function newWorld(seed = 1) {
  const w = {seed, rs: (seed % 2147483646) || 1, t: 0, refill: 5, rocks: [], ships: [], gems: [], shots: []};
  for (let i = 0; i < 60; i++) w.rocks.push(newRock(w, rnd(w) * W, rnd(w) * H));
  return w;
}
export function addShip(w, id) { const s = {id, x: W / 2, y: H / 2, vx: 0, vy: 0, a: 0, bar: 0, points: 0, stat: Object.fromEntries(STATS.map((k) => [k, 0]))}; w.ships.push(s); return s; }
export function step(w, inputs = {}, dt = DT) {
  w.t += dt;
  for (const o of w.rocks) { o.x = wrap(o.x + o.vx * dt, W); o.y = wrap(o.y + o.vy * dt, H); }
  for (const s of w.ships) {
    const i = inputs[s.id] || {};
    if (i.spend && i.spend !== s.held) spend(w, s, i.spend);
    s.held = i.spend || null;
    const m = stats(s);
    s.a += (i.turn || 0) * m.turnRate * dt;
    if (i.thrust) { s.vx += Math.cos(s.a) * m.accel * dt; s.vy += Math.sin(s.a) * m.accel * dt; }
    s.cool = Math.max(0, (s.cool || 0) - dt);
    if (i.fire && !s.cool) { s.cool = m.cooldown; w.shots.push({x: s.x, y: s.y, vx: Math.cos(s.a) * 520, vy: Math.sin(s.a) * 520, life: 1.2, dmg: m.damage, by: s.id}); }
    s.vx *= 1 - .5 * dt; s.vy *= 1 - .5 * dt; s.x = wrap(s.x + s.vx * dt, W); s.y = wrap(s.y + s.vy * dt, H);
  }
  // shots fly and crack rocks: a big rock becomes two smaller ones, every break drops gems
  for (const b of w.shots) {
    b.life -= dt; b.x = wrap(b.x + b.vx * dt, W); b.y = wrap(b.y + b.vy * dt, H);
    const i = w.rocks.findIndex((o) => dist(o, b) < o.r);
    if (i < 0 || b.life <= 0) continue;
    const o = w.rocks[i]; b.life = 0; w.rocks.splice(i, 1);
    if (o.r > 22) for (const side of [-1, 1]) w.rocks.push({x: o.x, y: wrap(o.y + side * o.r * .6, H), r: o.r * .6, vx: o.vx - b.vy * side * .05, vy: o.vy + b.vx * side * .05});
    for (let k = 0; k < Math.ceil(o.r / 14); k++) dropGem(w, o.x + (k - 1) * 9, o.y, (k - 1) * 14, (rnd(w) - .5) * 30);
  }
  w.shots = w.shots.filter((b) => b.life > 0);
  stepGems(w, dt);
  // fresh rocks drift in, never on top of a ship
  if (w.t >= w.refill && w.rocks.length < ROCKS) {
    const o = newRock(w, rnd(w) * W, rnd(w) * H);
    if (w.ships.every((q) => dist(q, o) > 500)) { w.rocks.push(o); w.refill = w.t + 1.2; }
  }
}
function dropGem(w, x, y, vx = 0, vy = 0) { w.gems.push({x: wrap(x, W), y: wrap(y, H), vx, vy, life: GEM_LIFE}); }
function stepGems(w, dt) {
  for (const q of w.gems) {
    let near = null, d = MAGNET;
    for (const s of w.ships) { const k = dist(q, s); if (k < d) { d = k; near = s; } }
    if (near) { // pulled straight in, harder the closer it is
      const [dx, dy] = delta(q.x, q.y, near.x, near.y), v = 120 + (MAGNET - d) * 4;
      q.vx = dx / (d || 1) * v; q.vy = dy / (d || 1) * v;
    } else { q.vx *= 1 - 1.5 * dt; q.vy *= 1 - 1.5 * dt; }
    q.x = wrap(q.x + q.vx * dt, W); q.y = wrap(q.y + q.vy * dt, H); q.life = (q.life ?? GEM_LIFE) - dt;
    if (near && dist(q, near) < PICK) { q.life = 0; collect(w, near); }
  }
  w.gems = w.gems.filter((q) => q.life > 0);
}
function collect(w, s) { if (++s.bar >= BAR) { s.bar = 0; s.points++; } }
