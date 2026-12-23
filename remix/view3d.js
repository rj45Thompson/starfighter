// The same match seen through a low camera, drawn with the ships' and rocks' own Meshy models (3d/*.glb, see ART.md).
// Drawing only, no rules. index.html owns the game and everything written over the picture; this owns the WebGL layer
// underneath and can say where a point of the arena lands on the screen.
import * as T from './3d/lib/three.module.min.js';
import {GLTFLoader} from './3d/lib/GLTFLoader.js';
import {MeshoptDecoder} from './3d/lib/meshopt_decoder.module.js';

const SIZE = {cinder: 20, kite: 24, maul: 28, heron: 32, bastion: 38, drone: 11, guard: 25}; // half the hull's longest side, in arena units (the models are 2 long; guard.glb is 1 long, so its number is the whole side)
const FAR = 2300;
const UNIT = {cinder: 2, kite: 2, maul: 2, heron: 2, bastion: 2, guard: 1};   // models made by Tripo (+Z front); the older ones (rocks, the gunner's cannon) are left as they were
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => k * k * (3 - 2 * k);
const turnTo = (from, to) => ((to - from + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const file = (p) => new URL('./3d/' + p, import.meta.url).href;

export async function make(S, art, before) {
  const canvas = document.createElement('canvas');
  canvas.id = 'c3';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:none;background:#04050c;pointer-events:none';
  const R = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); // throws where there is no WebGL: the caller says so
  before.parentNode.insertBefore(canvas, before); before.style.position = 'relative'; // both layers paint in page order: the models, then what is written over them
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.25;
  const phone = matchMedia('(pointer: coarse)').matches;
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
  const scene = new T.Scene(), sky = new T.Group(), cam = new T.PerspectiveCamera(52, 1, 2, 6000);
  scene.add(sky);
  scene.add(new T.HemisphereLight(0xbfd2ff, 0x2a1c30, 1.6));
  const key = new T.DirectionalLight(0xfff0dc, 3.4); key.position.set(-500, 700, -300); scene.add(key);
  const rim = new T.DirectionalLight(0x6fa8ff, 2.2); rim.position.set(600, 180, 500); scene.add(rim);

  // the sky: the repo's own nebula and galaxy pictures, far off, and the arena's stars
  const tex = new T.TextureLoader();
  const hang = (name, yaw, lift, size, strength) => {
    const t = tex.load(file(`sky-${name}.webp`)); t.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({map: t, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, opacity: strength, toneMapped: false}));
    s.position.set(Math.cos(yaw) * 3600, lift, Math.sin(yaw) * 3600); s.scale.set(size, size, 1); s.renderOrder = -10; sky.add(s);
  };
  hang('nebula_a', 0.3, 420, 4300, .85); hang('galaxy_a', 1.55, 700, 2500, .8); hang('nebula_b', 2.65, 200, 4700, .9);
  hang('galaxy_b', 3.75, 820, 2700, .75); hang('nebula_a', 4.55, -500, 3600, .5); hang('nebula_b', 5.5, 600, 3900, .65);
  {
    const n = 1400, at = new Float32Array(n * 3); let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = rnd() * 2 - 1, q = Math.sqrt(1 - y * y); at.set([Math.cos(a) * q * 4000, y * 4000, Math.sin(a) * q * 4000], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3));
    sky.add(new T.Points(g, new T.PointsMaterial({color: 0xcfe0ff, size: 2, sizeAttenuation: false, transparent: true, opacity: .8, depthWrite: false, toneMapped: false})));
  }

  // models, fetched when first wanted
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), models = {}, pending = {};
  function want(name) {
    return pending[name] ||= loader.loadAsync(file(name + '.glb')).then((g) => {
      g.scene.traverse((o) => { if (o.isMesh) { const m = o.material; m.metalness = Math.min(m.metalness, .55); if (m.map) m.map.anisotropy = 4; o.frustumCulled = true; } });
      if (UNIT[name]) {   // the Tripo hulls arrive at any size, +Z front: bring the length to the number the game expects (ships 2 long, the guard 1) and centre them
        const box = new T.Box3().setFromObject(g.scene), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), k = UNIT[name] / size.z, wrap = new T.Group();
        g.scene.position.sub(mid); g.scene.scale.multiplyScalar(k); g.scene.position.multiplyScalar(k); wrap.add(g.scene); models[name] = wrap; return wrap;
      }
      models[name] = g.scene; return g.scene;
    }, (e) => { delete pending[name]; throw e; });
  }
  // a pool of copies per model: online the game's objects are new on every message, so nothing is kept by object
  const pools = {}, used = {}, looks = new Map();
  function tinted(mat, colour, strength) {
    const k = mat.uuid + colour + strength; let m = looks.get(k);
    if (!m) {
      m = mat.clone();
      const c = new T.Color().setStyle(colour);
      m.onBeforeCompile = (sh) => { // the captain's colour on the edges of the hull, as the sprites carry it in their rim
        sh.uniforms.uRim = {value: c.multiplyScalar(strength)};
        sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRim * pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.5);');
      };
      m.customProgramCacheKey = () => 'rim';
      looks.set(k, m);
    }
    return m;
  }
  function take(name, colour, strength = 1.3) {
    const src = models[name]; if (!src) { want(name).catch(() => {}); return null; }
    const id = name + (colour || ''), pool = pools[id] ||= [], n = used[id] = (used[id] || 0) + 1;
    let o = pool[n - 1];
    if (!o) {
      o = new T.Group(); const inner = src.clone(true); o.add(inner); o.userData.inner = inner;
      if (colour) inner.traverse((x) => { if (x.isMesh) x.material = tinted(x.material, colour, strength); });
      o.rotation.order = 'YXZ'; scene.add(o); pool.push(o);
    }
    o.visible = true; return o;
  }
  const planets = [], planetTex = {};
  function planet(n, p) {
    let s = planets[n];
    if (!s) { s = planets[n] = new T.Sprite(new T.SpriteMaterial({depthWrite: false, alphaTest: .02})); scene.add(s); }
    const k = art.worldKind(p);
    if (!planetTex[k]) { planetTex[k] = tex.load(art.url('world' + k)); planetTex[k].colorSpace = T.SRGBColorSpace; }
    if (s.material.map !== planetTex[k]) { s.material.map = planetTex[k]; s.material.needsUpdate = true; }
    s.visible = true; return s;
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
  let post = null; // the turret's pedestal
  function pedestal(from, to, r) {
    if (!post) { post = new T.Mesh(new T.CylinderGeometry(.82, 1, 1, 12), new T.MeshStandardMaterial({color: 0x39425e, metalness: .5, roughness: .55, flatShading: true})); scene.add(post); }
    post.visible = true; post.position.set(0, (from + to) / 2, 0); post.scale.set(r, Math.max(.1, to - from), r);
    return post;
  }

  const O = {x: 0, y: 0}; // the arena point at the middle of the 3D scene: your ship, so the wrap never shows
  const roll = new Map();
  let yaw = null, speedK = 0, W0 = 0, H0 = 0, last = null;
  const v = new T.Vector3(), eye = new T.Vector3(), look = new T.Vector3();

  function chasePose(me, out) {
    const s = SIZE[me.cls] || 20, tall = H0 > W0 ? 1 : 0, back = (s * 2.5 + 38) * (1 + .16 * speedK) * (tall ? 1.35 : 1), up = (s * .95 + 17) * (tall ? 1.5 : 1), ahead = s * 3 + 70;
    out.eye.set(-Math.cos(yaw) * back, up, -Math.sin(yaw) * back);
    out.look.set(Math.cos(yaw) * ahead, -s * .75, Math.sin(yaw) * ahead);   // aim a little below the ship: it rides higher on the screen, clear of the bars
    out.fov = tall ? 68 : 50; return out;
  }
  const P0 = {eye: new T.Vector3(), look: new T.Vector3(), fov: 50};

  function frame(w, me, o) {
    const dt = o.dt || .016;
    if (W0 !== innerWidth || H0 !== innerHeight) { W0 = innerWidth; H0 = innerHeight; R.setPixelRatio(ratio); R.setSize(W0, H0, false); }
    O.x = me.x; O.y = me.y;
    const speed = Math.hypot(me.vx, me.vy);
    speedK += (Math.min(1, speed / 420) - speedK) * (1 - Math.exp(-dt * 2));
    if (yaw === null || last !== me.id) { yaw = me.a; last = me.id; }
    if (me.hp > 0) yaw += turnTo(yaw, me.a) * (1 - Math.exp(-dt * 4.2));
    chasePose(me, P0);
    eye.copy(P0.eye); look.copy(P0.look); let fov = P0.fov, up = [0, 1, 0];
    if (o.pose) { const p = o.pose(P0, yaw, SIZE[me.cls] || 20); eye.copy(p.eye); look.copy(p.look); fov = p.fov; if (p.up) up = p.up; }
    cam.position.copy(eye); cam.up.set(...up); cam.lookAt(look);
    if (o.shake) { cam.position.x += o.shake.x * .35; cam.position.y += o.shake.y * .35; }
    cam.fov = fov; cam.aspect = W0 / H0; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    sky.position.copy(cam.position);

    for (const k in used) used[k] = 0;
    if (post) post.visible = false;
    const loose = [];
    const inFace = (dx, dy, r) => o.still != null && Math.hypot(dx - eye.x, eye.y, dy - eye.z) < r + 10; // at the gun, nothing is drawn sliced open against the lens
    for (const s of w.ships) {
      if (s.hp <= 0 || s.out) continue;
      const [dx, dy] = S.delta(O.x, O.y, s.x, s.y); if (Math.hypot(dx, dy) > FAR) continue;
      const cls = SIZE[s.cls] ? s.cls : 'cinder', m = take(cls, o.colour(s.id), s === me ? .35 : 1.3);
      if (!m) { loose.push(s); continue; }
      if (s !== me && inFace(dx, dy, SIZE[cls])) m.visible = false;
      let r = roll.get(s.id); if (!r) roll.set(s.id, r = {a: s.a, v: 0});
      const rate = dt > 0 ? turnTo(r.a, s.a) / dt : 0; r.a = s.a;
      r.v += (clamp(rate * .16, -.6, .6) - r.v) * (1 - Math.exp(-dt * 5));
      const held = s === me && o.still; // the hull under a turret neither banks nor bobs, or it would swing up through the gun
      m.position.set(dx, held ? 0 : Math.sin(w.t * 1.7 + dx * .01) * 1.2, dy);
      m.rotation.set(held ? 0 : r.v, -s.a, 0);
      m.scale.setScalar(SIZE[cls]);
      m.userData.inner.rotation.y = Math.PI / 2; // the hulls' noses point +Z (Tripo): turn them onto the arena's +x
    }
    for (const d of w.drones) {
      const [dx, dy] = S.delta(O.x, O.y, d.x, d.y); if (Math.hypot(dx, dy) > FAR) continue;
      const m = take('guard', o.colour(d.by)); if (!m) continue;
      if (inFace(dx, dy, SIZE.guard)) m.visible = false;
      m.position.set(dx, -4, dy); m.rotation.set(0, -(d.a || 0), 0); m.scale.setScalar(SIZE.guard * (d.big ? 2.3 : d.repo ? 1.35 : 1)); m.userData.inner.rotation.y = Math.PI / 2; // the guard's front is +Z; the gunner's cannon (drone.glb) still points +x
    }
    let hiLeft = 8;
    for (const rk of w.rocks) {
      const [dx, dy] = S.delta(O.x, O.y, rk.x, rk.y); if (Math.hypot(dx, dy) > FAR) continue;
      const L = art.rockLook(rk, w.t), near = Math.hypot(dx - eye.x, eye.y, dy - eye.z) < rk.r * 9 + 120, tintCol = ['#7aa8e0', '#6f95c8', '#c8946a'][L.tint];   // a cold rim on every rock, a little warmer or colder on some   // close rocks use the detailed mesh (rockN_hi), the field the light one
      let m = near && hiLeft > 0 ? take('rock' + L.kind + '_hi', tintCol, .3) : null; if (m) hiLeft--; else m = take('rock' + L.kind, tintCol, .3); if (!m) continue;
      m.position.set(dx, 0, dy);
      const spin = L.turn * 5;
      m.rotation.set(spin * .7 + L.kind, spin, spin * .4);
      m.scale.set(rk.r * 1.06 * L.sx * L.flip, rk.r * 1.06 * (2 - L.sx), rk.r * 1.06);   // every rock a little squashed or mirrored
      if (Math.hypot(dx - eye.x, eye.y, dy - eye.z) < rk.r * 1.25 + 8) m.visible = false; // never look out from inside a rock
    }
    for (const p of w.worlds) { // a shipyard's station circles its world, clear of the globe
      if (!p.owner || !p.levels?.yard) continue;
      const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); if (Math.hypot(dx, dy) > FAR) continue;
      const m = take('station'); if (!m) continue;
      const a = w.t * .25 + art.worldKind(p), far = p.r * 1.3 + 30;
      m.position.set(dx + Math.cos(a) * far, p.r * .2, dy + Math.sin(a) * far); m.rotation.set(.8, w.t * .2, 0); m.scale.setScalar(66);
    }
    for (const id in pools) for (let i = used[id] || 0; i < pools[id].length; i++) pools[id][i].visible = false;
    w.worlds.forEach((p, n) => {
      const s = planet(n, p), [dx, dy] = S.delta(O.x, O.y, p.x, p.y);
      s.position.set(dx, -p.r * .55, dy); s.scale.set(p.r * 2.25, p.r * 2.25, 1);
      s.visible = Math.hypot(dx, dy) < FAR;
    });
    for (let i = w.worlds.length; i < planets.length; i++) planets[i].visible = false;
    if (o.extra) o.extra({T, scene, take, stand, pedestal, size: SIZE[me.cls] || 20, cls: SIZE[me.cls] ? me.cls : 'cinder'});
    R.render(scene, cam);
    return loose;
  }

  // where an arena point (h units above the flying height) is on the screen, and how many pixels one unit is there
  function project(x, y, h = 0) {
    const [dx, dy] = S.delta(O.x, O.y, x, y);
    v.set(dx, h, dy).applyMatrix4(cam.matrixWorldInverse);
    const depth = -v.z, side = v.x, rise = v.y;
    if (depth < 4) return {x: W0 / 2 + side * 1e4, y: H0 / 2 + (Math.abs(rise) + 4 - depth) * 1e4, k: 0, depth, front: false};
    const f = H0 / 2 / Math.tan(cam.fov * Math.PI / 360);
    return {x: W0 / 2 + side / depth * f, y: H0 / 2 - rise / depth * f, k: f / depth, depth, front: true};
  }

  return {
    want, frame, project, canvas, SIZE, stand, cam,
    show(on) { canvas.style.display = on ? 'block' : 'none'; },
    get yaw() { return yaw; }, set yaw(a) { yaw = a; },
    loaded: (name) => !!models[name],
    lighter() { if (ratio > 1) { ratio = 1; W0 = 0; } },
  };
}
