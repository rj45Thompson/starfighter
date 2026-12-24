// Round toy planets built in code: a smooth ball with soft land colours, shallow craters, clouds or lava rivers, and little things standing
// on it (trees, huts, crystals, rocks, mushrooms). Seven looks, one per world kind (art.worldKind). Drawing only, no rules.
// view3d.js places and spins them. About five draw calls a planet.

const LOOKS = [
  {name: 'verdant', sea: .47, cols: [[.0, 0x1f66b8], [.45, 0x2f8fd0], [.5, 0xe6d28e], [.56, 0x6cc050], [.72, 0x3f9a3c], [.9, 0xcfe8a0]], rim: 0x6fd8ff, relief: .045, craters: 1, clouds: .6, things: [['tree', 26], ['hut', 3]]},
  {name: 'violet', sea: 0, cols: [[0, 0x3c2a6e], [.5, 0x6a4aa8], [.8, 0x9a74d8]], rim: 0xb878ff, relief: .06, craters: 5, clouds: 0, things: [['crystal', 16, [0xe070ff, 0xff7bd8, 0x9a8bff]], ['rock', 8]]},
  {name: 'amber', sea: 0, cols: [[0, 0xb4572a], [.5, 0xe0963c], [.85, 0xf6cf7a]], rim: 0xffa84a, relief: .06, steps: 6, craters: 4, clouds: 0, things: [['rock', 18], ['hut', 4]]},
  {name: 'ice', sea: 0, cols: [[0, 0x8cc4ea], [.55, 0xd4efff], [.85, 0xffffff]], rim: 0x8fe4ff, relief: .045, craters: 3, clouds: .35, things: [['crystal', 16, [0xaee6ff, 0x7fd0ff, 0xe8fbff]]]},
  {name: 'dust', sea: 0, cols: [[0, 0x5e5247], [.5, 0x8f7f6c], [.85, 0xbfae92]], rim: 0xe0bc90, relief: .05, craters: 12, clouds: 0, things: [['rock', 22], ['hut', 3]]},
  {name: 'ember', sea: 0, cols: [[0, 0x2a1228], [.5, 0x4a1c3c], [.85, 0x6a2a4a]], rim: 0xff6a3a, halo: .18, relief: .06, craters: 7, clouds: 0, lava: true, things: [['rock', 20, [0x24121e, 0x341a2a]]]},
  {name: 'jungle', sea: .42, cols: [[0, 0x127a82], [.4, 0x1fa3a8], [.46, 0xcfe8a0], [.55, 0x58d890], [.8, 0x2fb08a]], rim: 0x6fffd8, relief: .045, craters: 1, clouds: .5, things: [['mushroom', 26, [0xff6fa8, 0xffc24a, 0x7fe8ff]], ['tree', 10]]},
];

const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), xf), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), xf), yf), l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), xf), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), xf), yf), zf);
}
const fbm = (x, y, z) => vnoise(x, y, z) * .6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * .3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * .1;

export function make(T, opt = {}) {
  const blocky = !!opt.block;   // the coarse, flat-faced look that sits with the block ships
  const cache = new Map();
  const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float f3(vec3 p){ return n3(p) * .6 + n3(p * 2.1) * .3 + n3(p * 4.3) * .1; }
float riv(vec3 p){ return min(abs(f3(p * 2.6 + vec3(7.0, 3.0, 11.0)) - .5), abs(f3(p * 5.5 + vec3(2.0, 9.0, 4.0)) - .5) * 1.5 + .004); }`;
  const rimShader = (mat, uRim, k, lava) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uRim = uRim;
      sh.vertexShader = (lava ? 'varying vec3 vObj;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (lava ? 'vObj = normalize(position);' : ''));
      let f = 'uniform vec3 uRim;\n' + (lava ? 'varying vec3 vObj;\n' + NOISE + '\n' : '') + sh.fragmentShader;
      if (lava) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n float rv = riv(vObj); float lv = 1.0 - smoothstep(.008, .02, rv); float cr = 1.0 - smoothstep(.017, .05, rv); diffuseColor.rgb *= 1.0 - .55 * cr * (1.0 - lv);');
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRim * pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0) * ' + k + ';' + (lava ? '\n totalEmissiveRadiance += vec3(1.35, .34, .04) * lv;' : ''));
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => 'planetrim' + k + (lava ? 'L' : '');
  };
  const ramp = (L, h, out) => {   // a few soft colours by height
    const c = L.cols; let i = 0; while (i < c.length - 2 && h > c[i + 1][0]) i++;
    const a = c[i], b = c[Math.min(i + 1, c.length - 1)], t = b[0] > a[0] ? Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))) : 0;
    return out.setHex(a[1]).lerp(new T.Color(b[1]), t * t * (3 - 2 * t));
  };

  function build(kind, seed) {
    const L = LOOKS[kind % LOOKS.length], g = new T.Group();
    let s = seed * 7919 + kind * 104729 + 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const ox = rnd() * 50, oy = rnd() * 50, oz = rnd() * 50, ex = rnd() * 50;
    const craters = []; for (let i = 0; i < L.craters; i++) { const a = rnd() * 6.283, y = rnd() * 1.8 - .9, q = Math.sqrt(1 - y * y); craters.push({d: new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), r: .1 + rnd() * .16}); }
    const height = (d) => {
      let h = fbm(d.x * 1.8 + ox, d.y * 1.8 + oy, d.z * 1.8 + oz);
      if (L.steps) h = Math.round(h * L.steps) / L.steps;
      let dent = 0;
      for (const k of craters) { const a = Math.acos(Math.min(1, d.dot(k.d))) / k.r; if (a < 1) dent += -(1 - a * a) * .9 + (a > .75 ? (a - .75) * 1.6 : 0); }
      return {h, dent};
    };
    const river = (d) => Math.min(Math.abs(fbm(d.x * 2.6 + ex, d.y * 2.6 + ex, d.z * 2.6 + oz) - .5), Math.abs(fbm(d.x * 5.5 + oz, d.y * 5.5 + ox, d.z * 5.5 + ex) - .5) * 1.5 + .004);   // two scales: rivers that branch
    const geo = new T.IcosahedronGeometry(1, blocky ? 3 : 16), pos = geo.attributes.position, n = pos.count, col = new Float32Array(n * 3), tmp = new T.Vector3(), c = new T.Color();
    const rad = (hh, dent) => 1 + (Math.max(hh, L.sea) - .5) * L.relief * 2 + dent * L.relief * .5;
    for (let i = 0; i < n; i++) {
      tmp.fromBufferAttribute(pos, i).normalize();
      const v = height(tmp), r = rad(v.h, v.dent);
      ramp(L, v.h, c); if (v.dent < -.2) c.multiplyScalar(.7); else if (v.dent > .04) c.multiplyScalar(1.12);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      pos.setXYZ(i, tmp.x * r, tmp.y * r, tmp.z * r);
    }
    if (blocky) for (let i = 0; i < n; i += 3) { const r = (col[i * 3] + col[i * 3 + 3] + col[i * 3 + 6]) / 3, gg = (col[i * 3 + 1] + col[i * 3 + 4] + col[i * 3 + 7]) / 3, b2 = (col[i * 3 + 2] + col[i * 3 + 5] + col[i * 3 + 8]) / 3, q = (x) => Math.round(x * 5) / 5; for (let j = 0; j < 3; j++) { col[(i + j) * 3] = q(r); col[(i + j) * 3 + 1] = q(gg); col[(i + j) * 3 + 2] = q(b2); } }   // one flat colour per facet, in a few steps
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const nor = geo.attributes.normal; if (!blocky) for (let i = 0; i < n; i++) { tmp.fromBufferAttribute(pos, i).normalize().multiplyScalar(.6); tmp.x += nor.getX(i) * .4; tmp.y += nor.getY(i) * .4; tmp.z += nor.getZ(i) * .4; tmp.normalize(); nor.setXYZ(i, tmp.x, tmp.y, tmp.z); }
    const uRim = {value: new T.Color(L.rim)};
    const body = new T.MeshStandardMaterial({vertexColors: true, roughness: .8, metalness: .02, flatShading: blocky, emissive: new T.Color(0x14183a)}); rimShader(body, uRim, L.lava ? .06 : .22, !!L.lava);
    g.add(new T.Mesh(geo, body));

    // faces picked by a rule (for lava, clouds): one mesh from the facets whose middle passes
    const facets = (test, lift, mat) => {
      const P = [], N = [], C = [], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), cen = new T.Vector3();
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); d.fromBufferAttribute(pos, i + 2); cen.copy(a).add(b).add(d).normalize();
        const t = test(cen); if (!t) continue;
        for (const q of [a, b, d]) { const l = q.length(), k = (l + lift + (typeof t === 'number' && t !== 1 ? t : 0)) / l; P.push(q.x * k, q.y * k, q.z * k); N.push(q.x / l, q.y / l, q.z / l); C.push(1, 1, 1); }
      }
      if (!P.length) return null;
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gg.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); gg.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      return new T.Mesh(gg, mat);
    };
    if (L.clouds && !blocky) {
      const cl = facets((d) => fbm(d.x * 2.4 + oy, d.y * 2.4 + ex, d.z * 2.4 + ox) > .68 - L.clouds * .12 ? .035 + hash(Math.round(d.x * 50), Math.round(d.y * 50), 5) * .02 : 0, 0, new T.MeshStandardMaterial({color: 0xffffff, emissive: 0x405070, flatShading: true, roughness: 1, transparent: true, opacity: .92}));
      if (cl) { g.add(cl); g.userData.clouds = cl; }
    }

    // the little things standing on it
    const up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), m4 = new T.Matrix4(), sc = new T.Vector3(), p = new T.Vector3(), cc = new T.Color();
    const sites = []; for (let i = 0; i < 400; i++) { const a = rnd() * 6.283, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y), d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), v = height(d); if (v.h > L.sea + .05 && v.dent > -.15) sites.push({d, r: rad(v.h, v.dent)}); }
    let used = 0;
    const take = (k) => { const out = sites.slice(used, used + k); used += k; return out; };
    const put = (im, list, fn) => { list.forEach((o, i) => { const f = fn(o, i); q.setFromUnitVectors(up, o.d); if (f.yaw) q.multiply(new T.Quaternion().setFromAxisAngle(up, f.yaw)); p.copy(o.d).multiplyScalar(o.r - .004); sc.set(f.w, f.h, f.d || f.w); m4.compose(p, q, sc); im.setMatrixAt(i, m4); im.setColorAt(i, cc.setHex(f.col)); }); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; };
    const inst = (geom, mat, count) => { const im = new T.InstancedMesh(geom, mat, count); im.frustumCulled = false; g.add(im); return im; };
    const flat = (glow = 0) => new T.MeshStandardMaterial({color: 0xffffff, flatShading: true, roughness: .7, emissive: glow ? 0xffffff : 0x000000, emissiveIntensity: glow});
    for (const [type, count, cols] of L.things) {
      const list = take(count); if (!list.length) continue;
      if (type === 'tree') {
        const cone = new T.ConeGeometry(.5, 1, 7); cone.translate(0, .62, 0); const trunk = new T.CylinderGeometry(.1, .14, .4, 5); trunk.translate(0, .2, 0);
        put(inst(cone, flat(), list.length), list, (o, i) => ({w: .05, h: .075 + rnd() * .03, col: [0x2f8f3a, 0x58b84a, 0x7acb52][i % 3]}));
        put(inst(trunk, flat(), list.length), list, () => ({w: .05, h: .075, col: 0x6a4a2a}));
      } else if (type === 'hut') {
        const body = new T.BoxGeometry(1, .6, 1); body.translate(0, .3, 0); const roof = new T.ConeGeometry(.85, .55, 4); roof.rotateY(.785); roof.translate(0, .87, 0);
        put(inst(body, flat(), list.length), list, (o, i) => ({w: .06, h: .06, yaw: i, col: 0xf0ddb0}));
        put(inst(roof, flat(), list.length), list, (o, i) => ({w: .06, h: .06, yaw: i, col: 0xc8472f}));
      } else if (type === 'crystal') {
        const gem = new T.OctahedronGeometry(.5, 0); gem.scale(1, 1.7, 1); gem.translate(0, .6, 0);
        const dbl = [...list, ...take(Math.ceil(list.length / 2))];
        put(inst(gem, flat(1.2), dbl.length), dbl, (o, i) => ({w: .028 + rnd() * .02, h: .045 + rnd() * .045 + (i % 6 === 0 ? .05 : 0), col: cols[i % cols.length], yaw: i}));
      } else if (type === 'rock') {
        const rk = new T.DodecahedronGeometry(.5, 0); rk.translate(0, .2, 0);
        const palette = cols || (L.name === 'amber' ? [0x9a4a22, 0xb86a34, 0x7e3a1c] : L.name === 'violet' ? [0x4a3478, 0x5e4290] : [0x6c5f52, 0x8a7a68, 0x5a4e43]);
        put(inst(rk, flat(), list.length), list, (o, i) => ({w: .035 + rnd() * .03, h: .03 + rnd() * .035, col: palette[i % palette.length], yaw: i * 1.7}));
      } else if (type === 'mushroom') {
        const stem = new T.CylinderGeometry(.1, .14, .8, 6); stem.translate(0, .4, 0); const cap = new T.SphereGeometry(.5, 8, 4, 0, 6.283, 0, 1.57); cap.translate(0, .8, 0);
        put(inst(stem, flat(), list.length), list, (o, i) => ({w: .05, h: .06 + (i % 4) * .012, col: 0xf2e6d2}));
        put(inst(cap, flat(.5), list.length), list, (o, i) => ({w: .05, h: .06 + (i % 4) * .012, col: cols[i % cols.length]}));
      }
    }
    // the rim: a soft coloured halo round the ball (quiet: a ring of light, not a red wall)
    g.add(new T.Mesh(new T.SphereGeometry(1.16, 32, 24), new T.ShaderMaterial({
      uniforms: {uRim, uK: {value: L.halo ?? .6}}, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending,
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uRim; uniform float uK; varying vec3 vN; void main(){ float i = pow(clamp(0.7 - dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 2.4); gl_FragColor = vec4(uRim * i * uK, 1.0); }'})));
    g.userData.uRim = uRim; g.userData.look = L;
    return g;
  }
  return {
    get(p, kind) { let g = cache.get(p.id); if (!g) { g = build(kind, parseInt(String(p.id).slice(1), 10) || 0); cache.set(p.id, g); } return g; },
    rim(g, hex) { g.userData.uRim.value.set(hex); },
    base(g, kind) { return LOOKS[kind % LOOKS.length].rim; },
  };
}
