// The same match seen through a low camera, drawn with the ships' and rocks' own Meshy models (3d/*.glb, see ART.md).
// Drawing only, no rules. index.html owns the game and everything written over the picture; this owns the WebGL layer
// underneath and can say where a point of the arena lands on the screen.
import * as T from './3d/lib/three.module.min.js';
import {GLTFLoader} from './3d/lib/GLTFLoader.js';
import {MeshoptDecoder} from './3d/lib/meshopt_decoder.module.js';
import {make as makePlanets} from './planet3d.js';
import {shipModel} from './ship3d.js';
import {buildingModel} from './bldg3d.js';
import {rockModel} from './rock3d.js';
import {makeChipper, carryRocks} from './chip3d.js';
import {makeJuice} from './juice3d.js';
import {makeFinish} from './finish3d.js';
import {Vox as VoxB} from './voxel.js';
import {makeRock} from './carve/carve.js';
import {RockMesh, Chips, rockMaterial} from './carve/three.js';   // B1b: core/carve (anchor-demo 9958dda4), one cut-for-real section per giant
const BUILDINGS = {bay: .5, tower: .46, yard: .46};   // the real models that stand on a planet (Tripo: base-station, defence-turret, colony-station-v2), as a fraction of the planet's radius
const VOX = new Set(['cinder', 'kite', 'maul', 'heron', 'bastion', 'mole', 'needle', 'blunder', 'hornet', 'disco', 'rail', 'crab', 'guard']);   // the block-built hulls of ship3d.js, one block size, one palette
const HULLS = new Set(['cinder', 'kite', 'maul', 'heron', 'bastion', 'mole', 'needle', 'blunder', 'hornet', 'disco', 'rail', 'crab']);

const SIZE = {cinder: 22, kite: 30, maul: 26, heron: 29, bastion: 32, mole: 27, needle: 33, blunder: 29, hornet: 31, disco: 26, rail: 38, crab: 31, drone: 11, guard: 25}; // half the hull's longest side, in arena units (the models are 2 long; guard.glb is 1 long, so its number is the whole side)
const FAR = 2300;
const UNIT = {cinder: 2, kite: 2, maul: 2, heron: 2, bastion: 2, mole: 2, needle: 2, blunder: 2, hornet: 2, disco: 2, rail: 2, crab: 2, guard: 1};   // models made by Tripo (+Z front); the older ones (rocks, the gunner's cannon) are left as they were
const PAINT = {cinder: 0xf0a060, kite: 0x7cc4f0, maul: 0xe0604e, heron: 0x86d890, bastion: 0xe0c868, mole: 0xf0cf50, needle: 0x9fd8ff, blunder: 0xf0cf50, hornet: 0xffc83a, disco: 0xff8ae0, rail: 0xf2c230, crab: 0xe06a50};   // toy paint per hull
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => k * k * (3 - 2 * k);
const turnTo = (from, to) => ((to - from + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const file = (p) => new URL('./3d/' + p, import.meta.url).href;

// online a captain who leaves takes their world along: a planet and its buildings are seen only while their world is there, whatever its place in the list
export function hideGone(worlds, planets, bld) {
  const here = new Set(worlds.map((p) => p.id));
  for (const id in planets) if (!here.has(id)) planets[id].visible = false;
  for (const id in bld) bld[id].root.visible = planets[id].visible;
}

export async function make(S, art, before, theme = {}) {   // theme: a world's table (themes.js); D: how it looks, null in space
  const canvas = document.createElement('canvas');
  canvas.id = 'c3';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:none;background:#04050c;pointer-events:none';
  const R = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); // throws where there is no WebGL: the caller says so
  before.parentNode.insertBefore(canvas, before); before.style.position = 'relative'; // both layers paint in page order: the models, then what is written over them
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.4;
  const phone = matchMedia('(pointer: coarse)').matches, D = theme.look ? (await import(theme.look)).make(T, S, theme.w, theme, {phone}) : null, gy = D ? D.at : () => 0, TC = theme.cam || {};
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
  const scene = new T.Scene(), sky = new T.Group(), cam = new T.PerspectiveCamera(52, 1, 2, 6000);
  scene.add(sky);
  scene.background = new T.Color(0x0e1240);
  scene.add(new T.HemisphereLight(0xa8c0ff, 0x6a4a8a, 2.1));
  const key = new T.DirectionalLight(0xffd2a0, 4.6); key.position.set(-500, 700, -300); scene.add(key);
  const rim = new T.DirectionalLight(0x8f78ff, 2.8); rim.position.set(600, 180, 500); scene.add(rim);
  const FIN = D ? null : makeFinish(T, key.position), made3 = (o, kind) => { if (FIN) o.traverse((x) => { if (x.isMesh && x.material.isMeshLambertMaterial && !x.material.transparent && x.name !== 'head') FIN.on(x.material, kind); }); return o; };   // metal, rock and gem: how each takes the light (finish3d.js)

  // the sky: the repo's own nebula and galaxy pictures, far off, and the arena's stars
  const tex = new T.TextureLoader();
  let skyWait = 0, baked = !!D;   // nebula pictures still on their way; when all are in, the whole sky becomes one picture (bakeSky)
  const shifted = (name, deg, bright) => { skyWait++;   // the repo's own nebula pictures, turned from orange to blue-violet
    const c = document.createElement('canvas'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; c.width = c.height = 4;
    const im = new Image(); im.onload = () => { c.width = c.height = 1024; const g = c.getContext('2d'); g.filter = `hue-rotate(${deg}deg) saturate(1.6) brightness(${bright})`; g.drawImage(im, 0, 0, 1024, 1024); t.needsUpdate = true; skyWait--; }; im.src = file(`sky-${name}.webp`); return t;
  };
  const hang = (name, yaw, lift, size, strength, deg = 215, bright = 1.7) => { if (D) return;
    const s = new T.Sprite(new T.SpriteMaterial({map: shifted(name, deg, bright), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, opacity: strength, toneMapped: false}));
    s.position.set(Math.cos(yaw) * 3600, lift, Math.sin(yaw) * 3600); s.scale.set(size, size, 1); s.renderOrder = -10; sky.add(s);
  };
  hang('nebula_a', 0.3, 420, 4300, .95); hang('galaxy_a', 1.55, 700, 2500, .85, 190); hang('nebula_b', 2.65, 200, 4700, 1, 250);
  hang('galaxy_b', 3.75, 820, 2700, .8, 200); hang('nebula_a', 4.55, -500, 3600, .7, 260); hang('nebula_b', 5.5, 600, 3900, .85, 205);
  {   // soft clouds of colour at different heights, for depth
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const soft = new T.CanvasTexture(c); let sd = 5; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (const [col, n] of [[0x5a6cff, 7], [0x9a5cff, 7], [0x2fb8e8, 5], [0xe05ad8, 4]]) for (let i = 0; i < n; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({map: soft, color: col, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, opacity: .28 + rr() * .22, toneMapped: false})), a = rr() * 6.283, sz = 1500 + rr() * 2600;
      sp.position.set(Math.cos(a) * 3500, (rr() - .5) * 2600, Math.sin(a) * 3500); sp.scale.set(sz, sz * (.5 + rr() * .5), 1); sp.renderOrder = -11; sky.add(sp);
    }
  }
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.45, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  {
    const n = 1400, at = new Float32Array(n * 3); let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = rnd() * 2 - 1, q = Math.sqrt(1 - y * y); at.set([Math.cos(a) * q * 4000, y * 4000, Math.sin(a) * q * 4000], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3));
    sky.add(new T.Points(g, new T.PointsMaterial({color: 0xcfe0ff, size: 3, sizeAttenuation: false, map: dot, alphaTest: .02, transparent: true, opacity: .8, depthWrite: false, toneMapped: false})));
    for (const [col, sz, cnt] of [[0xffd9a0, 6, 160], [0x9fd8ff, 7, 120], [0xffffff, 10, 40]]) { // bigger warm, cool and bright stars
      const at2 = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) { const a = rnd() * 6.283, y = rnd() * 2 - 1, q = Math.sqrt(1 - y * y); at2.set([Math.cos(a) * q * 3900, y * 3900, Math.sin(a) * q * 3900], i * 3); }
      const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.BufferAttribute(at2, 3));
      sky.add(new T.Points(g2, new T.PointsMaterial({color: col, size: sz, sizeAttenuation: false, map: dot, alphaTest: .02, transparent: true, opacity: .95, depthWrite: false, toneMapped: false})));
    }
  }

  if (D) { scene.remove(sky); D.stage({T, scene, R, cam, lights: scene.children.filter((o) => o.isLight)}); }
  // The clouds and nebulae are some thirty big see-through sheets, a lot of painting for a phone every frame, and they never change: once their
  // pictures are in, they are drawn once in six directions and hung as one cube round the scene. The stars stay points, so they stay sharp.
  function bakeSky() {
    baked = true; const N = Math.min(1024, R.capabilities.maxCubemapSize || 1024), hid = scene.children.filter((o) => o.visible && o !== sky && !o.isLight), stars = sky.children.filter((o) => o.isPoints), at = sky.position.clone();
    for (const o of [...hid, ...stars]) o.visible = false; sky.position.set(0, 0, 0);
    // a sprite turns with whoever looks, so it would not meet itself where two of the six pictures join: for the pictures each one is a flat sheet facing the middle
    const flat = new T.PlaneGeometry(1, 1), sheets = sky.children.filter((o) => o.isSprite).map((o) => {
      const u = o.material, m = new T.Mesh(flat, new T.MeshBasicMaterial({map: u.map, color: u.color, transparent: true, opacity: u.opacity, blending: u.blending, depthWrite: false, depthTest: u.depthTest, fog: false, toneMapped: u.toneMapped, side: T.DoubleSide}));
      m.position.copy(o.position); m.scale.copy(o.scale); m.renderOrder = o.renderOrder; m.lookAt(0, 0, 0); m.rotateZ(u.rotation); o.visible = false; return m;
    }); for (const m of sheets) sky.add(m);
    const q = new T.PerspectiveCamera(90, 1, 1, 9000), size = R.getSize(new T.Vector2()), pr = R.getPixelRatio(), faces = []; R.setPixelRatio(1); R.setSize(N, N, false);
    for (const [to, up] of [[[-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]]) {   // a cube picture is seen from the inside: x is mirrored
      q.up.set(...up); q.lookAt(...to); R.render(scene, q); const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(R.domElement, 0, 0); faces.push(c);
    }
    const t = new T.CubeTexture(faces); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; scene.background = t;
    for (const m of sheets) { sky.remove(m); m.material.dispose(); } flat.dispose();
    for (const o of [...sky.children]) if (o.isSprite) { sky.remove(o); o.material.map?.dispose(); o.material.dispose(); }
    for (const o of [...hid, ...stars]) o.visible = true; sky.position.copy(at); R.setPixelRatio(pr); R.setSize(size.x, size.y, false);
  }

  // models, fetched when first wanted
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), models = {}, pending = {};
  function want(name) {
    { const rm = /^rock(\d+)(_hi|_lo|_far)?$/.exec(name); if (rm) return pending[name] ||= Promise.resolve().then(() => (models[name] = D?.rock(+rm[1]) || (D ? D.trim : (m) => made3(m, 'rock'))(rockModel(T, +rm[1], rm[2] === '_far' ? 'far' : rm[2] === '_lo', theme.stone, theme.ore, theme.stoneGlow, !D)))); }
    if (VOX.has(name)) return pending[name] ||= Promise.resolve().then(() => (models[name] = D?.ship(name) || shipModel(T, name)));
    return pending[name] ||= loader.loadAsync(file(name + '.glb')).then((g) => {
      g.scene.traverse((o) => { if (o.isMesh) { const m = o.material; m.metalness = Math.min(m.metalness, .3); if (name.startsWith('rock')) { m.color.setRGB(1.6, 1.38, 1.1); m.emissive = new T.Color(0x241a38); } if (m.map) m.map.anisotropy = 4; o.frustumCulled = true; } });
      if (UNIT[name]) {   // the Tripo hulls arrive at any size, +Z front: bring the length to the number the game expects (ships 2 long, the guard 1) and centre them
        const box = new T.Box3().setFromObject(g.scene), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), k = UNIT[name] / size.z, wrap = new T.Group();
        g.scene.position.sub(mid); g.scene.scale.multiplyScalar(k); g.scene.position.multiplyScalar(k); wrap.add(g.scene); models[name] = wrap; return wrap;
      }
      if (BUILDINGS[name] || name === 'raider') { const box = new T.Box3().setFromObject(g.scene), sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), k = name === 'raider' ? 1 / Math.max(sz.x, sz.z) : 1 / sz.y, wrap = new T.Group(); g.scene.position.set(-c.x, -box.min.y, -c.z); g.scene.scale.setScalar(1); const inner = new T.Group(); inner.add(g.scene); inner.scale.setScalar(k); wrap.add(inner); models[name] = wrap; return wrap; }
      models[name] = g.scene; return g.scene;
    }, (e) => { delete pending[name]; throw e; });
  }
  // a pool of copies per model: online the game's objects are new on every message, so nothing is kept by object
  const pools = {}, used = {}, looks = new Map();
  function tinted(mat, colour, strength, name) {
    const k = mat.uuid + colour + strength + name; let m = looks.get(k);
    if (!m) {
      m = mat.clone(); m.userData.finish = 0;    // hulls take a share of their captain's colour: chunky toy paint, not grey metal
      const c = new T.Color().setStyle(colour);
      m.onBeforeCompile = (sh) => { // the captain's colour on the edges of the hull, as the sprites carry it in their rim
        sh.uniforms.uRim = {value: c.multiplyScalar(strength)};
        sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRim * pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.5);');
      };
      m.customProgramCacheKey = () => 'rim'; if (FIN && VOX.has(name) && m.isMeshLambertMaterial && !m.transparent) FIN.on(m, 'metal');
      looks.set(k, m);
    }
    return m;
  }
  // gems growing out of the rocks, glowing in strong colours: this is what to shoot
  const GEM = [0x3fe6ff, 0xff5adc, 0x7dff6a], gemGeo = {}, gemMat = GEM.map((c) => new T.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: 1.9, roughness: .25, flatShading: true, toneMapped: false}));
  const blockGem = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}); if (D) D.cut(blockGem); else FIN.on(blockGem, 'gem');
  function gems(name, r) {
    if (gemGeo[name]) return gemGeo[name];
    const pos = [], nor = [], q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), m4 = new T.Matrix4(), nm = new T.Matrix3(); let sd = name.length * 17 + 3; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 6; i++) {
      const d = new T.Vector3(rr() - .5, rr() - .1, rr() - .5).normalize(), big = i === 0 ? 1.4 : 1, geo = new T.OctahedronGeometry(.5, 0);
      q.setFromUnitVectors(up, d); m4.compose(d.clone().multiplyScalar(r * .66), q, new T.Vector3(r * .84 * big, r * 1.12 * big, r * .84 * big)); geo.applyMatrix4(m4);
      pos.push(...geo.attributes.position.array); nor.push(...geo.attributes.normal.array);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return gemGeo[name] = g;
  }
  function take(name, colour, strength = 1.3) {
    const src = models[name]; if (!src) { want(name).catch(() => {}); return null; }
    const id = name + (colour || ''), pool = pools[id] ||= [], n = used[id] = (used[id] || 0) + 1;
    let o = pool[n - 1];
    if (!o) {
      o = new T.Group(); const inner = src.clone(true); o.add(inner); o.userData.inner = inner;
      if (colour && !src.userData.gems) inner.traverse((x) => { if (x.isMesh && !x.userData.keep) x.material = tinted(x.material, colour, strength, name); });
      if (UNIT[name] && name !== 'guard' && !VOX.has(name)) { const ol = []; inner.traverse((x) => { if (x.isMesh) ol.push(x); }); for (const x of ol) { const h = new T.Mesh(x.geometry, outline()); h.renderOrder = -1; x.add(h); } }   // a dark outline round every hull: the toy look
      if (VOX.has(name)) {   // the nose lamps burn in the owner's colour
        const lc = colour ? new T.Color().setStyle(colour) : new T.Color(0x6fe0ff); inner.getObjectByName('lamps')?.children.forEach((l) => { l.material = new T.MeshBasicMaterial({color: lc, toneMapped: false}); });
      }
      if (name === 'raider') { const lg = new T.SphereGeometry(.05, 8, 6), lm = new T.MeshBasicMaterial({color: 0xff2a1a, toneMapped: false}); for (const [x, z] of [[-.3, .2], [.3, .2], [0, -.35]]) { const l = new T.Mesh(lg, lm); l.position.set(x, .12, z); inner.add(l); } }
      if (name.startsWith('rock')) { const bb = new T.Box3().setFromObject(src), r = Math.max(...bb.getSize(new T.Vector3()).toArray()) / 2, ti = Math.max(0, ['#7aa8e0', '#6f95c8', '#c8946a'].indexOf(colour)); o.add(src.userData.gems ? new T.Mesh(src.userData.gems, blockGem) : new T.Mesh(gems(name, r), gemMat[ti])); }
      o.rotation.order = 'YXZ'; scene.add(o); pool.push(o);
    }
    o.visible = true; return o;
  }
  // the guard ships: up to a few dozen at once, so all of them together are three draw calls (hull, flames, lamps), the owner's colour on the rim and in the lamps
  const GN = 72; let gd = null, gn = 0;
  function guardParts() {
    if (gd) return gd; const src = models.guard; if (!src) { want('guard').catch(() => {}); return null; }
    src.updateMatrixWorld(true); const inv = src.matrixWorld.clone().invert(), hull = {p: [], n: [], c: []}, fire = {p: [], n: [], c: []}, lamp = {p: [], n: [], c: []}, a = new T.Vector3(), nm = new T.Matrix3(), mw = new T.Matrix4();
    const walk = (o, kind) => { if (!o.visible) return; const k = o.name === 'flames' ? fire : o.name === 'lamps' ? lamp : kind;
      if (o.isMesh) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, mc = o.material.color; mw.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mw);
        for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(mw); k.p.push(a.x, a.y, a.z); a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); k.n.push(a.x, a.y, a.z); if (k === lamp) k.c.push(1, 1, 1); else k.c.push(mc.r * (C ? C.getX(i) : 1), mc.g * (C ? C.getY(i) : 1), mc.b * (C ? C.getZ(i) : 1)); } }
      for (const q of o.children) walk(q, k); };
    walk(src, hull);
    const make = (k, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(k.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(k.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(k.c, 3)); const m = new T.InstancedMesh(g, mat, GN); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); return m; };
    const hm = new T.MeshLambertMaterial({vertexColors: true}); hm.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec3 aRim; varying vec3 vRim;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRim = aRim;');
      sh.fragmentShader = 'varying vec3 vRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vRim * pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.5);'); }; if (FIN) FIN.on(hm, 'metal');
    gd = {hull: make(hull, hm), fire: make(fire, new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false})), lamp: make(lamp, new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}))};
    gd.rim = new T.InstancedBufferAttribute(new Float32Array(GN * 3), 3).setUsage(T.DynamicDrawUsage); gd.hull.geometry.setAttribute('aRim', gd.rim); return gd;
  }
  const gM = new T.Matrix4(), gQ = new T.Quaternion(), gS = new T.Vector3(), gC = new T.Color(), gP = new T.Vector3(), gUp = new T.Vector3(0, 1, 0);
  function guardAt(pos, a, k, colour) {
    if (!guardParts() || gn >= GN) return; gQ.setFromAxisAngle(gUp, Math.PI / 2 - a); gM.compose(pos, gQ, gS.setScalar(k)); for (const m of [gd.hull, gd.fire, gd.lamp]) m.setMatrixAt(gn, gM);
    gC.setStyle(colour); gd.lamp.setColorAt(gn, gC); gd.rim.setXYZ(gn, gC.r * 1.3, gC.g * 1.3, gC.b * 1.3); gn++;
  }
  function guardsDone() { if (gd) { for (const m of [gd.hull, gd.fire, gd.lamp]) { m.count = gn; m.instanceMatrix.needsUpdate = true; } gd.rim.needsUpdate = true; if (gd.lamp.instanceColor) gd.lamp.instanceColor.needsUpdate = true; } gn = 0; }
  let ink = null;
  function outline() {
    return ink ||= (() => { const m = new T.MeshBasicMaterial({color: 0x07060c, side: T.BackSide}); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.02;'); }; m.customProgramCacheKey = () => 'ink'; return m; })();
  }
  const planets = {}, PL = makePlanets(T), PLB = makePlanets(T, {block: true}), PMODE = new URLSearchParams(location.search).get('planets') || 'block';   // ?planets=round|block|mixed (mixed: the home world round, the others block)
  function planet(p) {
    const g = (PMODE === 'round' || PMODE === 'mixed' && p.home ? PL : PLB).get(p, art.worldKind(p));
    if (!g.parent) { scene.add(g); if (FIN) FIN.on(g.children[0].material, 'ground'); }
    g.visible = true; planets[p.id] = g; return g;
  }

  // how a model stands around its middle, in its own units: the highest point within r of the upright axis, the lowest point, and how far out it reaches
  const stands = {};
  function stand(name, r = 1e9) {
    const k = name + r; if (stands[k]) return stands[k];
    const src = models[name]; if (!src) return null;
    src.updateMatrixWorld(true);
    let top = -1e9, low = 1e9, out = 0; const p = new T.Vector3(), tri = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    src.traverse((o) => {
      if (!o.isMesh) return;
      const at = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : at.count;
      for (let i = 0; i < n; i += 3) {
        for (let j = 0; j < 3; j++) tri[j].fromBufferAttribute(at, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld);
        for (let u = 0; u <= 4; u++) for (let q = 0; u + q <= 4; q++) { // corners and points across the face: a big flat plate has no corner over the middle
          p.copy(tri[0]).multiplyScalar(u / 4).addScaledVector(tri[1], q / 4).addScaledVector(tri[2], (4 - u - q) / 4);
          const far = Math.hypot(p.x, p.z); out = Math.max(out, far); low = Math.min(low, p.y);
          if (far <= r && p.y > top) top = p.y;
        }
      }
    });
    return stands[k] = {top, low, out};
  }
  // sparks and splinters: little glowing chips thrown by hits and breaks
  const PN = 320, parts = [], pim = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshBasicMaterial({toneMapped: false}), PN), pc = new T.Color(), pm = new T.Matrix4(), pq = new T.Quaternion(), pv = new T.Vector3(), ps = new T.Vector3();
  pim.frustumCulled = false; pim.count = 0; pim.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(pim);
  function burst(x, y, h, cols, n, speed, size, life) {
    for (let i = 0; i < n; i++) {
      if (parts.length >= PN) parts.shift();
      const a = Math.random() * 6.283, sp = speed * (.3 + Math.random() * .7);
      parts.push({x, y, h, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vh: (Math.random() - .2) * speed * .8, c: cols[i % cols.length], s: size * (.5 + Math.random()), life: life * (.6 + Math.random() * .6), t: 0});
    }
  }
  function sparks(dt) {
    let n = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.vh -= 30 * dt; p.vx *= 1 - dt * 1.2; p.vy *= 1 - dt * 1.2;
    }
    for (const p of parts) {
      const [dx, dy] = S.delta(O.x, O.y, p.x, p.y), k = 1 - p.t / p.life;
      pv.set(dx, p.h + gy(dx, dy), dy); ps.setScalar(p.s * (.3 + k * .7)); pm.compose(pv, pq, ps); pim.setMatrixAt(n, pm); pim.setColorAt(n, pc.setHex(p.c)); n++;
    }
    pim.count = n; pim.instanceMatrix.needsUpdate = true; if (pim.instanceColor) pim.instanceColor.needsUpdate = true;
  }
  let post = null; // the turret's pedestal
  function pedestal(from, to, r) {
    if (!post) { post = new T.Mesh(new T.CylinderGeometry(.82, 1, 1, 12), new T.MeshStandardMaterial({color: 0x39425e, metalness: .5, roughness: .55, flatShading: true})); scene.add(post); }
    post.visible = true; post.position.set(0, (from + to) / 2, 0); post.scale.set(r, Math.max(.1, to - from), r);
    return post;
  }

  const kicks = {};
  const NOCHIP = new URLSearchParams(location.search).get('chip') === '0', juice = makeJuice(T, S, scene, phone, theme, D && D.at, D && D.cut, FIN), chipper = makeChipper(T, scene, juice, phone, D, theme.ore, theme.stoneGlow, FIN), jo = {size: (c) => SIZE[c] || 20};
  // buildings stand upright on the rim of the planet that faces you: left shoulder, top, right shoulder, base on the ground, top pointing away from the planet,
  // each on a flat pad with a contact shadow; they face the camera (the planet turns under them), and carry the owner's colour as a lamp and lit windows
  const bld = {}, SLOT = {bay: [-.7, .42], tower: [0, .74], yard: [.7, .42]}, UP3 = new T.Vector3(0, 1, 0);
  const padGeo = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), padMat = new T.MeshBasicMaterial({color: 0x0a0e24, transparent: true, opacity: D ? .8 : .42, depthWrite: false}), shadowMat = new T.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: .35, depthWrite: false});
  function decorate(s, p, col) {
    const B = bld[p.id] ||= {root: new T.Group()}, need = {bay: !!p.levels.bay, tower: (p.levels.battery || 0) > 0, yard: (p.levels.yard || 0) > 0};
    if (!B.root.parent) scene.add(B.root);
    B.root.position.copy(s.position); B.root.scale.copy(s.scale); const far = s.position.distanceTo(cam.position), fine = far < 700; B.root.visible = far < 1700; if (!B.root.visible) return;   // too far to make out: the pads and lamps go first, then the lot
    const e = cam.matrixWorld.elements, R = v.set(e[0], e[1], e[2]).clone().normalize(), U = new T.Vector3(e[4], e[5], e[6]).normalize(), F = new T.Vector3(e[8], e[9], e[10]).normalize();
    for (const k in need) {
      if (need[k] && !B[k]) {
        const m = (models['b_' + k] ||= made3(buildingModel(T, k), 'metal'));
        const o = new T.Group(), inner = m.clone(true), pad = new T.Mesh(padGeo, padMat), sh = new T.Mesh(padGeo, shadowMat);
        pad.scale.setScalar(D ? .5 : .4); sh.scale.setScalar(D ? .75 : .56); pad.position.y = .004; sh.position.y = .002; o.add(sh, pad, inner);
        
        const lamp = new T.Mesh(new T.SphereGeometry(.07, 10, 8), new T.MeshBasicMaterial({color: new T.Color(col), toneMapped: false})); lamp.position.y = 1.08; lamp.name = 'lamp'; inner.add(lamp);   // a lamp on top in the owner's colour
        o.userData = {inner, lamp, pads: [sh, pad]}; B[k] = o; B.root.add(o);
      } else if (!need[k] && B[k]) { B.root.remove(B[k]); B[k] = null; }
      if (B[k]) {
        const [a, b] = SLOT[k], d = F.clone().multiplyScalar(.6).addScaledVector(U, a < 0 ? .0 : 0).addScaledVector(R, a).addScaledVector(U, b).normalize(), lvl = k === 'tower' ? p.levels.battery : k === 'yard' ? p.levels.yard : 1;
        B[k].position.copy(d).multiplyScalar(.99); B[k].quaternion.setFromUnitVectors(UP3, d);
        B[k].userData.inner.scale.setScalar(.4 * (1 + .12 * ((lvl || 1) - 1)));
        if (k === 'tower') { const tt = B[k].userData.inner.getObjectByName('turret'); if (tt) tt.rotation.y = Math.sin(performance.now() / 1500 + p.x) * 1.2; }
        B[k].userData.lamp.visible = fine; for (const q of B[k].userData.pads) q.visible = fine;
        B[k].userData.lamp.material.color.set(col).multiplyScalar(.7 + .3 * Math.sin(performance.now() / 300));
      }
    }
  }
  const yardAt = (id) => { const B = bld[id]; return B?.yard ? B.yard.position.clone().multiplyScalar(1.12).multiply(B.root.scale).add(B.root.position) : null; };
  const O = {x: 0, y: 0}; // the arena point at the middle of the 3D scene: your ship, so the wrap never shows
  // a rock that is really cut (core/carve): same seed on every device, the sim's hits applied in order, the blocks that were hit fly off as chips
  const NOCARVE = new URLSearchParams(location.search).get('carve') !== '1';   // B1b is OFF unless ?carve=1: measured +45% frame time at 4x slow and no clear win in the film (notes: core/carve stays in carve/ for later)
  const carved = new Map(), carveMat = rockMaterial(T), CPAL = [0, 0x6c7685, 0x5a6372, 0x3fe6ff, 0xff5adc, 0x7dff6a], carveStat = {hits: 0, ms: 0};
  function carveOf(rk) {
    let c = carved.get(rk.id);
    if (!c) {
      const rock = makeRock({seed: rk.carve.seed, size: 15, radius: 6.4, gems: 4}), rm = new RockMesh(T, rock, carveMat, {cell: 1 / 6.4}); rm.opts.palette = CPAL; rock._markAll(); rm.update();
      const chips = new Chips(T, {max: 48, cell: 1 / 6.4, life: 1.1}); rm.group.add(chips.mesh); scene.add(rm.group); c = {rock, rm, chips, n: 0, now: 0}; carved.set(rk.id, c);
    }
    return c;
  }
  // MINER BOTS: tiny cube fellows (body, one big eye, a pick), one instanced mesh for all of them, a second for the helmet lamp in the owner's colour and a third for the gem on the back; HARVESTERS: a scoop platform
  const botV = new VoxB(), botS = 1;
  botV.box(-2, 0, -2, 2, 4, 2, 0xffd51f); botV.box(-2, 0, -2, 2, 0, 2, 0xc99a10); botV.box(-1, 5, -1, 1, 5, 1, 0xd8d8d8);   // body and helmet top
  botV.box(-1, 2, 3, 1, 4, 3, 0xffffff); botV.set(0, 3, 3, 0x161616); botV.box(-2, 1, 3, 2, 1, 3, 0x5a3a14);                   // the big eye and a strap
  botV.box(3, 1, 0, 4, 2, 1, 0xc4c8d0); botV.box(4, 3, 0, 5, 3, 0, 0xc4c8d0); botV.box(-4, 1, 0, -3, 2, 1, 0xffd51f);          // pick arm and the other arm
  botV.box(-1, 0, -3, -1, 0, -3, 0x333333); botV.box(1, 0, -3, 1, 0, -3, 0x333333);
  const botGeo = botV.geometry(T, {size: 1 / 6, jitter: .03, seed: 4, center: true}), botMat = new T.MeshLambertMaterial({vertexColors: true, color: 0xd8d8d8, emissive: 0x2a2418}); if (FIN) FIN.on(botMat, 'metal');
  const MAXB = 40, botMesh = new T.InstancedMesh(botGeo, botMat, MAXB), lampMesh = new T.InstancedMesh(new T.BoxGeometry(.2, .2, .2), new T.MeshBasicMaterial({toneMapped: false}), MAXB), gemMesh = new T.InstancedMesh(new T.BoxGeometry(.26, .26, .26), new T.MeshBasicMaterial({color: 0x7dff6a, toneMapped: false}), MAXB);
  for (const m of [botMesh, lampMesh, gemMesh]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  const hv = new VoxB();
  hv.box(-12, 0, -9, 12, 2, 9, 0x3d414c); hv.box(-12, 0, -9, 12, 0, 9, 0x15858c); hv.box(-10, 3, -7, 10, 5, 7, 0xd8bd86); hv.box(-10, 3, -7, 10, 3, 7, 0xe8601a);
  hv.box(-4, 6, -3, 4, 9, 3, 0x15858c); hv.box(-2, 7, 3, 2, 9, 10, 0x8a8f98); hv.box(-5, 3, 8, 5, 6, 13, 0x25272e); hv.box(-4, 4, 12, 4, 6, 15, 0x8a8f98);   // the big scoop at the front
  hv.box(-12, 3, -9, -12, 7, -9, 0xe8601a); hv.box(12, 3, -9, 12, 7, -9, 0xe8601a); hv.box(-12, 3, 9, -12, 7, 9, 0xe8601a); hv.box(12, 3, 9, 12, 7, 9, 0xe8601a);
  const hvGeo = hv.geometry(T, {size: 1 / 12, jitter: .04, seed: 8, center: 'bottom'}), harvMeshes = new Map(), lampGeo = new T.BoxGeometry(.1, .1, .1), hvMat = new T.MeshLambertMaterial({vertexColors: true, color: 0xd8d8d8, emissive: 0x30343c}); if (FIN) FIN.on(hvMat, 'metal');
  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpV = new T.Vector3(), tmpS = new T.Vector3(), upY = new T.Vector3(0, 1, 0), tmpC = new T.Color();
  function miners(w, o, now, myCls) {
    let n = 0;
    const tugs = w.ships.filter((s) => s.tug).map((s) => ({...s.tug, by: s.id, gem: s.tug.n, big: 1}));   // the crew's tug: a bot three times the size
    for (const m of tugs.length ? [...tugs, ...(w.miners || [])] : w.miners || []) {
      const up = m.big ? 2 : 1; if (m.st === 'dock' || m.st === 'dead' || n >= MAXB) continue;
      const [dx, dy] = S.delta(O.x, O.y, m.x, m.y); if (Math.hypot(dx, dy) < (SIZE[myCls] || 24) * 1.4) continue;   // none of your own bots is drawn on top of your ship
      const face = Math.atan2(m.vy || 0, m.vx || 1), bob = gy(dx, dy) + 2.2 + Math.sin(now * 9 + n) * 1.2 + (m.st === 'mine' ? Math.abs(Math.sin(now * 14 + n)) * 2.5 : 0);
      tmpQ.setFromAxisAngle(upY, -face + Math.PI / 2); tmpV.set(dx, 9 + bob, dy); tmpS.setScalar(14 * up); tmpM.compose(tmpV, tmpQ, tmpS); botMesh.setMatrixAt(n, tmpM);
      tmpV.set(dx, 9 + bob + 9 * up, dy); tmpM.compose(tmpV, tmpQ, tmpS); lampMesh.setMatrixAt(n, tmpM); lampMesh.setColorAt(n, tmpC.setStyle(o.colour(m.by)));
      tmpV.set(dx, 9 + bob + 5 * up, dy); tmpS.setScalar(m.gem ? 14 * up : 0); tmpM.compose(tmpV, tmpQ, tmpS); gemMesh.setMatrixAt(n, tmpM);
      n++;
    }
    botMesh.count = lampMesh.count = gemMesh.count = n; botMesh.instanceMatrix.needsUpdate = lampMesh.instanceMatrix.needsUpdate = gemMesh.instanceMatrix.needsUpdate = true; if (lampMesh.instanceColor) lampMesh.instanceColor.needsUpdate = true;
    const seen = new Set();
    for (const h of w.harvs || []) {
      seen.add(h.id); let g3 = harvMeshes.get(h.id);
      if (!g3) { g3 = new T.Group(); g3.add(new T.Mesh(hvGeo, hvMat)); const lp = new T.Mesh(lampGeo, new T.MeshBasicMaterial({color: o.colour(h.by), toneMapped: false})); lp.scale.setScalar(5); lp.position.set(0, 10.5, 0); g3.add(lp); g3.userData.lamp = lp; scene.add(g3); harvMeshes.set(h.id, g3); }
      const [dx, dy] = S.delta(O.x, O.y, h.x, h.y); g3.position.set(dx, gy(dx, dy) - 2, dy); g3.scale.setScalar(26); g3.rotation.y = now * .1; g3.visible = true; g3.userData.lamp.material.color.set(o.colour(h.by));
    }
    for (const [id, g3] of harvMeshes) if (!seen.has(id)) { scene.remove(g3); harvMeshes.delete(id); }
  }
  const rockInst = {}, rEul = new T.Euler(), rQ = new T.Quaternion(), rP = new T.Vector3(), rS = new T.Vector3(), rM = new T.Matrix4();
  const roll = new Map();
  // Everything a match can show is made and its shaders are handed to the graphics card while the start screen is up, one thing a frame: built at first sight each was a stop of 150 to 400 ms in play (12-30).
  const FIRST = ['rock0_lo', 'rock1_lo', 'rock2_lo', ...(D && phone ? ['rock0_far', 'rock1_far', 'rock2_far'] : []), 'guard', 'raider', 'cinder', 'laser'], todo = [...FIRST]; let ready = false;
  function rehearse() {
    const n = todo.shift(); if (ready) return;
    if (n && n !== 'laser') { want(n).catch(() => {}); return; }
    if (n) { if (!NOCHIP) for (const k of [0, 1, 2]) if (models['rock' + k] && !models['rock' + k].userData.warm) { models['rock' + k].userData.warm = 1; chipper.warm(k, models['rock' + k]); } return; }
    if (!FIRST.slice(0, -1).every((k) => models[k])) return; ready = true;
    const own = '#fff', made = [take('cinder', own), take('raider', '#ff4a3a', .6), take('guard', '#ff4a3a', 1.1)], tmp = new T.Group(), white = new T.Color(0xffffff); guardParts(); for (const m of [pim, lampMesh, gd?.lamp]) if (m && !m.instanceColor) m.setColorAt(0, white);
    for (const k in BUILDINGS) { const m = (models['b_' + k] ||= made3(buildingModel(T, k), 'metal')).clone(true); tmp.add(m); } tmp.add(new T.Mesh(padGeo, padMat), new T.Mesh(padGeo, shadowMat), new T.Mesh(hvGeo, hvMat), new T.Mesh(gemMesh.geometry, new T.MeshBasicMaterial({toneMapped: false})));
    for (const k of [0, 1, 2]) for (const e of D && phone ? ['', '_lo', '_far'] : ['', '_lo']) instOf('rock' + k + e, models['rock' + k + e], k);
    scene.add(tmp); R.compile(scene, cam); scene.remove(tmp); for (const m of made) if (m) m.visible = false;
  }
  const SHINE = [.12, .11, .10], ORES = [[.10, .30, .34], [.32, .12, .28], [.16, .32, .14]], glowC = new T.Color();   // what a ship and the ore of a rock lend to what is near
  // a shader asks the graphics card for its answers (and waits for them) when it is first drawn: every one is asked beforehand, one at a time, as soon as it says it is ready
  const asked = new WeakSet(); let gunner = !!D;
  function settle() {
    for (const p of R.info.programs) if (!asked.has(p) && p.isReady()) { asked.add(p); p.getUniforms(); p.getAttributes(); return; }
    if (gunner) return; gunner = true;   // then the gunner's seat: a model of its own with four pictures, a stop of a third of a second when GUNNER was first pressed
    want('drone').then(async (m) => { const g = m.clone(true), pics = new Set(); g.traverse((x) => { if (x.isMesh) for (const k in x.material) if (x.material[k]?.isTexture) pics.add(x.material[k]); }); const tmp = new T.Group(); tmp.add(g, pedestal(-1, 0, 1).clone()); post.visible = false; tmp.visible = true; scene.add(tmp); const going = R.compileAsync(tmp, cam, scene); scene.remove(tmp); for (const t of pics) { await new Promise((r) => setTimeout(r, 60)); R.initTexture(t); } await going; }).catch(() => {});
  }
  let frameNo = 0, yaw = null, speedK = 0, W0 = 0, H0 = 0, last = null;
  const v = new T.Vector3(), eye = new T.Vector3(), look = new T.Vector3();

  function chasePose(me, out) {
    const s = SIZE[me.cls] || 20, tall = H0 > W0 ? 1 : 0, back = (s * 3.6 + 38) * (tall ? 1 : .9) * (1 + .1 * speedK) * (TC.back || 1), up = back * (TC.up || .75), ahead = s * 3 + 60;
    out.eye.set(-Math.cos(yaw) * back, up, -Math.sin(yaw) * back);
    out.look.set(Math.cos(yaw) * ahead, up - (tall ? TC.lookTall || .46 : TC.look || .52) * (ahead + back), Math.sin(yaw) * ahead);   // the ship rides in the lower third, a fifth to a quarter of the height
    out.fov = tall ? TC.fovTall || 68 : TC.fov || 50; return out;
  }
  const P0 = {eye: new T.Vector3(), look: new T.Vector3(), fov: 50};

  function instOf(nm, src, kd) { let inst = rockInst[nm]; if (!inst) { const mat = src.children[0].material; if (D && !mat.userData.cut) { mat.userData.cut = 1; if (kd < 3) D.cut(mat); } inst = rockInst[nm] = {mesh: new T.InstancedMesh(src.children[0].geometry, mat, 160), gems: new T.InstancedMesh(src.userData.gems, blockGem, 160), n: 0}; for (const k of [inst.mesh, inst.gems]) { k.frustumCulled = false; k.count = 0; scene.add(k); } inst.mesh.receiveShadow = !!D; inst.mesh.castShadow = !!D && !/_(lo|far)$/.test(nm); inst.mesh.name = nm; inst.gems.name = nm + '_gems'; } return inst; }
  function frame(w, me, o) {
    const dt = o.dt || .016;
    if (W0 !== innerWidth || H0 !== innerHeight) { W0 = innerWidth; H0 = innerHeight; R.setPixelRatio(ratio); R.setSize(W0, H0, false); }
    O.x = me.x; O.y = me.y; if (D) D.centre(me);
    const speed = Math.hypot(me.vx, me.vy);
    speedK += (Math.min(1, speed / 420) - speedK) * (1 - Math.exp(-dt * 2));
    if (yaw === null || last !== me.id) { yaw = me.a; last = me.id; }
    if (o.yaw != null) yaw = o.yaw; else if (me.hp > 0) yaw += turnTo(yaw, me.a) * (1 - Math.exp(-dt * 4.2));
    chasePose(me, P0);
    eye.copy(P0.eye); look.copy(P0.look); let fov = P0.fov, up = [0, 1, 0];
    if (o.pose) { const p = o.pose(P0, yaw, SIZE[me.cls] || 20); eye.copy(p.eye); look.copy(p.look); fov = p.fov; if (p.up) up = p.up; }
    if (D && !o.pose) D.clear(eye, look, w, dt);
    if (D) eye.y = Math.max(eye.y, gy(eye.x, eye.z) + 9, gy(eye.x * .5, eye.z * .5) + 7);   // never under a dune
    cam.position.copy(eye); cam.up.set(...up); cam.lookAt(look);
    if (o.shake) { cam.position.x += o.shake.x * .35; cam.position.y += o.shake.y * .35; }
    cam.fov = fov; cam.aspect = W0 / H0; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (D) D.look();
    sky.position.copy(cam.position);

    frameNo++; for (const k in used) used[k] = 0;
    if (post) post.visible = false;
    const loose = [], nearS = [], nearR = []; let nearW = null, nearD = 1e9;
    const inFace = (dx, dy, r) => o.still != null && Math.hypot(dx - eye.x, eye.y, dy - eye.z) < r + 10; // at the gun, nothing is drawn sliced open against the lens
    for (const s of w.ships) {
      if (s.hp <= 0 || s.out) continue;
      const [dx, dy] = S.delta(O.x, O.y, s.x, s.y); if (Math.hypot(dx, dy) > FAR) continue;
      const cls = SIZE[s.cls] ? s.cls : 'cinder', m = take(cls, o.colour(s.id), s === me ? .9 : 1.3);
      if (!m) { loose.push(s); continue; }
      if (s !== me && inFace(dx, dy, SIZE[cls])) m.visible = false;
      let r = roll.get(s.id); if (!r) roll.set(s.id, r = {a: s.a, v: 0});
      const rate = dt > 0 ? turnTo(r.a, s.a) / dt : 0; r.a = s.a;
      r.v += (clamp(rate * .16, -.6, .6) - r.v) * (1 - Math.exp(-dt * 5));
      const held = s === me && o.still; // the hull under a turret neither banks nor bobs, or it would swing up through the gun
      m.position.set(dx, held ? 0 : Math.sin(w.t * 1.7 + dx * .01) * 1.2, dy);
      r.b = r.b === undefined ? s.a : r.b + turnTo(r.b, s.a) * (1 - Math.exp(-dt * 6));   // the hull follows the aim a little late: the turret is what swivels
      m.rotation.set(held ? 0 : r.v, s === me && o.spin !== undefined ? o.spin : -r.b, 0);
      { const t = m.userData.inner.getObjectByName('turret'); if (t) { t.rotation.y = r.b - s.a; const k = kicks[s.id] = Math.max(0, (kicks[s.id] || 0) - dt * 6); t.position.z = t.userData.base.z - k * t.userData.unit * 1.6; const fl = t.getObjectByName('flash'); if (fl) fl.visible = k > .82; } }
      m.scale.setScalar(SIZE[cls]); if (FIN && dx * dx + dy * dy < 4e5) nearS.push([dx * dx + dy * dy, dx, m.position.y, dy, SIZE[cls] * .8, SHINE]); if (D) D.pose(s, m, dx, dy, dt, w);
      { const hd = m.userData.inner.getObjectByName('head'); if (hd) { const k = Math.max(0, Math.sin(w.t * .9 + dx * .01) * 2 - 1); hd.rotation.y = Math.PI * smooth(Math.min(1, k)); } }   // now and then the miner looks back at you
      { const fl = m.userData.inner.getObjectByName('flames'); if (fl) fl.scale.set(1, 1, (.45 + speedK * 1.1 + .12 * Math.sin(w.t * 38 + dx)) * (1 + .35 * (s.stat?.speed || 0))); }   // the speed upgrades are a longer flame, for good
      m.userData.inner.rotation.y = Math.PI / 2; // the hulls' noses point +Z (Tripo): turn them onto the arena's +x
    }
    for (const d of w.drones) {
      const [dx, dy] = S.delta(O.x, O.y, d.x, d.y); if (Math.hypot(dx, dy) > FAR || D && !D.sees(dx, dy, 90)) continue;
      if (!d.repo) {
        if (inFace(dx, dy, SIZE.guard)) continue; gP.set(dx, D ? gy(dx, dy) + 26 : -4, dy);
        if (d.born !== undefined && w.t - d.born < 1) { const y = yardAt(d.home); if (y) gP.lerpVectors(y, tmpV.set(dx, -4, dy), smooth(Math.max(0, w.t - d.born))); }   // it lifts off the shipyard's roof
        guardAt(gP, d.a || 0, SIZE.guard * (d.big ? 2.3 : 1), o.colour(d.by)); continue;
      }
      if (D) { if (inFace(dx, dy, SIZE.guard)) continue; gP.set(dx, gy(dx, dy) + 26, dy); if (d.born !== undefined && w.t - d.born < 1) { const y = yardAt(d.home); if (y) gP.lerpVectors(y, tmpV.copy(gP), smooth(Math.max(0, w.t - d.born))); } guardAt(gP, d.a || 0, SIZE.guard * (d.big ? 2.3 : 1.35), '#ff3a2a'); continue; }   // the rent men of a block world are block drones with red lamps, all in one draw call
      const m = take('raider', '#ff4a3a', .6); if (!m) continue;
      if (inFace(dx, dy, SIZE.guard)) m.visible = false;
      m.position.set(dx, D ? gy(dx, dy) + 24 : -4, dy);
      if (d.born !== undefined && w.t - d.born < 1) { const y = yardAt(d.home); if (y) m.position.lerpVectors(y, m.position.clone(), smooth(Math.max(0, w.t - d.born))); }   // it lifts off the shipyard's roof
 m.rotation.set(0, -(d.a || 0), 0); m.scale.setScalar(SIZE.guard * (d.big ? 2.3 : d.repo ? 1.35 : 1)); m.userData.inner.rotation.y = Math.PI / 2; // the guard's front is +Z; the gunner's cannon (drone.glb) still points +x
    }
    guardsDone();
    for (const d of w.scraps || []) {   // the newcomer's scrap drone: the block drone with red lamps, glowing up before it fires
      const [dx, dy] = S.delta(O.x, O.y, d.x, d.y); if (Math.hypot(dx, dy) > FAR) continue;
      const m = take('guard', '#ff4a3a', 1.1); if (!m) continue;
      m.position.set(dx, (D ? gy(dx, dy) + 20 : 2) + Math.sin(w.t * 3 + d.t0) * 2, dy); m.rotation.set(0, -(d.a || 0), 0); m.scale.setScalar(SIZE.guard * (1.5 + (d.wind ? .25 : 0))); m.userData.inner.rotation.y = Math.PI / 2;
    }
    let hiLeft = 8;
    for (const rk of D ? D.things(w) : w.rocks) {
      const [dx, dy] = S.delta(O.x, O.y, rk.x, rk.y); if (Math.hypot(dx, dy) > FAR) continue;
      if (rk.carve && !NOCARVE) {
        const c = carveOf(rk), t0 = performance.now(); c.now = frameNo;
        while (c.n < rk.hits.length) { const h = rk.hits[c.n], res = c.rock.apply(h); if (res === false) break; c.n++; carveStat.hits++; if (res && res.removed.length) c.chips.emit(c.rm, res.removed, c.rm.toWorld(h[1] / 8, h[2] / 8, h[3] / 8)); }
        c.rm.update(); c.chips.update(dt);
        const g3 = c.rm.group; g3.position.set(dx, 0, dy); g3.rotation.y = -(rk.ang || 0); g3.scale.setScalar(rk.r0 ?? rk.r); g3.visible = true;
        { const ex = eye.x, ey = eye.y, ez = eye.z, sx = -ex, sy = 4 - ey, sz = -ez, L2 = sx * sx + sy * sy + sz * sz, t = ((dx - ex) * sx + (0 - ey) * sy + (dy - ez) * sz) / L2;
          if (Math.hypot(dx - eye.x, eye.y, dy - eye.z) < rk.r * 1.25 + 8) g3.visible = false;
          else if (t > .02 && t < 1.05) { const qx = ex + sx * t - dx, qy = ey + sy * t, qz = ez + sz * t - dy; if (Math.hypot(qx, qy, qz) < rk.r * 1.15 + 14) g3.visible = false; } }
        carveStat.ms += performance.now() - t0; continue;
      }
      if (D && !D.sees(dx, dy, rk.r * 2 + 30)) continue;
      const L = art.rockLook(rk, w.t), kd = D?.kindOf(rk) ?? L.kind, full = rk.r0 ?? rk.r, whole = models['rock' + kd], cutUp = !NOCHIP && whole && (rk.bites || rk.cut > .02 || rk.hp !== undefined), de = Math.hypot(dx - eye.x, eye.y, dy - eye.z), nm = 'rock' + kd + (de > (D && phone ? 150 : 380) + rk.r * 2 && kd < 3 ? D && phone && de > 360 + rk.r * 3 ? '_far' : '_lo' : ''), src = models[nm];   // far rocks are the coarse 9-cell blob: a third of the triangles
      if (!src) { want(nm).catch((e) => { if (D) console.error(e); }); continue; }
      if (!NOCHIP && whole && !whole.userData.warm) { whole.userData.warm = 1; chipper.warm(kd, whole); }
      if (de < rk.r * 1.25 + (D && o.pose && !rk.worm ? 90 : 8)) continue;   // never look out from inside a rock
      if (!rk.worm) { // what lies between the camera and your ship is cleared away, so the ship and the crosshair are never hidden behind a rock or a giant's section
        const ex = eye.x, ey = eye.y, ez = eye.z, sx = -ex, sy = 4 - ey, sz = -ez, L2 = sx * sx + sy * sy + sz * sz, t = ((dx - ex) * sx + (0 - ey) * sy + (dy - ez) * sz) / L2;
        if (t > .02 && t < 1.05) { const qx = ex + sx * t - dx, qy = ey + sy * t, qz = ez + sz * t - dy; if (Math.hypot(qx, qy, qz) < rk.r * 1.15 + 14) continue; }
      }
      // one instanced mesh per rock model (a draw call for all of its rocks) and one for their gem cubes, which shrink when the rock is close
      const inst = instOf(nm, src, kd);

      if (FIN && dx * dx + dy * dy < 3e5) nearR.push([Math.hypot(dx, dy) - rk.r, dx, 0, dy, rk.r, ORES[kd % 3]]);
      const spin = L.turn * 5, gs = rk.worm ? 1 : clamp(de / (rk.r * 7 + 60), .4, 1) * (H0 > W0 ? .75 : 1);
      rEul.set(spin * .7 + L.kind, spin, spin * .4 + (L.flip < 0 ? 3.1416 : 0), 'YXZ'); rQ.setFromEuler(rEul); rP.set(dx, 0, dy); if (D) { D.place(rk, dx, dy, rP, rQ, L.kind); if (rk.worm) L.sx = 1; }   // (turned over, not mirrored: a mirrored rock shows the insides of its blocks)
      if (cutUp) { const z = full * 1.06; rS.set(z * L.sx, z * (2 - L.sx), z); rM.compose(rP, rQ, rS); if (chipper.draw(rk, whole, kd, rM, z, dx, dy, w, frameNo, S.bitesFor, S.toughness)) continue; }
      if (inst.n >= 160) continue;
      rS.set(rk.r * 1.06 * L.sx, rk.r * 1.06 * (2 - L.sx), rk.r * 1.06); rM.compose(rP, rQ, rS); inst.mesh.setMatrixAt(inst.n, rM);
      rS.multiplyScalar(gs); rM.compose(rP, rQ, rS); inst.gems.setMatrixAt(inst.n, rM); inst.n++;
    }
    for (const nm in rockInst) { const k = rockInst[nm]; k.mesh.count = k.gems.count = k.n; k.mesh.instanceMatrix.needsUpdate = k.gems.instanceMatrix.needsUpdate = true; k.n = 0; }
    chipper.end(frameNo, w);
    miners(w, o, performance.now() / 1000, me.cls);
    for (const [id, c] of carved) if (c.now !== frameNo) { scene.remove(c.rm.group); c.rm.dispose(); carved.delete(id); }   // a carved rock that is gone or far
    for (const id in pools) for (let i = used[id] || 0; i < pools[id].length; i++) pools[id][i].visible = false;
    w.worlds.forEach((p, n) => {
      if (D) { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); D.base(p, dx, dy, p.owner ? o.colour(p.owner) : '#6a5a50', buildingModel, Math.hypot(dx, dy) < FAR); return; }   // where there is ground a world is a base on it
      const s = planet(p), [dx, dy] = S.delta(O.x, O.y, p.x, p.y), k = art.worldKind(p);
      s.position.set(dx, -p.r * 1.04, dy); s.scale.setScalar(p.r * 1.02);
      s.rotation.y = w.t * .05 + n; s.rotation.x = .25; if (s.userData.clouds) s.userData.clouds.rotation.y = w.t * .02;
      PL.rim(s, p.owner ? new T.Color(o.colour(p.owner)).lerp(new T.Color(PL.base(s, k)), .35) : PL.base(s, k));
      s.visible = Math.hypot(dx, dy) < FAR; if (FIN && Math.hypot(dx, dy) - p.r < nearD) { nearD = Math.hypot(dx, dy) - p.r; nearW = {at: [dx, -p.r * 1.04, dy, p.r * 1.02], colour: glowC.set(PL.base(s, k)).multiplyScalar(.9)}; } if (s.visible) decorate(s, p, p.owner ? o.colour(p.owner) : '#9aa8c8');
    });
    hideGone(w.worlds, planets, bld); if (D) { D.goneBases(w); D.frame(w, me, dt); }
    sparks(dt); jo.calm = o.calm; jo.eye = eye; jo.still = o.still != null; juice.update(w, me, O, jo, dt, SIZE[me.cls] || 20);
    if (!baked && !skyWait) { bakeSky(); W0 = innerWidth; H0 = innerHeight; }
    if (FIN) FIN.set(nearS, nearR, nearW);
    if (!ready && !D) rehearse(); else if (frameNo % 3 === 0) settle();
    if (o.extra) o.extra({T, scene, take, stand, pedestal, size: SIZE[me.cls] || 20, cls: SIZE[me.cls] ? me.cls : 'cinder'});
    R.render(scene, cam);
    return loose;
  }

  // where an arena point (h units above the flying height) is on the screen, and how many pixels one unit is there
  function project(x, y, h = 0) {
    const [dx, dy] = S.delta(O.x, O.y, x, y);
    if (D) h += gy(dx, dy) + (h ? 0 : theme.muzzle);   // things stand on the ground, and a bare point is meant at the height of the gun
    v.set(dx, h, dy).applyMatrix4(cam.matrixWorldInverse);
    const depth = -v.z, side = v.x, rise = v.y;
    if (depth < 4) return {x: W0 / 2 + side * 1e4, y: H0 / 2 + (Math.abs(rise) + 4 - depth) * 1e4, k: 0, depth, front: false};
    const f = H0 / 2 / Math.tan(cam.fov * Math.PI / 360);
    return {x: W0 / 2 + side / depth * f, y: H0 / 2 - rise / depth * f, k: f / depth, depth, front: true};
  }

  // the arena point (from you) under a point of the screen, on the flat your gun shoots over; null above the horizon
  function under(px, py) { v.set(px / W0 * 2 - 1, 1 - py / H0 * 2, .5).unproject(cam).sub(cam.position); if (v.y > -.02 * v.length()) return [v.x, v.z]; const k = ((theme.muzzle || 0) - cam.position.y) / v.y; return [cam.position.x + v.x * k, cam.position.z + v.z * k]; }
  // a small picture of a hull for the shop, taken from the model itself
  const P4 = new T.Vector3(), shots = {}; function picture(name) {
    if (!D) return null; if (shots[name]) return shots[name]; const small = HULLS.has(name) ? null : D.thing(name); if (!small && !HULLS.has(name)) return null; if (!small && !models[name]) { models[name] = D.ship(name); pending[name] ||= Promise.resolve(models[name]); }
    const N = 176, sc = new T.Scene(), oc = new T.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, .1, 20), rt = new T.WebGLRenderTarget(N, N, {samples: 4}), px = new Uint8Array(N * N * 4), m = (small || models[name]).clone(true), sun = new T.DirectionalLight(0xffe0b8, 3.6), a0 = R.getClearAlpha(), c0 = R.getClearColor(new T.Color());
    sun.position.set(3, 5, 2); sc.add(m, sun, new T.HemisphereLight(0xc8d0ff, 0xc08050, 1.8)); oc.position.set(4, 3.2, 5); oc.lookAt(0, .42, 0); if (!small && name === 'disco') { m.scale.multiplyScalar(.84); } if (small) { m.rotation.y = -.25; const s = new T.Box3().setFromObject(m).getSize(new T.Vector3()), q = 1.62 / Math.max(1, (s.x + s.z) * .56); m.scale.setScalar(q); m.position.y = .42 - q * .5; } const hole = D.hole.value; D.hole.value = 0; R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(sc, oc); D.hole.value = hole; R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null); R.setClearColor(c0, a0); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, j = ((N - 1 - y) * N + x) * 4; for (let k = 0; k < 3; k++) im.data[i + k] = 255 * Math.pow(px[j + k] / 255, 1 / 2.2); im.data[i + 3] = px[j + 3]; } g.putImageData(im, 0, 0); return shots[name] = cv.toDataURL();
  }

  return {
    // the desert builds its worms and their shaders behind the title, a piece at a time, so nothing has to be made when the first one rises
    async warm(cls = 'cinder') { if (!D) return; if (!NOCHIP) chipper.prime(); for (const n of ['supper', cls, 'bay', 'tower', 'yard', 'planet', 'harvester', 'bot']) { await new Promise((r) => setTimeout(r, 30)); picture(n); } for (let k = 3; k < 12; k++) { await new Promise((r) => setTimeout(r, 40)); const nm = 'rock' + k, m = await want(nm); if (!m.userData.warm && !NOCHIP) { m.userData.warm = 1; chipper.warm(k, m); } instOf(nm, m, k); } for (const n of ['bell', 'bay', 'tower', 'yard', 'derrick', 'tank', 'dish', 'crates']) { await new Promise((r) => setTimeout(r, 25)); D.thing(n); } for (const n of HULLS) { await new Promise((r) => setTimeout(r, 40)); await want(n); } await R.compileAsync?.(scene, cam); },
    headBox() { const h = D?.head(); if (!h) return null; const q = P4.copy(h[0]).project(cam); if (q.z > 1) return null; const r = h[1] / Math.max(1, cam.position.distanceTo(h[0])) / Math.tan(cam.fov * Math.PI / 360) * innerHeight / 2, X = (q.x + 1) / 2 * innerWidth, Y = (1 - q.y) / 2 * innerHeight; return [X - r, Y - r, X + r, Y + r]; },   // where a striking worm's head is on the page
    under, picture, event: (e) => D && D.event(e, juice), desert: D, want, frame, project, canvas, SIZE, stand, cam, burst, juice, carryRocks, chipper: NOCHIP ? null : chipper, fired(id) { kicks[id] = 1; },
    show(on) { canvas.style.display = on ? 'block' : 'none'; },
    get yaw() { return yaw; }, set yaw(a) { yaw = a; },
    loaded: (name) => !!models[name], ready: () => ready, info: () => ({calls: R.info.render.calls, tris: R.info.render.triangles, geos: R.info.memory.geometries, tex: R.info.memory.textures, programs: R.info.programs?.length}), carveStat, carvedCount: () => carved.size,
    lighter() { if (ratio > 1) { ratio = 1; W0 = 0; } },
  };
}
