// The buildings of a planet, from the same blocks as the ships: a dome (Engineering Bay), a gun tower with a swivelling turret, a shipyard gantry.
// Each is one mesh (the tower's turret is its own mesh named 'turret', pivot at its hub), 1 unit tall, standing on y = 0, centred; lit windows are bright blocks.
// Drawing only, no rules.
import {Vox} from './voxel.js';
const C = {cream: 0xd8bd86, white: 0xece6d2, teal: 0x15858c, tealD: 0x0e5c63, orange: 0xe8601a, dark: 0x3d414c, darker: 0x25272e, grey: 0x8a8f98, win: 0xffc866};

function make(T, v, extra) {
  const b = v.bounds(), h = b.max[1] - b.min[1] + 1, size = 1 / h, g = new T.Group();
  const geo = v.geometry(T, {size, jitter: .05, seed: 11, center: 'bottom'});
  g.add(new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, color: 0xd8d8d8, emissive: 0x30343c})));
  if (extra) extra(g, size, -(b.min[0] + b.max[0] + 1) / 2, -b.min[1], -(b.min[2] + b.max[2] + 1) / 2, T);
  return g;
}
export function buildingModel(T, kind) {
  const v = new Vox();
  const sortBox = (o) => { const bx = Vox.prototype.box; o.box = (x0, y0, z0, x1, y1, z1, c) => bx.call(o, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), c); return o; }; sortBox(v);
  if (kind === 'bay') {   // a dome on a slab, a door, lit windows, an aerial
    v.box(-9, 0, -9, 9, 1, 9, C.dark);
    for (let x = -8; x <= 8; x++) for (let y = 0; y <= 8; y++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, y * 1.05, z); if (d <= 8.3 && d >= 6.2) v.set(x, 2 + y, z, y > 5 ? C.teal : y > 2 ? C.tealD : C.teal); }
    v.box(-2, 2, 7, 2, 5, 9, C.darker); v.box(-2, 2, 9, 2, 5, 9, C.win);   // the door
    for (const [x, y, z] of [[-6, 5, 5], [6, 5, 5], [-7, 5, 0], [7, 5, 0], [-6, 5, -5], [6, 5, -5]]) v.box(x, y, z, x, y + 1, z, C.win);
    v.box(0, 10, 0, 0, 14, 0, C.grey); v.box(-1, 14, 0, 1, 14, 0, C.orange);
    return make(T, v);
  }
  if (kind === 'tower') {   // a square keep with lit slits and a turret on top
    v.box(-5, 0, -5, 5, 1, 5, C.tealD); v.box(-4, 2, -4, 4, 7, 4, C.cream); v.box(-4, 2, -4, 4, 3, 4, C.orange); v.box(-3, 8, -3, 3, 8, 3, C.teal);
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) v.box(x, 8, z, x, 9, z, C.dark);
    for (const x of [-2, 0, 2]) v.box(x, 5, 5, x, 6, 5, C.win);
    v.box(-1, 2, 5, 1, 4, 5, C.darker);
    return make(T, v, (g, size, ox, oy, oz) => {
      const t = sortBox(new Vox()); t.box(-2, 0, -2, 2, 1, 2, C.dark); t.box(-1, 2, -1, 1, 3, 1, C.grey); t.box(0, 1, 2, 0, 2, 9, C.grey); t.box(0, 1, 10, 0, 2, 10, C.orange); t.box(-1, 1, 2, 1, 2, 3, C.dark);
      const tg = t.geometry(T, {size, jitter: .04, seed: 5, center: false}); tg.translate(-.5 * size, 0, -.5 * size);
      const m = new T.Mesh(tg, new T.MeshLambertMaterial({vertexColors: true, color: 0xd8d8d8, emissive: 0x30343c})); m.name = 'turret'; m.position.set((0 + .5 + ox) * size, (9 + 1 + oy) * size, (0 + .5 + oz) * size); g.add(m);
    });
  }
  // yard: a gantry over a landing pad, a crane and lit windows
  v.box(-10, 0, -7, 10, 1, 7, C.dark);
  for (let x = -9; x <= 9; x++) for (let z = -3; z <= 3; z++) if ((x + z) % 4 === 0) v.set(x, 1, z, C.orange);
  for (const s of [-1, 1]) { v.box(s * 8, 2, -3, s * 10, 10, 3, C.cream); v.box(s * 8, 2, -3, s * 10, 3, 3, C.teal); v.box(s * 8, 6, 3, s * 10, 7, 3, C.win); v.box(s * 8, 9, -3, s * 10, 9, 3, C.win); }
  v.box(-10, 11, -2, 10, 12, 2, C.orange); v.box(-10, 11, -2, 10, 11, 2, C.dark);
  v.box(-1, 13, 0, 1, 18, 0, C.orange); v.box(-1, 18, 0, 6, 18, 0, C.orange); v.box(6, 14, 0, 6, 17, 0, C.dark);
  for (const [x, y, z] of [[-4, 12, 2], [4, 12, 2], [0, 12, 2]]) v.set(x, y, z, C.win);
  return make(T, v);
}
