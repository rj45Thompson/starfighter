// A rock from the same blocks as the ships: a lumpy blob of cubes in cold greys and browns, with a few bright gem cubes standing out of it.
// Radius about 0.94 (view3d scales it by the rock's own radius). Returns a group; userData.gems is the gem geometry (drawn glowing by view3d).
import {Vox} from './voxel.js';
const PAL = [[0x6c7685, 0x5a6372, 0x7f8a9a, 0x4b5360], [0x7a6552, 0x66543f, 0x8c7660, 0x54453a], [0x6e6580, 0x5c5470, 0x80779a, 0x4a4360]];
const GEMS = [0x3fe6ff, 0xff5adc, 0x7dff6a];
export function rockModel(T, kind, lo = false, stone = PAL, ore = GEMS, dim = 0x151a2a, lit = false) {
  const v = new Vox(), g = new Vox(), N = lo ? lo === 'far' ? 3 : 4 : 7, pal = stone[kind % 3]; let sd = kind * 977 + 13; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const lump = []; for (let i = 0; i < 4; i++) lump.push([rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1, .8 + rr() * .6]);
  for (let x = -N; x <= N; x++) for (let y = -N; y <= N; y++) for (let z = -N; z <= N; z++) {
    let d = Math.hypot(x * .95, y * 1.1, z * .9) / N; for (const [a, b, c, k] of lump) d -= .12 * Math.exp(-Math.hypot(x / N - a, y / N - b, z / N - c) * 2.2) * k * (rr() > .5 ? 1 : .6);
    if (d < .86 + (rr() - .5) * .1) v.set(x, y, z, pal[Math.floor(rr() * 4)]);
  }
  const k0 = N / 7, spots = [[1, 6, 0], [-5, 3, 3], [4, -3, 5], [-4, -2, -5], [5, 3, -4]].map((p) => p.map((x) => Math.round(x * k0)));   // gem cubes (2x2x2) near the surface
  spots.forEach(([x, y, z], i) => { const c = ore[(i + kind) % 3]; g.box(x, y, z, x + (lo ? 0 : 1), y + (lo ? 0 : 1), z + (lo ? 0 : 1), c); if (i === 0 && !lo) g.box(x, y + 2, z, x, y + 2, z, c); });
  if (lit) for (const [k, c] of v.m) {   // the stone round a gem is lit in the gem's colour
    const [x, y, z] = k.split(',').map(Number); let best = 0, gc = 0; for (const [q, c2] of g.m) { const [a, b, d] = q.split(',').map(Number), t = 1 - (Math.hypot(x - a, y - b, z - d) - 1) / (2.6 * k0 + .6); if (t > best) { best = t; gc = c2; } }
    if (best > 0) { const t = Math.min(.46, best * .5), mix = (s) => Math.round((c >> s & 255) * (1 - t) + (gc >> s & 255) * t * .85); v.m.set(k, mix(16) << 16 | mix(8) << 8 | mix(0)); }
  }
  const size = 1.9 / (2 * N + 1) * (lo ? 1 : 1), grp = new T.Group();
  grp.add(new T.Mesh(v.geometry(T, {size, jitter: .05, seed: 5 + kind, center: true}), new T.MeshLambertMaterial({vertexColors: true, color: 0xcfcfcf, emissive: dim})));
  grp.userData.gems = g.geometry(T, {size, jitter: 0, seed: 1, center: false}); grp.userData.gems.translate(-.5 * size, -.5 * size, -.5 * size);
  grp.userData.vox = {v, g, size};   // the blocks themselves, for the rocks that are cut (chip3d.js)
  return grp;
}
