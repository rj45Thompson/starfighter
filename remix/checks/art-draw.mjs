// the draw calls, run against a recording canvas: sizes by class, frames inside their sheets, steady looks, fallback
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
// real picture sizes, read from the webp header
const size = (b) => {
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 16383), 1 + (v >>> 14 & 16383)]; }
  return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
};
globalThis.Image = class { set src(u) { [this.width, this.height] = size(readFileSync(fileURLToPath(u))); this.url = u; queueMicrotask(() => this.onload()); } };
let calls = [];
const context = () => new Proxy({}, {get: (o, k) => k in o ? o[k] : k === 'drawImage' ? (...a) => calls.push(a) : k === 'createRadialGradient' ? () => ({addColorStop() {}}) : () => {}, set: (o, k, v) => (o[k] = v, true)});
globalThis.document = {createElement: () => { const c = {width: 0, height: 0}, g = context(); c.getContext = () => g; return c; }};
const art = await import('../art.js'), {CLASSES, TECH} = await import('../sim.js');
const g = context();
ok(art.drawShip(g, {cls: 'cinder', x: 0, y: 0, a: 0}) === false && art.drawRock(g, {r: 20, x: 0, y: 0}) === false, 'before loading, the caller is told to draw its own shapes');
for (const detail of ['phone', 'pc']) {
  await art.load(detail);
  const drawn = (f) => { calls = []; f(); return calls; };
  const long = art.SHIPS.map((cls) => { const a = drawn(() => art.drawShip(g, {cls, x: 0, y: 0, a: 1, vx: 0, vy: 0}, 1, {colour: '#d9673f'})).at(-1); return Math.max(a[3], a[4]); });
  ok(Object.keys(CLASSES).every((k) => art.SHIPS.includes(k)), `${detail}: every ship class in the rules has a picture`);
  ok(long.slice(0, 5).every((v, i) => !i || v > long[i - 1] * (i === 4 ? .95 : 1.1)), `${detail}: the classes read as different sizes, ${long.map(Math.round).join(' < ')}`);
  ok(Object.values(CLASSES).every((c) => { const v = long[art.SHIPS.indexOf(c.name.toLowerCase())]; return v > c.r * 2 && v < c.r * 4.2; }), `${detail}: each is drawn in keeping with its hit radius`);
  let inside = true; const kinds = new Set();
  for (let i = 0; i < 200; i++) {
    const rock = {r: 16 + i * .17, vx: i % 13 - 6, vy: i % 7 - 3, x: 0, y: 0};
    for (const t of [0, 1.3, 977]) { const a = drawn(() => art.drawRock(g, rock, t)).find((c) => c.length >= 9); inside &&= a[1] >= 0 && a[2] >= 0 && a[1] + a[3] <= a[0].width && a[2] + a[4] <= a[0].height && a[7] >= rock.r * 2; kinds.add(a[0].url); }
  }
  ok(inside && kinds.size === art.ROCK_KINDS, `${detail}: rock frames stay inside their sheets, cover the hit circle, ${kinds.size} kinds`);
  const one = {r: 30, vx: 5, vy: -2};
  ok(JSON.stringify(art.rockLook(one, 4)) === JSON.stringify(art.rockLook({...one, x: 99, hp: 1}, 4)), `${detail}: a rock keeps its look when the world is resent`);
  ok(art.rockLook(one, 0).frame !== art.rockLook(one, 1).frame, `${detail}: rocks tumble`);
  ok(drawn(() => art.drawGem(g, {x: 0, y: 0, life: 50}, 2)).length === 2 && drawn(() => art.drawGem(g, {x: 0, y: 0, life: 4}, 0)).length === 0, `${detail}: gems draw, and blink when about to fade`);
  const world = {id: 'w3', r: 40, x: 0, y: 0, owner: null, levels: {}};
  ok(drawn(() => art.drawWorld(g, world, 1)).some((a) => a[3] === 80), `${detail}: a planet fills its radius`);
  ok(drawn(() => art.drawWorld(g, {...world, owner: 'me', levels: {yard: 1}}, 1)).length === 3, `${detail}: a shipyard shows in orbit`);
  ok(drawn(() => { art.drawDrone(g, {x: 0, y: 0, a: 0}, 1); art.drawShot(g, {x: 0, y: 0, vx: 1, vy: 1}, 1); art.drawBackdrop(g, {ux: -5000, uy: 9000}, 1340, 620); }).length >= 3, `${detail}: drones, bolts and backdrop draw`);
}
process.exit(bad ? 1 : 0);
