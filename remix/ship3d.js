// The five hulls, built from the same small cubes (voxel.js): one block size, one palette, one light. Different by outline and size, not by colour:
// Rustbucket (stubby, dome and a miner), Skimmer (thin and long, two big engines), Bruiser (wide and heavy), Gunfan (swept wings, three barrels), Tin Fortress (a tiered box, four engines).
// Every hull carries a block turret (its own mesh, named 'turret', pivot at its hub) that view3d swivels to the aim, and flames (a group named 'flames') that stretch with thrust.
// Nose is +Z, 2 units long; view3d scales them by SIZE. Drawing only, no rules.
import {Vox} from './voxel.js';

const C = {cream: 0xd8bd86, white: 0xece6d2, teal: 0x15858c, tealD: 0x0e5c63, orange: 0xe8601a, orangeD: 0xb04a10, dark: 0x3d414c, darker: 0x25272e, grey: 0x8a8f98, glass: 0xbfeaf5, skin: 0xf2b98a, tape: 0xf0cf50, lamp: 0xfff2a0};

const SHAPES = {
  // stubby and cheerful, a dome with the miner in it
  cinder(v, f) {
    v.box(-5, 0, -9, 5, 5, 8, C.cream); v.box(-3, 0, 9, 3, 4, 11, C.cream); v.box(-2, 1, 12, 2, 3, 12, C.cream);
    v.box(-5, 0, -9, 5, 1, 8, C.teal); v.box(-3, 0, 9, 3, 0, 11, C.teal);
    for (const s of [-1, 1]) { v.box(s * 5, 2, -9, s * 5, 2, 8, C.teal); v.box(s * 5, 1, 0, s * 5, 3, 3, C.orange); v.box(s * 5, 1, -7, s * 5, 2, -5, C.orange); v.box(s * 6, 1, -8, s * 9, 2, -2, C.teal); v.box(s * 9, 1, -8, s * 9, 3, -5, C.orange); }
    v.box(-4, 5, -7, 4, 6, 4, C.teal); v.box(-5, 5, -2, 5, 5, -1, C.tape);
    for (const [x, y, z] of [[4, 5, 5], [-5, 3, -4], [3, 5, -5]]) v.clear(x, y, z);
    for (const s of [-1, 1]) { v.box(s * 4 - 1, 1, -12, s * 4 + 1, 4, -10, C.dark); v.box(s * 4 - 1, 1, -10, s * 4 + 1, 4, -9, C.teal); v.box(s * 4 - 1, 2, -13, s * 4 + 1, 3, -13, C.darker); f.engine(s * 4, 2, -14); }
    v.box(-1, 1, 13, 1, 2, 15, C.grey); v.box(-1, 0, 16, 1, 2, 16, C.orange); v.box(0, 1, 17, 0, 1, 18, C.orange);
    return {turret: [0, 6, 7, 1], cockpit: true, lamps: [[-4, 3, 10], [4, 3, 10]]};
  },
  // thin and long, two big engines
  kite(v, f) {
    v.box(-2, 0, -10, 2, 3, 13, C.white); v.box(-1, 0, 14, 1, 2, 18, C.white); v.box(0, 1, 19, 0, 1, 20, C.orange);
    v.box(-2, 0, -10, 2, 1, 13, C.teal); v.box(-1, 4, 0, 1, 5, 4, C.glass);
    for (const s of [-1, 1]) {
      v.box(s * 4, 0, -14, s * 6, 4, -2, C.cream); v.box(s * 4, 0, -14, s * 6, 1, -2, C.teal); v.box(s * 4, 5, -12, s * 6, 5, -4, C.orange);
      v.box(s * 4, 1, -17, s * 6, 3, -15, C.darker); v.box(s * 4, 1, -15, s * 6, 3, -14, C.dark); f.engine(s * 5, 2, -18);
      v.box(s * 3, 1, -8, s * 3, 2, -4, C.grey); v.box(s * 3, 1, -5, s * 3, 1, 6, C.teal);
    }
    return {turret: [0, 4, 8, .8], lamps: [[-2, 3, 12], [2, 3, 12]]};
  },
  // wide, short and heavy
  maul(v, f) {
    v.box(-8, 0, -8, 8, 6, 8, C.orange); v.box(-5, 0, 9, 5, 4, 11, C.orange); v.box(-8, 0, -8, 8, 1, 8, C.orangeD); v.box(-6, 6, -6, 6, 7, 6, C.cream);
    for (const s of [-1, 1]) { v.box(s * 9, 1, -6, s * 10, 5, 6, C.dark); v.box(s * 9, 6, -6, s * 10, 6, 6, C.grey); v.box(s * 3, 7, 7, s * 4, 8, 9, C.dark); }
    v.box(-5, 1, 12, 5, 3, 12, C.dark); v.box(-4, 3, -2, 4, 5, 2, C.teal);
    v.box(-6, 1, -12, 6, 5, -9, C.dark); v.box(-6, 1, -9, 6, 5, -9, C.tealD);
    for (const x of [-4, 0, 4]) { v.box(x - 1, 2, -14, x + 1, 4, -13, C.darker); f.engine(x, 3, -15); }
    for (const [x, y, z] of [[-7, 6, 4], [7, 6, -3]]) v.clear(x, y, z);
    return {turret: [0, 8, 1, 1.5], lamps: [[-6, 4, 11], [6, 4, 11]]};
  },
  // swept wings, three barrels
  heron(v, f) {
    v.box(-2, 0, -8, 2, 4, 12, C.teal); v.box(-1, 0, 13, 1, 3, 15, C.teal); v.box(-2, 0, -8, 2, 0, 12, C.tealD); v.box(-1, 5, -2, 1, 5, 2, C.glass);
    for (let z = -8; z <= 3; z++) { const hw = 15 - Math.round((z + 8) * 1.05); for (const s of [-1, 1]) v.box(s * 3, 1, z, s * hw, 2, z, z < -2 ? C.cream : C.white); }
    for (const s of [-1, 1]) { v.box(s * 12, 1, -3, s * 15, 3, 9, C.dark); v.box(s * 13, 1, 9, s * 14, 2, 11, C.orange); v.box(s * 8, 3, -6, s * 9, 3, 0, C.orange); v.box(s * 3, 2, -8, s * 4, 3, -8, C.darker); f.engine(s * 3.5, 2, -9); }
    v.box(-1, 1, 16, 1, 2, 17, C.orange);
    return {turret: [0, 5, 4, 1], barrels: true, lamps: [[-14, 2, 12], [14, 2, 12]]};
  },
  // DIGGER: a drill as wide as its body, tracks down both sides
  mole(v, f) {
    v.box(-6, 0, -10, 6, 6, 4, C.tape); v.box(-6, 0, -10, 6, 1, 4, C.dark); v.box(-4, 7, -7, 4, 8, -1, C.orange); v.box(-3, 7, 0, 3, 8, 1, C.glass);
    for (let z = -9; z < 4; z += 4) v.box(-6, 6, z, 6, 6, z + 1, C.dark);   // hazard stripes
    for (let i = 0; i < 9; i++) { const r = 5.6 - i * .62; for (let x = -6; x <= 6; x++) for (let y = -3; y <= 9; y++) if (Math.hypot(x, y - 3) < r) v.set(x, y, 5 + i, (Math.floor((Math.atan2(y - 3, x) / 6.283 + 1) * 5 + i * .5) & 1) ? C.grey : C.white); }
    v.box(0, 3, 14, 0, 3, 15, C.orange);
    for (const s of [-1, 1]) { v.box(s * 7, -1, -11, s * 9, 3, 3, C.darker); for (let z = -10; z < 3; z += 3) v.box(s * 7, 4, z, s * 9, 4, z + 1, C.dark); v.box(s * 4 - 1, 2, -13, s * 4 + 1, 4, -11, C.dark); f.engine(s * 4, 3, -14); }
    return {turret: [0, 9, -4, .8], lamps: [[-5, 5, 5], [5, 5, 5]]};
  },
  // LONG SHOT: all barrel, with a scope and a small tail
  needle(v, f) {
    v.box(-2, 0, -12, 2, 3, 6, C.white); v.box(-2, 0, -12, 2, 0, 6, C.tealD); v.box(-1, 1, 7, 1, 2, 16, C.teal); v.box(0, 1, 17, 0, 2, 27, C.grey); v.box(-1, 1, 24, 1, 2, 25, C.dark); v.box(0, 1, 28, 0, 2, 28, C.orange);
    v.box(-1, 5, -4, 1, 6, 5, C.dark); v.box(-1, 5, 6, 1, 6, 6, C.glass); v.box(0, 4, -2, 0, 4, 3, C.grey);
    for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) v.box(s * (3 + k), 1, -12 - Math.floor(k * .4), s * (3 + k), 1, -5 - k, k > 5 ? C.orange : C.cream); v.box(s * 10, 1, -15, s * 10, 4, -12, C.orange); v.box(s * 2, 1, -14, s * 2 + s, 3, -13, C.dark); f.engine(s * 2.5, 2, -15); }
    return {turret: [0, 3, -9, .7], lamps: [[-1, 3, 8], [1, 3, 8]]};
  },
  // BLUNDERBUS: a school bus with a trumpet on the front
  blunder(v, f) {
    v.box(-6, 0, -13, 6, 8, 7, C.tape); v.box(-6, 9, -12, 6, 9, 6, C.cream); v.box(-6, 2, -13, 6, 2, 7, C.dark); v.box(-5, 0, 8, 5, 4, 10, C.tape); v.box(-5, 5, 8, 5, 7, 8, C.glass);
    for (let z = -11; z < 6; z += 4) for (const s of [-1, 1]) v.box(s * 6, 5, z, s * 6, 7, z + 2, C.glass);
    for (let i = 0; i < 6; i++) { const r = 1.6 + i * .75; for (let x = -6; x <= 6; x++) for (let y = -3; y <= 8; y++) { const d = Math.hypot(x, y - 2.5); if (d < r && d > r - 1.7) v.set(x, y, 11 + i, i > 3 ? C.orange : C.grey); } }
    for (const s of [-1, 1]) { for (const z of [-9, 3]) v.box(s * 7, -1, z - 2, s * 7, 3, z + 2, C.darker); v.box(s * 3 - 1, 2, -16, s * 3 + 1, 4, -14, C.dark); f.engine(s * 3, 3, -17); v.box(s * 5, 9, 4, s * 5, 10, 5, C.orange); }
    return {turret: [0, 10, -2, 1.1], lamps: [[-4, 3, 11], [4, 3, 11]]};
  },
  // HORNET: stripes, glass wings and a sting
  hornet(v, f) {
    for (let z = -14; z <= 12; z++) { const r = z < -2 ? 5.4 - Math.abs(z + 7) * .42 : z < 5 ? 4 - Math.abs(z - 1) * .15 : 4.4 - Math.abs(z - 8) * .5, c = z < -2 ? (Math.floor((z + 14) / 2) & 1 ? C.darker : C.tape) : z < 5 ? C.orange : C.tape; for (let x = -6; x <= 6; x++) for (let y = -3; y <= 9; y++) if (Math.hypot(x, (y - 3) * 1.1) < r) v.set(x, y, z, c); }
    v.box(0, 3, -18, 0, 3, -15, C.white); for (const s of [-1, 1]) { v.box(s * 2, 4, 11, s * 3, 6, 12, C.darker); v.box(s * 1, 6, 12, s * 2, 7, 15, C.dark);
      for (let k = 0; k < 13; k++) { v.box(s * (4 + k), 5, 4 - Math.round(k * .45), s * (4 + k), 5, 7 - Math.round(k * .25), C.glass); if (k < 9) v.box(s * (4 + k), 5, -3 - Math.round(k * .8), s * (4 + k), 5, 0 - Math.round(k * .55), C.glass); }
      v.box(s * 5, 0, 1, s * 7, 2, 8, C.dark); v.box(s * 6, 1, 9, s * 6, 1, 10, C.orange); f.engine(s * 5, 1, 0); }
    return {turret: [0, 7, 1, .8], lamps: [[-3, 3, 13], [3, 3, 13]]};
  },
  // DISCO BALL: a ball of mirrors on a belt of guns
  disco(v, f) {
    const M = [0xff5adc, 0x3fe6ff, 0xffd84a, 0x9a6cff, C.white, C.white]; for (let x = -8; x <= 8; x++) for (let y = -6; y <= 10; y++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, y - 2, z); if (d < 8.3 && d > 6) v.set(x, y, z, M[Math.abs(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 3 + Math.floor(z / 2) * 5) % 6]); }
    for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) { const d = Math.hypot(x, z); if (d > 8 && d < 11.2) v.box(x, 1, z, x, 2, z, d > 10 ? C.orange : C.dark); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = Math.round(Math.cos(a) * 12), z = Math.round(Math.sin(a) * 12); v.box(x - 1, 1, z - 1, x + 1, 3, z + 1, k === 2 ? C.white : C.grey); }
    for (const s of [-1, 1]) f.engine(s * 4, 1, -12);
    return {turret: [0, 11, 0, .9], lamps: [[-3, 2, 13], [3, 2, 13]]};
  },
  // GOLD TOOTHPICK: two gold rails and a very long point
  rail(v, f) {
    const G = 0xf2c230, GD = 0xb88410; v.box(-3, 0, -14, 3, 4, 2, C.dark); v.box(-2, 5, -10, 2, 6, -3, G); v.box(-1, 5, -2, 1, 6, 0, C.glass);
    for (const s of [-1, 1]) { v.box(s * 2, 1, 3, s * 2, 3, 24, G); v.box(s * 3, 1, 3, s * 3, 2, 12, GD); for (let z = 5; z < 24; z += 5) v.box(s * 3, 2, z, s * 3, 3, z + 1, 0x3fe6ff); for (let k = 0; k < 9; k++) v.box(s * (4 + k), 1, -14 - Math.floor(k * .3), s * (4 + k), 2, -4 - k, k > 6 ? C.orange : G); v.box(s * 3 - 1, 1, -17, s * 3 + 1, 3, -15, C.darker); f.engine(s * 3, 2, -18); }
    v.box(0, 2, 3, 0, 2, 30, 0xfff2a0); v.box(-1, 1, 25, 1, 3, 25, GD); v.box(0, 2, 31, 0, 2, 33, C.white);
    return {turret: [0, 7, -7, .7], lamps: [[-2, 3, 4], [2, 3, 4]]};
  },
  // MONEY GRABBER: a crab with two great claws and its eyes on stalks
  crab(v, f) {
    const R = 0xd8442a, RD = 0x9c2c1c; for (let x = -11; x <= 11; x++) for (let y = 0; y <= 7; y++) for (let z = -9; z <= 6; z++) if (Math.hypot(x / 11.4, (y - 2) / 6, (z + 1) / 8.6) < 1) v.set(x, y, z, y < 2 ? RD : R);
    for (const s of [-1, 1]) {
      v.box(s * 9, 2, 4, s * 12, 4, 8, RD); v.box(s * 10, 1, 9, s * 15, 5, 13, R); v.box(s * 13, 1, 14, s * 15, 5, 19, R); v.box(s * 9, 1, 14, s * 10, 5, 17, R); v.box(s * 12, 2, 18, s * 12, 4, 19, C.cream); v.box(s * 11, 2, 15, s * 11, 4, 16, C.cream);   // the claws, open
      v.box(s * 3, 7, 4, s * 3, 10, 4, RD); v.box(s * 2, 10, 4, s * 4, 12, 6, C.white); v.box(s * 3, 11, 7, s * 3, 11, 7, C.darker);
      for (const z of [-7, -3, 1]) { v.box(s * 11, 1, z, s * 14, 2, z + 1, R); v.box(s * 14, -1, z, s * 14, 1, z + 1, RD); } v.box(s * 4 - 1, 2, -12, s * 4 + 1, 5, -9, C.dark); f.engine(s * 4, 3, -13);
    }
    v.box(-3, 3, 6, 3, 3, 7, C.darker); v.box(-2, 8, -4, 2, 8, 0, 0x7dff6a);
    return {turret: [0, 8, -3, 1.1], lamps: [[-6, 3, 7], [6, 3, 7]]};
  },
  // a tiered fortress with four engines
  bastion(v, f) {
    v.box(-9, 0, -10, 9, 8, 10, C.cream); v.box(-6, 9, -7, 6, 11, 7, C.cream); v.box(-3, 12, -3, 3, 12, 3, C.grey); v.box(-9, 0, -10, 9, 1, 10, C.tealD);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { v.box(sx * 9, 0, sz * 9, sx * 10, 12, sz * 10, C.dark); v.box(sx * 9, 12, sz * 9, sx * 10, 12, sz * 10, C.orange); }
    v.box(-9, 4, -10, 9, 5, -10, C.teal); v.box(-9, 4, 10, 9, 5, 10, C.teal); v.box(-4, 1, 11, 4, 6, 12, C.dark); v.box(-2, 2, 12, 2, 4, 13, C.orange);
    for (let i = 0; i < 4; i++) { const x = -7 + i * 5; v.box(x - 1, 1, -14, x + 1, 5, -11, C.dark); v.box(x - 1, 1, -11, x + 1, 5, -11, C.teal); f.engine(x, 3, -15); }
    return {turret: [0, 13, 0, 1.7], twin: true, lamps: [[-8, 6, 11], [8, 6, 11]]};
  },
};

SHAPES.guard = function (v, f) {   // the little guard drone: a core cube, four arms with rotor blocks, a nose gun
  v.box(-2, 0, -3, 2, 3, 3, C.cream); v.box(-2, 0, -3, 2, 0, 3, C.teal); v.box(-1, 3, -1, 1, 4, 1, C.orange); v.box(-1, 1, 4, 1, 2, 5, C.grey);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { v.box(sx * 3, 2, sz * 3, sx * 6, 2, sz * 3, C.dark); v.box(sx * 6 - (sx < 0 ? 1 : 0), 3, sz * 3 - 1, sx * 6 + (sx < 0 ? 0 : 1), 3, sz * 3 + 1, C.orange); }
  f.engine(0, 1, -4);
  return {turret: [0, 4, 0, .6], lamps: [[-2, 2, 4], [2, 2, 4]]};
};
export const CLASS_LOOK = Object.keys(SHAPES);

export function shipModel(T, cls) {
  const shape = SHAPES[cls] || SHAPES.cinder;
  const sortBox = (o) => { const b = Vox.prototype.box; o.box = (x0, y0, z0, x1, y1, z1, c) => b.call(o, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), c); return o; };
  const v = sortBox(new Vox()), engines = [];
  const f = {engine(x, y, z) { engines.push([x, y, z]); }};
  const info = shape(v, f);
  // the turret: a hub block, a head and a barrel, built around its own pivot
  const [tx, ty, tz, ts] = info.turret, t = sortBox(new Vox()), L = Math.round(3 + 2 * ts);
  t.box(-1, 0, -1, 1, 0, 1, C.darker); t.box(-1, 1, -1, 1, 2, 1, C.dark); t.box(-1, 3, -1, 1, 3, 0, C.grey);
  if (info.twin) { t.box(-2, 1, 0, -2, 2, L, C.grey); t.box(2, 1, 0, 2, 2, L, C.grey); t.box(-2, 1, L + 1, -2, 2, L + 1, C.orange); t.box(2, 1, L + 1, 2, 2, L + 1, C.orange); }
  else if (info.barrels) { for (const x of [-2, 0, 2]) { t.box(x, 1, 1, x, 1, L, C.grey); t.box(x, 1, L + 1, x, 1, L + 1, C.orange); } }
  else { t.box(0, 1, 1, 0, 2, L, C.grey); t.box(0, 1, L + 1, 0, 2, L + 1, C.orange); }
  const b = v.bounds(), len = b.max[2] - b.min[2] + 1, size = (cls === 'guard' ? 1 : 2) / len;
  const ox = -(b.min[0] + b.max[0] + 1) / 2 * size, oy = -(b.min[1] + b.max[1] + 1) / 2 * size, oz = -(b.min[2] + b.max[2] + 1) / 2 * size;
  const mat = () => new T.MeshLambertMaterial({vertexColors: true, color: 0xc4c4c4});
  const g = new T.Group(); g.add(new T.Mesh(v.geometry(T, {size, jitter: .06, seed: 3, center: true}), mat()));
  const tg = t.geometry(T, {size: size * ts, jitter: .04, seed: 7, center: false}); tg.translate(-.5 * size * ts, 0, -.5 * size * ts);
  const turret = new T.Mesh(tg, mat()); turret.name = 'turret'; turret.position.set(ox + (tx + .5) * size, oy + ty * size, oz + (tz + .5) * size); turret.userData.base = turret.position.clone(); turret.userData.unit = size * ts;
  const fl = new T.Mesh(new T.BoxGeometry(size * ts * 2.4, size * ts * 2.4, size * ts * 2.6), new T.MeshBasicMaterial({color: 0xfff2a0, toneMapped: false})); fl.position.set(0, 1.5 * size * ts, (L + 3) * size * ts); fl.visible = false; fl.name = 'flash'; turret.add(fl); g.add(turret);
  // flames: a box per engine, pivoted at the nozzle so the group can stretch backwards (view3d scales the group named 'flames')
  const flames = new T.Group(); flames.name = 'flames';
  for (const [x, y, z] of engines) {
    const p = [ox + (x + .5) * size, oy + y * size, oz + z * size];
    const a = new T.Mesh(new T.BoxGeometry(size * 2.2, size * 1.6, size * 5).translate(0, 0, -size * 2.5), new T.MeshBasicMaterial({color: 0xff8a1c, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false})); a.position.set(...p);
    const c = new T.Mesh(new T.BoxGeometry(size, size * .8, size * 3.6).translate(0, 0, -size * 1.8), new T.MeshBasicMaterial({color: 0xfff2b0, toneMapped: false})); c.position.set(...p); flames.add(a, c);
  }
  g.add(flames);
  // lamps on the nose: view3d colours them in the owner's light
  const lamps = new T.Group(); lamps.name = 'lamps';
  for (const [x, y, z] of info.lamps || []) { const l = new T.Mesh(new T.BoxGeometry(size * 1.4, size * 1.4, size * 1.4), new T.MeshBasicMaterial({color: C.lamp, toneMapped: false})); l.position.set(ox + (x + .5) * size, oy + y * size, oz + (z + .5) * size); lamps.add(l); }
  g.add(lamps);
  if (info.cockpit) {   // the Rustbucket's glass dome with the miner's head
    const gl = sortBox(new Vox()), hd = sortBox(new Vox()), cy = 6;
    for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, y, z * .9); if (d >= 4.1 && d <= 5.2) gl.set(x, y, z, 0xcff4ff); }
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { if (Math.hypot(x, y, z) > 3.3) continue; hd.set(x, y, z, y >= 1 ? C.orange : C.skin); }
    hd.box(-3, 3, -1, 3, 3, 1, C.orange); hd.set(-1, 0, 3, 0x1a1a22); hd.set(1, 0, 3, 0x1a1a22); hd.set(0, -1, 3, 0xb8665a); hd.set(0, 0, 3, 0xe0a070);
    const glass = new T.Mesh(gl.geometry(T, {size, jitter: 0, seed: 1, center: false}), new T.MeshLambertMaterial({vertexColors: true, transparent: true, opacity: .26, depthWrite: false})); glass.position.set(ox, oy + cy * size, oz - size); glass.name = 'glass'; glass.renderOrder = 2;
    const head = new T.Mesh(hd.geometry(T, {size, jitter: .04, seed: 5, center: true}), new T.MeshLambertMaterial({vertexColors: true})); head.position.set(ox + .5 * size, oy + (cy + 2.5) * size, oz - .5 * size); head.name = 'head';
    g.add(glass, head);
  }
  g.userData.size = size; return g;
}
