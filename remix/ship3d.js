// The five hulls, built from small cubes (voxel.js): chunky toy ships, one merged mesh each, plus a glowing flame/lamp mesh.
// Nose is +Z, 2 units long (like the models they replace); view3d.js scales them by SIZE. Drawing only, no rules.
import {Vox} from './voxel.js';

const PAL = {
  //        body      belly     stripe    patch     glass     engine    fin
  cinder:  {body: 0xd8bd86, belly: 0x15858c, stripe: 0x15858c, patch: 0xe8601a, cap: 0xe8601a, fin: 0x15858c},
  kite:    {body: 0xdff3ff, belly: 0x3a78d8, stripe: 0x3a78d8, patch: 0xffc34a, cap: 0x3a78d8, fin: 0x5fb0ff},
  maul:    {body: 0xe9d6d0, belly: 0xa83a32, stripe: 0xa83a32, patch: 0x3a3a44, cap: 0xc8402e, fin: 0xa83a32},
  heron:   {body: 0xf0f0d8, belly: 0x3a9a58, stripe: 0x3a9a58, patch: 0xd8b03a, cap: 0x2f8a48, fin: 0x58c878},
  bastion: {body: 0xe8dcb0, belly: 0xb88a2a, stripe: 0xb88a2a, patch: 0x5a4a8a, cap: 0xd8a830, fin: 0xb88a2a},
};
const GREY = 0x8a8f98, DARK = 0x3d414c, NOZ = 0x25272e, TAPE = 0xf0cf50, SKIN = 0xf2b98a, GLASS = 0x7fd8f0;

export function shipModel(T, cls) {
  const sortBox = (o) => { const b = Vox.prototype.box; o.box = (x0, y0, z0, x1, y1, z1, c) => b.call(o, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), c); return o; };
  const P = PAL[cls] || PAL.cinder, v = sortBox(new Vox()), f = sortBox(new Vox()), wide = cls === 'maul' || cls === 'bastion' ? 2 : 0, long = cls === 'kite' ? 0 : 0;
  // hull
  v.box(-5 - wide, 0, -9, 5 + wide, 5, 8, P.body);
  v.box(-3 - wide, 0, 9, 3 + wide, 4, 11, P.body); v.box(-2, 1, 12, 2, 3, 12, P.body);
  v.box(-5 - wide, 0, -9, 5 + wide, 1, 8, P.belly); v.box(-3 - wide, 0, 9, 3 + wide, 0, 11, P.belly);   // teal belly
  for (const s of [-1, 1]) { v.box(s * (5 + wide), 2, -9, s * (5 + wide), 2, 8, P.stripe); v.box(s * (5 + wide), 1, 0, s * (5 + wide), 3, 3, P.patch); v.box(s * (5 + wide), 1, -7, s * (5 + wide), 2, -5, P.patch); }   // stripe and sheet-metal patches
  v.box(-4, 5, -7, 4, 6, 4, P.belly);                       // deck
  v.box(-5 - wide, 5, -2, 5 + wide, 5, -1, TAPE);          // a strip of tape over the top
  v.box(-1, 6, -8, 1, 8, -6, GREY);                         // exhaust stack / aerial base
  v.set(0, 9, -7, P.patch);
  for (const [x, y, z] of [[4, 5, 5], [-5 - wide, 3, -4], [3, 5, -5]]) v.clear(x + (x > 0 ? wide : 0), y, z);   // dents
  // fins
  const fw = cls === 'kite' ? 5 : cls === 'heron' ? 6 : 3;
  for (const s of [-1, 1]) { v.box(s * (6 + wide), 1, -8, s * (6 + wide + fw), 2, -2, P.fin); v.box(s * (6 + wide + fw), 1, -8, s * (6 + wide + fw), 3, -5, P.patch); }
  if (cls === 'maul') for (const s of [-1, 1]) v.box(s * 3, 6, 4, s * 4, 7, 8, DARK);        // armour blocks
  if (cls === 'heron') for (const s of [-1, 1]) for (const z of [0, 3]) v.box(s * (8 + wide), 2, z + 4, s * (8 + wide), 2, z + 7, DARK);   // gun barrels
  if (cls === 'bastion') { v.box(-6, 6, -9, 6, 8, -3, P.cap); v.box(-6, 6, 5, 6, 8, 8, P.cap); }
  // dome: clear glass (its own see-through mesh) with a bigger head inside (its own mesh, turned by view3d now and then)
  const cy = 6, gl = sortBox(new Vox()), hd = sortBox(new Vox());
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, y, z * .9); if (d >= 4.1 && d <= 5.2) gl.set(x, y, z, 0xcff4ff); }
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, y, z); if (d > 3.3) continue; hd.set(x, y, z, y >= 1 ? P.cap : SKIN); }
  hd.box(-3, 3, -1, 3, 3, 1, P.cap); hd.set(-1, 0, 3, 0x1a1a22); hd.set(1, 0, 3, 0x1a1a22); hd.set(0, -1, 3, 0xb8665a); hd.set(0, 0, 3, 0xe0a070); hd.set(0, 4, 1, 0xfff2a0); hd.set(-3, 0, 0, 0xd89a6a); hd.set(3, 0, 0, 0xd89a6a);   // eyes, mouth, nose, helmet lamp, ears
  v.box(-4, 5, -5, 4, 5, 3, P.belly);
  // engines
  for (const s of [-1, 1]) {
    v.box(s * 4 - 1, 1, -12, s * 4 + 1, 4, -10, DARK); v.box(s * 4 - 1, 1, -10, s * 4 + 1, 4, -9, P.belly); v.box(s * 4 - 1, 2, -13, s * 4 + 1, 3, -13, NOZ);
    f.box(s * 4 - 1, 2, -17, s * 4 + 1, 3, -14, 0xff8a1c); f.box(s * 4, 2, -18, s * 4, 3, -18, 0xffd24a); f.box(s * 4, 2, -15, s * 4, 3, -14, 0xfff2b0);
  }
  if (cls === 'bastion') for (const s of [-1, 1]) { v.box(s * 1 - (s < 0 ? 1 : 0), 2, -12, s * 1 + (s > 0 ? 1 : 0), 3, -10, DARK); }
  // the arm and the drill on the nose
  v.box(-1, 1, 13, 1, 2, 15, GREY); v.box(-1, 0, 16, 1, 2, 16, P.patch); v.box(0, 1, 17, 0, 1, 18, P.patch); v.set(0, 1, 19, 0xffe08a);
  v.box(-2, 1, 13, -2, 2, 13, DARK); v.box(2, 1, 13, 2, 2, 13, DARK);
  // lamps
  f.set(0, cy + 4, 1, 0xfff2a0); f.set(-4, 3, 10, 0xfff2a0); f.set(4, 3, 10, 0xfff2a0);

  const b = v.bounds(), len = b.max[2] - b.min[2] + 1, size = 2 / len;
  const hull = new T.Mesh(v.geometry(T, {size, jitter: .06, seed: 3, center: true}), new T.MeshLambertMaterial({vertexColors: true, color: 0xc4c4c4}));
  // flames and lamps share the hull's centring
  const ox = -(b.min[0] + b.max[0] + 1) / 2 * size, oy = -(b.min[1] + b.max[1] + 1) / 2 * size, oz = -(b.min[2] + b.max[2] + 1) / 2 * size;
  const glow = new T.Mesh(f.geometry(T, {size, jitter: 0, seed: 1, center: false}), new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}));
  glow.position.set(ox, oy, oz); glow.name = 'flames'; glow.userData.keep = true;
  // pivot the flames at the nozzles so they can stretch backwards
  glow.geometry.translate(0, 0, 14 * size); glow.position.z = oz - 14 * size; glow.userData.pivotZ = oz - 14 * size;
  const glass = new T.Mesh(gl.geometry(T, {size, jitter: 0, seed: 1, center: false}), new T.MeshLambertMaterial({vertexColors: true, transparent: true, opacity: .26, depthWrite: false})); glass.position.set(ox + .0, oy + cy * size, oz - 1 * size); glass.position.x = ox; glass.userData.keep = true; glass.name = 'glass'; glass.renderOrder = 2;
  const head = new T.Mesh(hd.geometry(T, {size, jitter: .04, seed: 5, center: true}), new T.MeshLambertMaterial({vertexColors: true})); head.position.set(ox + .5 * size, oy + (cy + 2.5) * size, oz - .5 * size); head.name = 'head';
  const g = new T.Group(); g.add(hull, glow, head, glass); return g;
}
