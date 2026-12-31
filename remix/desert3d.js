// The look of the desert world (themes.js, ?world=dunes), hung into view3d.js at the places it asks a theme: ground, sky and light, tanks, sandstone, lodeworms, bases, dust, tracks and warning circles.
// Drawing only, no rules (those are worms.js). Everything is built here from the same small blocks as the space world (voxel.js); no model file is loaded, so a better model can take any part's place later.
import {Vox} from './voxel.js';
const SUN_AZ = 2.35, SUN_EL = .30;   // where the low sun stands (arena angle, height)
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const seeded = (s) => () => (s = s * 16807 % 2147483647) / 2147483647, RND = (a, b) => a + Math.random() * (b - a);
// what can be seen from outside: a side that looks into a closed hollow, or at another part's blocks, is never drawn
function shut(...sets) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of sets) { if (!v.count) continue; const b = v.bounds(); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b.min[i] - 1); hi[i] = Math.max(hi[i], b.max[i] + 1); } }
  const n = [0, 1, 2].map((i) => hi[i] - lo[i] + 1), at = (x, y, z) => (x - lo[0]) + n[0] * ((y - lo[1]) + n[1] * (z - lo[2])), c = new Uint8Array(n[0] * n[1] * n[2]); for (const v of sets) for (const k of v.m.keys()) c[at(...k.split(',').map(Number))] = 1;
  const todo = [[...lo]]; c[0] = 2; while (todo.length) { const [x, y, z] = todo.pop(); for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + d; if (X < lo[0] || Y < lo[1] || Z < lo[2] || X > hi[0] || Y > hi[1] || Z > hi[2]) continue; const i = at(X, Y, Z); if (!c[i]) { c[i] = 2; todo.push([X, Y, Z]); } } }
  return (x, y, z) => c[at(x, y, z)] !== 2;
}
class V2 extends Vox {
  box(a, b, c, d, e, f, k) { return super.box(Math.min(a, d), Math.min(b, e), Math.min(c, f), Math.max(a, d), Math.max(b, e), Math.max(c, f), k); }
  // the same blocks with far fewer triangles: neighbours of one colour that lie open become one slab of up to max x max blocks; blocks in a corner keep their own shade
  geometry(T, {size = .125, jitter = .05, seed = 1, center = 'bottom', max = 4, flat = false} = {}) {
    const b = this.bounds(), hide = shut(this), r = seeded(seed * 7919 + 13), pos = [], nor = [], col = [], idx = [], AO = [1, .84, .68, .52], cells = [...this.m].map(([k, c]) => [k.split(',').map(Number), c]);
    const off = [center ? -(b.min[0] + b.max[0] + 1) / 2 : 0, center === 'bottom' ? -b.min[1] : center ? -(b.min[1] + b.max[1] + 1) / 2 : 0, center ? -(b.min[2] + b.max[2] + 1) / 2 : 0];
    for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { if (flat && ax === 1 && sg < 0) continue;   // what lies on the ground needs no underside
      const u = (ax + 1) % 3, w = (ax + 2) % 3, open = new Map(); for (const [p, c] of cells) {
        const q = [...p]; q[ax] += sg; if (hide(...q)) continue; const h = (a, d) => { const e = [...q]; e[u] += a; e[w] += d; return this.has(...e) ? 1 : 0; }, U0 = h(-1, 0), U1 = h(1, 0), W0 = h(0, -1), W1 = h(0, 1), f = (a, d, e) => a && d ? 3 : a + d + e;
        open.set(p.join(), {p, c, o: [f(U0, W0, h(-1, -1)), f(U1, W0, h(1, -1)), f(U1, W1, h(1, 1)), f(U0, W1, h(-1, 1))]});
      }
      for (const [k, F] of open) {
        if (F.done) continue; F.done = 1; let nu = 1, nw = 1; const get = (a, d) => { const e = [...F.p]; e[u] += a; e[w] += d; const G = open.get(e.join()); return G && !G.done && G.c === F.c && !(G.o[0] | G.o[1] | G.o[2] | G.o[3]) ? G : null; };
        if (!(F.o[0] | F.o[1] | F.o[2] | F.o[3])) {
          let back = 0, down = 0; while (nu + back < max && get(-back - 1, 0)) back++; while (nu + back < max && get(nu, 0)) nu++; const row = (d) => { for (let a = -back; a < nu; a++) if (!get(a, d)) return false; return true; }; while (nw + down < max && row(-down - 1)) down++; while (nw + down < max && row(nw)) nw++;
          for (let a = -back; a < nu; a++) for (let d = -down; d < nw; d++) if (a || d) get(a, d).done = 1; F.p = [...F.p]; F.p[u] -= back; F.p[w] -= down; nu += back; nw += down;
        }
        const j = 1 + (r() - .5) * 2 * jitter, n0 = pos.length / 3; [[0, 0], [nu, 0], [nu, nw], [0, nw]].forEach(([a, d], i) => { const e = [...F.p]; e[u] += a; e[w] += d; if (sg > 0) e[ax]++; pos.push(...e.map((x, m) => (x + off[m]) * size)); nor.push(...[0, 1, 2].map((m) => m === ax ? sg : 0)); const s = AO[F.o[i]] * j / 255; col.push((F.c >> 16 & 255) * s, (F.c >> 8 & 255) * s, (F.c & 255) * s); });
        idx.push(...(sg > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => n0 + i));
      }
    }
    const g = new T.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
}
const C = {cream: 0xe2cfa4, white: 0xf0e8d6, teal: 0x178a90, tealD: 0x0d5a63, orange: 0xe2611c, dark: 0x3c3b44, darker: 0x232229, grey: 0x8d8a88, tape: 0xf0c23c, glass: 0x9fe6ea, red: 0xb8402e, sand: 0xc79a62, olive: 0x6d7440, plum: 0x6b4a78, gold: 0xe0ac34};
// twelve tanks out of one builder: the job decides the hull, the running gear and the gun (names: themes.js; numbers: the shared CLASSES in sim.js)
const TANKS = {
  cinder: {w: 8, l: 12, h: 6, a: C.cream, b: C.teal, gun: 'lens', dome: 1}, kite: {w: 7, l: 14, h: 4, a: C.white, b: C.teal, gun: 'twin', hover: 1}, maul: {w: 10, l: 13, h: 7, a: C.sand, b: C.red, gun: 'slug', ram: 1},
  heron: {w: 9, l: 15, h: 6, a: C.white, b: C.olive, gun: 'fan'}, bastion: {w: 12, l: 15, h: 9, a: C.cream, b: C.tealD, gun: 'pair', tiers: 1}, mole: {w: 9, l: 13, h: 6, a: C.tape, b: C.dark, gun: 'lens', drill: 1},
  needle: {w: 7, l: 14, h: 5, a: C.white, b: C.plum, gun: 'long'}, blunder: {w: 9, l: 12, h: 6, a: C.sand, b: C.orange, gun: 'pot', ram: 1}, hornet: {w: 8, l: 13, h: 5, a: C.gold, b: C.darker, gun: 'pods', hover: 1},
  disco: {w: 10, l: 11, h: 5, a: C.white, b: C.plum, gun: 'ball', hover: 1}, rail: {w: 8, l: 17, h: 5, a: C.gold, b: C.tealD, gun: 'rail'}, crab: {w: 12, l: 14, h: 7, a: C.red, b: C.cream, gun: 'pair', drill: 1, tiers: 1},
};

export function make(T, S, w0, theme, {phone}) {
  const {W, H} = S, N = phone ? 384 : 512, P = 6.283185307 / W, SAP = theme.ore;
  const sun = new T.Vector3(Math.cos(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), Math.sin(SUN_AZ) * Math.cos(SUN_EL));

  // ---- the ground: one height picture that meets itself at the arena's edges; the shader and the game's things read the same one
  const hgt = new Float32Array(N * N), shade = new Float32Array(N * N);
  const read = (x, y) => { x = ((x % N) + N) % N; y = ((y % N) + N) % N; const i = x | 0, j = y | 0, u = x - i, v = y - j, i1 = (i + 1) % N, j1 = (j + 1) % N; return (hgt[j * N + i] * (1 - u) + hgt[j * N + i1] * u) * (1 - v) + (hgt[j1 * N + i] * (1 - u) + hgt[j1 * N + i1] * u) * v; };
  {
    const dune = (t) => { t -= Math.floor(t); return t < .7 ? ease(t / .7) ** 1.15 : 1 - ease((t - .7) / .3); };   // a long back and a steep lee side
    const pads = w0.worlds.map((p) => ({x: p.x, y: p.y, r: p.r * 1.5 + 14, h: 0})), raw = (x, y) => {
      const a = x * P, b = y * P, w1 = .55 * Math.sin(2 * a + b + 1) + .35 * Math.sin(a - 3 * b + 4), w2 = .5 * Math.sin(3 * a + 2 * b + 2) + .4 * Math.sin(4 * a - b);
      const m = .5 + .5 * Math.sin(2 * a - 2 * b + .7), m2 = .5 + .5 * Math.sin(a + 3 * b + 2.1);
      return 34 * dune((4 * a + 2 * b) / 6.2832 + w1 * .62) * (.35 + .65 * m) + 17 * dune((7 * a - 4 * b) / 6.2832 + w2 * .55) * (.25 + .75 * m2) + 5 * dune((13 * a + 9 * b) / 6.2832 + w1 + w2 * .5);
    };
    for (const p of pads) p.h = raw(p.x, p.y);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N * W, y = j / N * H; let h = raw(x, y);
      for (const p of pads) { const [dx, dy] = S.delta(p.x, p.y, x, y), d = Math.hypot(dx, dy); if (d < p.r + 130) h = lerp(p.h, h, ease((d - p.r) / 130)); }
      hgt[j * N + i] = h;
    }
    const st = W / N, sx = Math.cos(SUN_AZ), sy = Math.sin(SUN_AZ), up = Math.tan(SUN_EL);   // the dunes' own long shadows, worked out once
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = hgt[j * N + i]; let lit = 1; for (let k = 1.5; k < 30 && lit; k += k < 8 ? 1 : 2) { const over = read(i + sx * k, j + sy * k) - h - up * k * st; if (over > -2) lit = Math.min(lit, clamp(-over / 2.4, 0, 1)); } shade[j * N + i] = lit; }
  }
  const h = (x, y) => read(x / W * N, y / H * N), O = {x: 0, y: 0, h: 0}, at = (dx, dy) => h(O.x + dx, O.y + dy) - O.h;   // at: the ground under a point of the picture, against the ground under you
  const hTex = (() => { const d = new Uint16Array(N * N * 4), f = T.DataUtils.toHalfFloat; for (let i = 0; i < N * N; i++) { d[i * 4] = f(hgt[i]); d[i * 4 + 1] = f(shade[i]); d[i * 4 + 3] = f(1); } const t = new T.DataTexture(d, N, N, T.RGBAFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
  const nTex = (() => {   // soft noise that repeats
    const n = 256, d = new Uint8Array(n * n * 4), r = seeded(77), layer = (c) => { const g = Array.from({length: c * c}, r); return (x, y) => { x = x / n * c; y = y / n * c; const i = x | 0, j = y | 0, u = ease(x - i), v = ease(y - j), q = (a, b) => g[(b % c) * c + a % c]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); }; }, A = layer(8), B = layer(16), D = layer(32), E = layer(64);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (A(x, y) * .5 + B(x, y) * .28 + D(x, y) * .22); d[i + 1] = 255 * (B(y, x) * .5 + E(x, y) * .5); d[i + 2] = 255 * r(); d[i + 3] = 255; }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const HUMPS = 14, U = {uH: {value: hTex}, uN: {value: nTex}, uO: {value: new T.Vector3()}, uT: {value: 0}, uSun: {value: sun}, uHump: {value: Array.from({length: HUMPS}, () => new T.Vector4(0, 0, 0, 1))}};
  const SKYFN = 'vec3 hazeCol(vec3 d, vec3 s){ float a = max(0., dot(normalize(vec3(d.x, 0., d.z) + 1e-5), normalize(vec3(s.x, 0., s.z)))); return mix(vec3(.60, .40, .37), vec3(1.25, .74, .38), a * a * .85 + .15 * a); }';
  let scene, cam, dome, sunL;
  function polar() {   // rings that widen with distance, centred on you
    const R = phone ? 66 : 112, K = phone ? 96 : 176, pos = [0, 0, 0], nor = [0, 1, 0], idx = [];
    for (let i = 0; i < R; i++) { const t = i / (R - 1), r = 5 + 2700 * (t * .14 + .86 * t ** 3.1); for (let k = 0; k < K; k++) { const a = (k + (i % 2) * .5) / K * 6.283185; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); nor.push(0, 1, 0); } }
    for (let k = 0; k < K; k++) idx.push(0, 1 + (k + 1) % K, 1 + k);
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < K; k++) { const a = 1 + i * K + k, b = 1 + i * K + (k + 1) % K, c = a + K, d = b + K; if (i % 2) idx.push(a, b, d, a, d, c); else idx.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }
  function stage(c) {
    ({scene, cam} = c); const {R, lights} = c; scene.background = null; for (const l of lights) scene.remove(l);
    R.toneMappingExposure = 1.14; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    scene.fog = new T.Fog(new T.Color(.86, .58, .40), 380, 2500);
    scene.add(new T.HemisphereLight(0xc2cdec, 0xdc9760, 2.15));
    sunL = new T.DirectionalLight(0xffc48a, 4.3); sunL.castShadow = true; const q = sunL.shadow; q.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(q.camera, {left: -430, right: 430, top: 330, bottom: -330, near: 10, far: 1700}); q.bias = -.0012; q.normalBias = 1.6; q.radius = 2; scene.add(sunL, sunL.target); sunL.position.copy(sun).multiplyScalar(800);
    // sky: haze, a wide low sun, thin high dust, two pale moons, and stone needles far off in the murk
    dome = new T.Mesh(new T.SphereGeometry(4600, 48, 24), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uSun; uniform sampler2D uN; uniform float uT; ${SKYFN}
      float needles(float az, float y, float n, float seed){ float x = az / 6.28318 * n, i = floor(x), f = fract(x) - .5, r = fract(sin(i * 91.7 + seed) * 4375.5), r2 = fract(sin(i * 47.1 + seed) * 917.3); if (r < .42) return -.1;
        float top = .035 + .10 * r2 * r2 + .02 * r, wide = (.10 + .24 * r2) * (1. + .7 * smoothstep(top, 0., y)), edge = textureLod(uN, vec2(f * .4 + r, y * 5.), 0.).g - .5; return wide + edge * .09 - abs(f - (r - .7) * .3) > 0. ? top + edge * .012 : -.1; }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.), s = max(0., dot(d, uSun)); vec3 hz = hazeCol(d, uSun);
        vec3 c = mix(hz, mix(vec3(.36, .42, .60), vec3(.80, .62, .46), s * s), 1. - exp(-y * 5.2)); c = mix(c, vec3(.12, .20, .42), smoothstep(.22, .95, y) * .85);
        float cl = textureLod(uN, vec2(atan(d.z, d.x) * .4775 + uT * .0008, y * 2.3), 0.).r; cl = smoothstep(.5, .82, cl + .12 * textureLod(uN, d.xz * 2., 0.).g) * smoothstep(.03, .16, y) * (1. - smoothstep(.3, .6, y)); c = mix(c, vec3(1.3, .82, .55), cl * .42);
        vec3 m1 = normalize(vec3(.75, .36, .62)), m2 = normalize(vec3(.52, .24, .84)); float r1 = length(d - m1), r2 = length(d - m2);
        c += vec3(.55, .50, .52) * smoothstep(.092, .088, r1) * (.35 + .65 * smoothstep(-.06, .10, dot(d - m1, uSun) + .02)) * (.7 + .45 * textureLod(uN, (d - m1).xy * 3., 0.).r) * .6; c += vec3(.5, .42, .40) * smoothstep(.034, .031, r2) * .5;
        float az = atan(d.z, d.x) + 3.14159, n1 = needles(az, d.y, 46., 3.), n2 = needles(az, d.y, 27., 9.); if (d.y < n1) c = mix(c, hz * vec3(.66, .60, .74), .42); if (d.y < n2 * .8) c = mix(c, hz * vec3(.52, .44, .60), .55);
        c = mix(c, hz, exp(-y * 34.));
        c += vec3(1.5, .82, .36) * pow(s, 26.) * .5 + vec3(2.2, 1.35, .7) * pow(s, 340.) * 1.3 + vec3(12., 9., 6.) * smoothstep(.99935, .9996, s);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})); dome.renderOrder = -20; dome.frustumCulled = false; scene.add(dome);
    const mat = new T.MeshLambertMaterial({color: 0xffffff, fog: false});
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = `uniform sampler2D uH; uniform vec3 uO; uniform vec4 uHump[${HUMPS}]; varying vec2 vQ; varying vec3 vL; varying vec3 vB; float hh(vec2 q){ return textureLod(uH, q / ${W}. + ${.5 / N}, 0.).r; }\n` + sh.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = position; vQ = uO.xy + position.xz; vec2 g = vec2(0.); float b = 0.;
        for (int i = 0; i < ${HUMPS}; i++) { vec2 d = position.xz - uHump[i].xy; float e = uHump[i].z * exp(-dot(d, d) / (uHump[i].w * uHump[i].w)); b = max(b, e) + min(b, e) * .25; g += -2. * d / (uHump[i].w * uHump[i].w) * e; }
        transformed.y = hh(vQ) - uO.z + b; vL = transformed; vB = vec3(g, b);`);
      sh.fragmentShader = `uniform sampler2D uH, uN; uniform vec3 uSun; uniform float uT; varying vec2 vQ; varying vec3 vL; varying vec3 vB; float gShade; vec3 gN; ${SKYFN}\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `
        vec2 uv = vQ / ${W}. + ${.5 / N}; float e = ${1 / N}; float dist_ = length(vViewPosition);
        vec2 gr = vec2(texture2D(uH, uv + vec2(e, 0.)).r - texture2D(uH, uv - vec2(e, 0.)).r, texture2D(uH, uv + vec2(0., e)).r - texture2D(uH, uv - vec2(0., e)).r) / ${(2 * W / N).toFixed(4)} + vB.xy;
        gShade = texture2D(uH, uv).g; float slope = length(gr);
        vec4 nz = texture2D(uN, vQ / ${(W / 9).toFixed(3)}), nf = texture2D(uN, vQ / ${(W / 71).toFixed(3)}), nb = texture2D(uN, vQ / ${(W / 3).toFixed(3)});
        float px = max(length(dFdx(vQ)), length(dFdy(vQ)));   // wind ripples: long crooked lines, sharper on the crest, gone where they would shimmer
        float K1 = ${P.toFixed(9)}; float ph = dot(vQ, vec2(262., 141.)) * K1 + nz.r * 17. + nb.g * 9.; float rp = sin(ph), rc = cos(ph); float ra = (1. - smoothstep(1.1, 4.2, px)) * (.35 + .65 * nb.r) * smoothstep(.62, .25, slope);
        float ph2 = dot(vQ, vec2(71., 52.)) * K1 + nz.g * 9. + nb.r * 12.; float rb = (1. - smoothstep(5., 17., px)) * smoothstep(.7, .3, slope);
        vec2 rg = normalize(vec2(262., 141.)) * (rc * (.75 + .5 * rp)) * .32 * ra + normalize(vec2(71., 52.)) * cos(ph2) * .13 * rb + (nf.rg - .5) * .22 * (1. - smoothstep(.8, 5., px));
        gN = normalize(vec3(-gr.x - rg.x, 1., -gr.y - rg.y));
        vec3 sand = mix(vec3(.60, .33, .155), vec3(.80, .50, .27), smoothstep(.25, .8, nz.r + .25 * nb.g)); sand = mix(sand, vec3(.50, .235, .115), smoothstep(.28, .6, slope) * .6); sand *= .90 + .16 * nf.g + .10 * rp * ra;
        sand = mix(sand, sand * vec3(1.10, 1.04, .98), smoothstep(.4, 1., nb.b)); sand *= 1. - .22 * clamp(vB.z / 14., 0., 1.) * (.4 + nf.r);
        diffuseColor.rgb = sand;`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= gShade;')
        .replace('#include <opaque_fragment>', `
        { vec3 wd = normalize(vL - cameraPosition); float gl = step(.985, texture2D(uN, vQ / 43.).b) * pow(max(0., dot(reflect(wd, gN), uSun)), 3.) * gShade * (1. - smoothstep(.2, 1.2, px)); outgoingLight += vec3(1.2, .9, .6) * gl;   // grains that catch the sun
          float rim = pow(1. - max(0., dot(-wd, gN)), 4.) * gShade; outgoingLight += vec3(.55, .28, .10) * rim * .55 * max(0., dot(wd, uSun));
          outgoingLight = mix(outgoingLight, hazeCol(wd, uSun), 1. - exp(-pow(dist_ / 1050., 1.55))); }
        #include <opaque_fragment>`);
    };
    const ground = new T.Mesh(polar(), mat); ground.frustumCulled = false; ground.receiveShadow = true; scene.add(ground);
    built();
  }

  // ---- things that stand on the sand
  // what stands between the camera and your tank opens a round hole for it (a dithered rim, no sorting, no second pass), and what is right before the lens thins out
  const uTk = {value: new T.Vector3(0, 0, -1)}, uTR = {value: 26}, uHd = {value: new T.Vector3(0, 0, -1)}, uHR = {value: 0};   // uHd, uHR: the head of a worm that strikes; loose blocks and dust never fly before it
  const cut = (mat, near = 0) => {
    const was = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() || '', wash = was && was !== T.Material.prototype.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { if (wash) was(sh, r); sh.uniforms.uTk = uTk; sh.uniforms.uTR = uTR; if (near) { sh.uniforms.uHd = uHd; sh.uniforms.uHR = uHR; }
      sh.vertexShader = 'varying vec3 vCut;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCut = mvPosition.xyz;');
      sh.fragmentShader = 'varying vec3 vCut; uniform vec3 uTk; uniform float uTR;\n' + (near ? 'uniform vec3 uHd; uniform float uHR;\n' : '') + sh.fragmentShader.replace('void main() {', `void main() {
        { float L = length(uTk), t = dot(vCut, uTk) / (L * L), n = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
          if (uTR > 0. && t > 0. && t < 1. - .5 * uTR / L) { float d = length(vCut - uTk * t) / (uTR * (.45 + .55 * t)); if (d < .86 + .34 * n) discard; }
          ${near ? `if (uTR > 0. && length(vCut) < ${near.toFixed(1)} * (.45 + .55 * n)) discard; if (uHR > 0.) { float M = length(uHd), h = dot(vCut, uHd) / (M * M); if (h > 0. && h < 1.02 && length(vCut - uHd * h) < uHR * h * (.85 + .4 * n)) discard; }` : ''} }`); };
    mat.customProgramCacheKey = () => key + 'cut' + near + (wash ? was.toString().length : ''); mat.needsUpdate = true; return mat;
  };
  const lam = (o = {}) => new T.MeshLambertMaterial({vertexColors: true, color: 0xe8e2dc, ...o}), glow = () => new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  const inst = (geo, mat, max, cast = true) => { const m = new T.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = cast; m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (max < 60) { m.setColorAt(0, new T.Color(1, 1, 1)); m.instanceColor.setUsage(T.DynamicDrawUsage); } scene.add(m); return m; };
  const vg = (v, size, o = {}) => { const g = v.geometry(T, {size, jitter: .05, seed: 3, center: false, ...o}); g.translate(-.5 * size, 0, -.5 * size); return g; };
  let frill, spires, scat, foot, jaws, joints, spine, blobs, puffs, prints, rings;
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), qa = new T.Quaternion(), e3 = new T.Euler(), p3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color(), UP = new T.Vector3(0, 1, 0), v3 = new T.Vector3();
  function spireGeo(seed) {   // a needle of layered stone, cut by the wind: undercut bands, a cap that leans
    const v = new V2(), r = seeded(seed), tall = 26 + Math.floor(r() * 9), band = [0x8e4a33, 0xa65c3d, 0x7c3d30, 0xb97049, 0x6e3530]; let c = 0, ox = 0, oz = 0;
    for (let y = -4; y < tall; y++) {
      if (y % 4 === 0) { c = Math.floor(r() * 5); ox += (r() - .5) * .9; oz += (r() - .5) * .9; }
      const t = Math.max(0, y) / tall, wide = 6.4 * (1 - .52 * t) * (1 + (y % 7 === 0 || y % 7 === 1 ? -.13 : .04)) + (y < 1 ? 1.2 - y * .5 : 0) + (t > .82 ? 1.1 : 0);
      for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const a = Math.atan2(z - oz, x - ox), d = Math.hypot(x - ox, z - oz); if (d < wide * (1 + .13 * Math.sin(a * 3 + seed) + .07 * Math.sin(a * 7 + y * .3)) ) v.set(x, y, z, band[c]); }
    }
    const far = new V2(); for (const [k, c] of v.m) { const [x, y, z] = k.split(',').map(Number); far.set(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2), c); }
    const bury = (g) => { const P = g.attributes.position, I = g.index.array, keep = []; for (let i = 0; i < I.length; i += 6) { let top = -1e9; for (let k = 0; k < 6; k++) top = Math.max(top, P.getY(I[i + k])); if (top > -.25) for (let k = 0; k < 6; k++) keep.push(I[i + k]); } g.setIndex(keep); return g; };   // nothing under the sand
    return [bury(vg(v, 1 / 6.4, {jitter: .07, max: 2})), bury(vg(far, 2 / 6.4, {jitter: .07, max: 2}).translate(.5 / 6.4, 0, .5 / 6.4))];
  }
  function built() {
    spires = [11, 29, 53].flatMap((s) => { const [near, far] = spireGeo(s); return [inst(near, cut(lam()), 8), inst(far, lam(), 8, false)]; });
    { const v = new V2(), r = seeded(5); for (let k = 0; k < 5; k++) { const x = Math.round((r() - .5) * 9), z = Math.round((r() - .5) * 9), n = 1 + Math.floor(r() * 2); v.box(x, 0, z, x + n, n - 1 + Math.floor(r() * 2), z + n, k % 2 ? 0x8a4a34 : 0x6e3a30); } scat = inst(vg(v, 1), lam(), phone ? 70 : 130, !phone); }
    // worm: paddle feet, jaws, the soft joints between the plates, and the glowing cord that is left where a plate is gone
    { const v = new V2(); for (let k = 0; k <= 22; k++) { const t = k / 22, wide = 1.5 + 3.4 * t * (1.25 - t * .55), y = Math.round(3 * Math.sin(t * 2.6) - 5 * t * t), z0 = 2.5 * t * t; for (let z = Math.round(z0 - wide); z <= Math.round(z0 + wide); z++) v.box(-k, y, z, -k, y + (t < .5 ? 2 : 1), z, t > .86 || z >= Math.round(z0 + wide) && t > .3 ? 0xe2cfa2 : (phone ? k : k + z) % 5 ? 0x614b78 : 0x54406a); }   // a paddle: thick at the root, broad and edged with bone
      foot = inst(vg(v, 1 / 21), cut(lam({side: T.DoubleSide})), 40, !phone); }
    {   // the lower jaw: a bone trough with teeth on its rim, two tusks at its corners, hinged at the back of the mouth
      const v = new V2(); for (let z = -2; z <= 22; z++) { const t = Math.max(0, z) / 22, wide = Math.round(15 * (1 - .42 * t * t)), deep = Math.round(7 - 3 * t); for (let x = -wide; x <= wide; x++) { const e = Math.abs(x) / wide, y0 = -deep + Math.round(4 * e * e); for (let y = y0; y <= (e > .82 ? 1 : y0 + 1); y++) v.set(x, y, z, e > .82 && y > -1 ? 0xf0e0ba : y === y0 + 1 ? 0x7a4a62 : z % 4 === 0 ? 0x443056 : 0x54406a); }
        if (z > 1 && z % 3 === 0) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) v.box(s * wide - (k < 2 ? s : 0), 2 + k, z, s * wide, 2 + k, z + (k < 2 ? 1 : 0), k > 1 ? 0xfff4da : 0xe2cfa2); }
      for (let x = -8; x <= 8; x += 3) for (let k = 0; k < 4; k++) v.box(x, -2 + k, 22, x + (k < 2 ? 1 : 0), -2 + k, 23, k > 1 ? 0xfff4da : 0xe2cfa2); v.box(-9, -4, 21, 9, -2, 22, 0xe2cfa2);
      for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const w = k < 5 ? 2 : k < 9 ? 1 : 0, x = s * (13 + Math.round(3.2 * Math.sin(k / 12 * 2.6))), y = k - 1, z = 13 + Math.round(k * .75); v.box(x - w, y, z - w, x + w, y, z + w, k % 4 === 3 ? 0xcdb68c : 0xf4e8cc); }
      jaws = inst(vg(v, 1 / 21), cut(lam({side: T.DoubleSide})), 4); }
    {   // the frill: six bone-edged plates round the neck; it opens when the worm is angry
      const v = new V2(); for (let k = 0; k <= 15; k++) { const w = Math.round(1 + 4.4 * Math.sin(k / 15 * 2.5)), z = -Math.round(k * k * .045); for (let x = -w; x <= w; x++) v.box(x, k, z, x, k, z - 1, k > 13 || Math.abs(x) === w ? 0xe2cfa2 : k % 4 === 1 ? 0x22f0c0 : (phone ? k & 2 : k & 1) ? 0x614b78 : 0x54406a); }
      frill = inst(vg(v, 1 / 21), cut(lam({side: T.DoubleSide})), 28, !phone); }
    const ball = (n, c, c2) => { const v = new V2(); for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) if (Math.hypot(x, y * 1.15, z) < n + .4) v.set(x, y, z, (x * 3 + y * 5 + z * 7) % 4 === 0 ? c2 : c); const g = v.geometry(T, {size: 1 / n, jitter: .08, seed: 2, center: false}); g.translate(-.5 / n, -.5 / n, -.5 / n); return g; };
    joints = inst(ball(phone ? 4 : 5, 0x5e3d58, 0x6e4864), cut(lam()), 20, !phone); spine = inst(ball(3, SAP[0], SAP[1]), cut(glow()), 60, false); blobs = inst(ball(3, SAP[0], SAP[1]), cut(glow(), 60), 12, false);
    // dust: soft clouds lit by the sun
    const D = phone ? 110 : 240, quad = new T.PlaneGeometry(2, 2), pg = new T.InstancedBufferGeometry(); pg.index = quad.index; pg.setAttribute('position', quad.attributes.position); pg.instanceCount = 0;
    const a = new T.InstancedBufferAttribute(new Float32Array(D * 4), 4).setUsage(T.DynamicDrawUsage), b = new T.InstancedBufferAttribute(new Float32Array(D * 4), 4).setUsage(T.DynamicDrawUsage); pg.setAttribute('aP', a); pg.setAttribute('aS', b);
    const pm = new T.Mesh(pg, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute vec4 aP, aS; varying vec2 vU; varying vec4 vS; varying float vZ; void main(){ vU = position.xy; vS = aS; vec4 m = modelViewMatrix * vec4(aP.xyz, 1.); float c = cos(aS.y), s = sin(aS.y); m.xy += mat2(c, s, -s, c) * position.xy * aP.w; vZ = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform sampler2D uN; varying vec2 vU; varying vec4 vS; varying float vZ; void main(){ float r = length(vU); if (r > 1.) discard; float n = texture2D(uN, vU * .16 + vS.z).r * .75 + texture2D(uN, vU * .38 + vS.z * 3.).g * .35; float a = smoothstep(1., .15, r + (n - .5) * .9) * vS.x * smoothstep(18., 70., vZ); vec3 c = mix(vec3(.52, .27, .15), vec3(1.05, .68, .38), clamp(.5 + vU.y * .3 + (n - .5) * 1.4 + vS.w, 0., 1.)); gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})); pm.frustumCulled = false; pm.renderOrder = 6; scene.add(pm); puffs = {g: pg, a, b, max: D, list: []};
    {   // track prints
      const max = phone ? 150 : 320, m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexShader: 'attribute float aA; varying float vA; varying vec2 vU; void main(){ vA = aA; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying float vA; varying vec2 vU; void main(){ float e = smoothstep(0., .14, vU.x) * smoothstep(1., .86, vU.x); float bar = smoothstep(.15, .4, abs(fract(vU.y * 2.) - .5) * 2.); gl_FragColor = vec4(.16, .075, .045, vA * e * (.22 + .4 * bar)); }'}), max);
      m.frustumCulled = false; m.count = 0; m.renderOrder = 1; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.geometry.setAttribute('aA', new T.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(T.DynamicDrawUsage)); scene.add(m); prints = {m, list: [], max};
    }
    rings = Array.from({length: 8}, () => {   // warning circles: a disc and a rim that lie on the dunes
      const K = 56, pos = new Float32Array((K + 1) * 5 * 3), uv = [], ix = []; for (let j = 0; j < 5; j++) for (let k = 0; k <= K; k++) uv.push([.02, .4, .72, .9, 1][j], k / K); for (let j = 0; j < 4; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k; ix.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const m = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -20, uniforms: {uK: {value: 0}, uC: {value: new T.Color()}, uA: {value: 1}}, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying vec2 vU; uniform float uK, uA; uniform vec3 uC; void main(){ float r = vU.x; float rim = smoothstep(.88, .92, r); float dash = step(.32, fract(vU.y * 14.)); float fill = step(r, uK) * (.26 + .30 * smoothstep(uK - .16, uK, r)); float a = max(rim * (.35 + .65 * dash), fill) + .10; gl_FragColor = vec4(uC, a * uA); }'})); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; m.userData.K = K; scene.add(m);
      const u = m.material.uniforms, gm = m.material.clone(); gm.uniforms = {uK: u.uK, uC: u.uC, uA: {value: .38}}; gm.depthFunc = T.GreaterDepth; gm.polygonOffset = false; const g2 = new T.Mesh(g, gm); g2.frustumCulled = false; g2.renderOrder = 3; m.add(g2);   // still seen, fainter, where a worm stands in front of it
      return m; });
  }

  // ---- models view3d asks for by name
  const trim = (m) => { const {v, g, size} = m.userData.vox, a = g.geometry(T, {size, jitter: 0, seed: 1, center: false, hide: (x, y, z) => v.has(x, y, z)}); a.translate(-.5 * size, -.5 * size, -.5 * size); m.userData.gems = a; return m; };   // stone: no side of a glowsap block that lies inside the rock
  const voxPack = (v, g, size, k, shown) => {   // a thing that can be mined block by block: v the crust, g the glowsap (all of it, for chip3d.js), shown: what already glows through
    const hide = shut(v, g), grp = new T.Group(), shape = (q, o) => { const a = q.geometry(T, {size, hide, ...o, center: false}); a.translate(-.5 * size, -.5 * size, -.5 * size); return a; };
    grp.add(new T.Mesh(shape(v, {jitter: .06, seed: 5 + k}), cut(lam({emissive: 0x1c1222})))); grp.userData.gems = shape(shown, {jitter: .04, seed: 1}); grp.userData.vox = {v, g, size}; return grp;
  };
  // three tempers, three skins: [crust light, crust dark, belly, bone, flesh, eye]; the moving parts take the tint
  const SKINS = [
    {d: [0x54406a, 0x614b78, 0x493660], b: [0x3b2a4c, 0x443056], belly: [0x8a6272, 0x704c5e], bone: [0xe2cfa2, 0xf0e0ba], flesh: 0x7a4a62, eye: [0xeafff9, 0xb8ffee], tint: [1, 1, 1]},
    {d: [0xb98aa6, 0xc99ab4, 0xa87996], b: [0x9a6c8c, 0xa87a98], belly: [0xe0b8a8, 0xcfa296], bone: [0xf4e6c8, 0xfff2d8], flesh: 0xc07a88, eye: [0xfff6d0, 0xffe9a0], tint: [1.9, 1.75, 1.45]},
    {d: [0x3a2a36, 0x46313c, 0x31232e], b: [0x6a2430, 0x7c2c34], belly: [0x5a3a3c, 0x48302f], bone: [0xc9ac80, 0xdcc298], flesh: 0x7a2a34, eye: [0xffd24a, 0xffa42a], tint: [.62, .52, .5]},
  ];
  function wormPart(kind) {   // for each skin: a plate, the head, the tail. +Z is forward, up is +Y
    const K = SKINS[Math.floor((kind - 3) / 3)], part = (kind - 3) % 3 + 3, ma = K === SKINS[2], grub = K === SKINS[1], v = new Vox(), g = new Vox(), sh = new Vox(), r = seeded(kind * 97 + 5), DARK = K.d, DEEP = K.b, BONE = K.bone, put = (x, y, z, c) => v.set(x, y, z, c), pick = (a) => a[Math.floor(r() * a.length)];
    const sap = (x, y, z, c = SAP[0]) => { v.clear(x, y, z); g.set(x, y, z, c); sh.set(x, y, z, c); };
    if (part === 4) return wormHead(v, g, sh, K, kind, {put, pick, sap, ma, grub});
    const len = 7, HW = 8.8, HH = 6.8, tail = part === 5;
    for (let z = -len; z <= len; z++) {
      const t = z / len, taper = tail ? 1 - .68 * (1 - t) / 2 : .86 + .14 * (t + 1) / 2;   // each plate is a bell: narrow behind, its front lip stands over the one before it
      for (let x = -9; x <= 9; x++) for (let y = -8; y <= 9; y++) {
        const d = Math.hypot(x / (HW * taper), y / (HH * taper * (y < 0 ? .8 : 1))); if (d > 1) continue;
        const crust = d > .77, belly = y < -2, seam = y > -1 && (z === -1 || z === -5) && Math.abs(x) > 1 || y > 1 && Math.abs(x) === 4 && z < 4;
        if (crust && !seam) { let c = belly ? (z % 3 ? K.belly[0] : K.belly[1]) : z < 1 ? pick(DEEP) : pick(DARK); if (!belly && z >= len - 1) c = pick(BONE); put(x, y, z, c); }
        else if (d > .42) { g.set(x, y, z, SAP[Math.floor(r() * 2)]); if (seam && d > .66) sh.set(x, y, z, SAP[0]); }
        else put(x, y, z, K.flesh);
      }
    }
    const big = tail ? .6 : 1, high = grub ? 1 : 4; for (let k = 0; k < high * big; k++) { put(0, Math.min(9, 6 + k), 4 - k, BONE[k % 2]); put(0, Math.min(9, 6 + k), 3 - k, BONE[1]); if (ma) for (const s of [-1, 1]) put(s * 3, Math.min(9, 6 + k), 1 - k, BONE[k % 2]); }   // a fin down the back and a hook on each flank: the outline from far away
    if (!grub) for (const s of [-1, 1]) for (let k = 0; k < 3 * big; k++) { put(s * (6 + (k > 1 ? 1 : 0)), 4 + k, 5 - k * 2, BONE[0]); put(s * (6 + (k > 1 ? 1 : 0)), 4 + k, 4 - k * 2, BONE[1]); }
    return voxPack(v, g, 1 / 8.4, kind, sh);
  }
  // the face: a heavy brow over two big eyes with slit pupils, a blunt snout with teeth along its lip, and a mouth that is really hollow, with the glowing throat at its back. The lower jaw is its own part and moves (jaws below)
  function wormHead(v, g, sh, K, kind, {put, pick, sap, ma, grub}) {
    const BONE = K.bone, len = 9; for (let z = -8; z <= len; z++) {
      const t = z / len, wide = t > 0 ? 1 - .34 * t * t : 1 - .10 * t * t, tall = t > .15 ? 1 - .52 * (t - .15) : 1;
      for (let x = -9; x <= 9; x++) for (let y = -8; y <= 9; y++) {
        const d = Math.hypot(x / (8.9 * wide), y / ((y < 0 ? 5.8 : 7.4) * tall)); if (d > 1) continue; if (z > -1 && y < 0) continue;   // hollow: the mouth
        const crust = d > .76 || z > 7; if (z > -1 && y < 2 && Math.abs(x) < 6 && z < 8) { if (y === 1 || y === 0) put(x, y, z, z % 3 ? K.flesh : K.belly[1]); continue; }   // the palate
        if (crust) put(x, y, z, y < -2 ? (z % 3 ? K.belly[0] : K.belly[1]) : z < -4 ? pick(K.b) : pick(K.d)); else if (d > .42) g.set(x, y, z, SAP[(x + y + z) & 1]); else put(x, y, z, K.flesh);
      }
    }
    for (let x = -4; x <= 4; x++) for (let y = -5; y <= 0; y++) if (Math.hypot(x / 4.6, (y + 2.4) / 3) < 1) for (const z of [-2, -1]) sap(x, y, z, Math.hypot(x, y + 2.4) < 2 ? 0xd8fff4 : SAP[(x + y) & 1]);   // the throat
    for (let k = -4; k <= 4; k++) { const zz = 9 - ((k * k) >> 3), h = grub ? 1 : k % 2 ? 2 : 3; if (k % 2 === 0 || !grub) for (let y = 0; y < h; y++) put(k, -y, Math.min(9, zz - (Math.abs(k) > 3 ? 1 : 0)), BONE[y & 1]); }   // teeth on the lip
    for (const s of [-1, 1]) for (let z = 0; z < 7; z += 2) for (let y = 0; y < (grub ? 1 : 2); y++) put(s * (z > 4 ? 6 : 7), -y, z, BONE[y]);
    for (const s of [-1, 1]) {   // eyes that look ahead and to the side, set deep under the brow
      const X = grub ? 5 : 5, Y = grub ? 3 : 3, Z = 3, n = grub ? 3 : 3;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < 3; c++) { const x = s * (X + a), y = Y - 1 + b, z = Z + c; if (Math.hypot(a - 1, b - 1, c - 1) > 1.9) continue; const pupil = (a === 1 && (grub ? b > 0 : true) && c === 2) || (c === 1 && a === 2 && (grub ? b > 0 : true)); if (pupil) { v.clear(x, y, z); put(x, y, z, 0x140a12); sh.clear(x, y, z); g.clear(x, y, z); } else sap(x, y, z, K.eye[(a + b) & 1]); }
      if (!grub) for (let k = -1; k < 5; k++) { const y = 6 + (k > 2 ? 1 : 0) - (k < 1 ? 1 : 0); for (const q of [0, 1]) put(s * (3 + k), Math.min(9, y + q), 6 - (k > 2 ? 1 : 0) - q, q ? K.b[0] : BONE[k & 1]); put(s * (3 + k), y, 5 - (k > 2 ? 1 : 0), K.b[1]); }   // the angry brow, low in the middle
      if (!grub) for (const [y, z] of [[1, -3], [2, -6]]) sap(s * 8, y, z, K.eye[1]);
      put(s * 2, 4, 9, 0x20141c); put(s * 2, 4, 8, 0x20141c);   // nostrils
      const horn = grub ? 0 : ma ? 7 : 5; for (let k = 0; k < horn; k++) { put(s * Math.min(9, 5 + (k >> 1)), Math.min(9, 6 + (k >> 1)), -1 - k, BONE[k & 1]); put(s * Math.min(9, 5 + (k >> 1)), Math.min(9, 6 + (k >> 1)), Math.max(-9, -2 - k), BONE[k & 1]); }
    }
    if (ma) for (let k = 0; k < 5; k++) put(0, Math.min(9, 7 + (k & 1)), 4 - k * 2, BONE[k & 1]);
    return voxPack(v, g, 1 / 8.4, kind, sh);
  }
  const rock = (k) => k > 2 ? wormPart(k) : null;   // plain ore keeps the space rock's shape and rules (rock3d.js) in the theme's stone
  function tank(name) {
    const d = TANKS[name]; if (!d) return null; const size = 1 / (d.l + 2.5), v = new V2(), t = new V2(), g = new T.Group(), {w, l, h, a, b} = d, tw = Math.max(3, Math.round(w * .38)), top = 5 + h, mesh = (x, o) => new T.Mesh(vg(x, size, o), lam({color: 0xf2ece6})), gear = [];
    if (!d.hover) for (const s of [-1, 1]) {   // running gear: a dark box, road wheels with hubs, a mudguard; the links are their own blocks, so they run
      const x0 = s * (w - tw + 1), x1 = s * w; v.box(x0, 2, -l + 2, x1, 5, l - 2, C.darker); for (let k = 0; k < 4; k++) { const z = Math.round(-l + 4 + k * (2 * l - 8) / 3); v.box(x1 + s, 2, z - 1, x1 + s, 4, z + 1, C.grey); v.set(x1 + s, 3, z, C.tape); }
      v.box(x0, 8, -l + 1, x1 + s, 8, l - 1, b); v.box(x1 + s, 6, -l + 2, x1 + s, 7, l - 4, b); for (let z = -l + 4; z < l - 4; z += 5) v.set(x1 + s, 6, z, C.tape); v.box(x0, 8, l, x1 + s, 8, l, C.tape); gear.push((x0 + x1) / 2 * size);
    } else { v.box(-w, 3, -l + 1, w, 4, l - 2, C.darker); v.box(-w - 1, 4, -l + 2, w + 1, 5, l - 3, C.dark); for (const s of [-1, 1]) { v.box(s * (w + 1), 5, -l + 3, s * (w + 1), 7, l - 5, b); v.box(s * (w - 1), 6, -l, s * (w - 4), 9, -l + 3, C.dark); } }
    const iw = w - (d.hover ? 1 : tw), nose = l - 1;
    v.box(-iw, 3, -l + 1, iw, top - 2, nose - 2, a); for (let k = 0; k < 4; k++) v.box(-iw, 3, nose - 1 + k, iw, Math.max(4, top - 3 - k * 2), nose - 1 + k, k === 3 ? C.dark : a);   // a sloped front
    v.box(-w + 1, 9, -l + 3, w - 1, top - 1, nose - 5, a); v.box(-w + 1, 9, -2, w - 1, 9, 0, b); for (const s of [-1, 1]) v.box(s * (w - 1), 9, -l + 3, s * (w - 1), top - 2, -l + 5, b);
    v.box(-iw, top - 2, -l + 1, iw, top - 1, -l + 4, C.dark); for (let x = -iw + 1; x < iw; x += 2) v.box(x, top, -l + 1, x, top, -l + 4, C.darker); for (const s of [-1, 1]) { v.box(s * (iw - 1), top - 1, -l, s * (iw - 1), top + 3, -l, C.grey); v.set(s * (iw - 1), top + 4, -l, C.darker); }   // engine deck and exhausts
    v.box(-w + 1, 9, -l + 6, -w + 3, 11, -l + 9, C.olive); v.box(w - 3, 9, -l + 6, w - 1, 10, -l + 10, C.sand); v.box(w - 3, 9, -l + 8, w - 1, 11, -l + 8, 0x5c3f2a);   // a can and a bedroll: somebody lives in it
    for (const [x, y, z] of [[w - 1, top - 2, nose - 5], [-w + 1, top - 1, 1], [iw, 4, nose]]) if (v.has(x, y, z)) v.set(x, y, z, C.sand);
    if (d.drill) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const q = 3 - Math.ceil(k * .7); v.box(s * (iw - 1) - q, 5 - q, nose + 3 + k, s * (iw - 1) + q, 5 + q, nose + 3 + k, k % 2 ? C.grey : C.tape); }
    if (d.ram) { v.box(-w - 1, 1, l + 3, w + 1, 5, l + 3, C.tape); for (let x = -w - 1; x <= w; x += 4) v.box(x, 1, l + 3, x + 1, 5, l + 3, C.darker); v.box(-3, 3, l, 3, 3, l + 2, C.grey); }
    if (d.tiers) v.box(-w + 3, top, -l + 6, w - 3, top + 1, nose - 9, b);
    // the turret
    t.box(-3, 0, -3, 3, 0, 3, C.darker); t.box(-4, 1, -5, 4, 3, 3, b); t.box(-3, 1, 4, 3, 3, 4, b); t.box(-3, 4, -4, 3, 4, 2, a); t.box(-4, 2, -5, 4, 2, 3, a); t.box(-5, 1, -4, -5, 3, 0, C.dark); t.box(5, 1, -4, 5, 2, 0, C.dark); t.box(-2, 5, -4, 0, 5, -2, C.dark); t.box(3, 4, -5, 3, 9, -5, C.grey); t.set(3, 10, -5, C.orange); t.box(-4, 1, -7, 4, 2, -6, C.dark);
    let mz = 12; const lens = d.gun === 'lens', barrel = (x, y, n, c = C.grey, r = 0) => { t.box(x - r, y, 5, x + r, y + r, 5 + n, c); mz = Math.max(mz, 5 + n); };
    if (lens) { const n = d.gun === 'pot' ? 5 : 7; t.box(-1, 1, 5, 1, 3, 5 + n, C.grey); t.box(-2, 0, 4 + n, 2, 4, 6 + n, C.dark); t.box(-2, 0, 7 + n, 2, 4, 7 + n, C.orange); t.box(-2, 1, 7, 2, 3, 7, C.tape); mz = 7 + n; }
    else if (d.gun === 'pot') { t.box(-1, 1, 5, 1, 3, 8, C.dark); for (let k = 0; k < 5; k++) { const q = 1 + Math.round(k * .7), z = 9 + k; for (let x = -q; x <= q; x++) for (let y = -q; y <= q; y++) if (Math.max(Math.abs(x), Math.abs(y)) === q || k === 0) t.set(x, 2 + y, z, k === 4 ? C.tape : C.grey); } mz = 13; }   // a wide trumpet
    else if (d.gun === 'slug') { t.box(-1, 1, 5, 1, 3, 13, C.dark); t.box(-2, 0, 13, 2, 4, 15, C.grey); mz = 15; } else if (d.gun === 'fan') { for (const [q, n] of [[-3, 6], [0, 9], [3, 6]]) { t.box(q, 1, 5, q + (q < 0 ? 1 : q > 0 ? -1 : 0), 3, 5 + n, C.grey); t.box(q - 1, 1, 5 + n, q + 1, 3, 6 + n, C.orange); } mz = 15; } else if (d.gun === 'twin') { for (const q of [-2, 2]) { t.box(q, 1, 5, q + Math.sign(q), 2, 12, C.grey); t.box(q, 1, 12, q + Math.sign(q), 2, 13, C.orange); } mz = 13; } else if (d.gun === 'pair') { barrel(-3, 1, 9, C.dark, 1); barrel(3, 1, 9, C.dark, 1); t.box(-3, 1, -10, 3, 2, -8, C.grey); }
    else if (d.gun === 'long') { t.box(-1, 1, 5, 1, 3, 9, C.dark); t.box(0, 2, 10, 0, 3, 24, C.grey); t.box(-1, 1, 22, 1, 4, 24, C.orange); t.box(-1, 5, -1, 1, 6, 5, C.dark); t.set(0, 6, 6, C.glass); mz = 24; } else if (d.gun === 'rail') { t.box(-2, 1, 5, -2, 3, 21, C.dark); t.box(2, 1, 5, 2, 3, 21, C.dark); for (let z = 7; z < 21; z += 4) t.box(-2, 0, z, 2, 0, z + 1, C.gold); mz = 21; } else if (d.gun === 'pods') for (const s of [-1, 1]) { t.box(s * 5, 1, -3, s * 8, 4, 5, C.dark); for (const y of [1, 3]) for (const x of [5, 7]) t.set(s * x, y, 6, C.orange); }
    else if (d.gun === 'ball') for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) { const q = Math.hypot(x, y, z); if (q < 4.6 && q > 2.6) t.set(x, y + 7, z, (x + y + z) % 3 ? (x + y + z) & 1 ? C.white : C.glass : 0xff7ad0); }
    g.add(mesh(v)); const tm = mesh(t, {jitter: .03}); tm.name = 'turret'; tm.position.set(0, (top + (d.tiers ? 2 : 0)) * size, -size); tm.userData = {base: tm.position.clone(), unit: size}; g.add(tm);
    const fl = new T.Mesh(new T.BoxGeometry(size * 5, size * 5, size * 5), new T.MeshBasicMaterial({color: 0xfff2a0, toneMapped: false})); fl.name = 'flash'; fl.visible = false; fl.position.set(0, 2.5 * size, (mz + 3) * size); tm.add(fl);
    if (lens) { const e = new T.Mesh(new T.BoxGeometry(size * 2.6, size * 2.6, size * .8), new T.MeshBasicMaterial({color: SAP[0], toneMapped: false})); e.position.set(0, 2.5 * size, (mz + .7) * size); tm.add(e); }
    if (d.dome) { const hd = new V2(); for (let x = -2; x <= 2; x++) for (let y = 0; y <= 4; y++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, y - 2, z) < 2.7) hd.set(x, y, z, y > 2 ? C.orange : 0xf2b98a); hd.set(-1, 2, 2, 0x1a1a22); hd.set(1, 2, 2, 0x1a1a22); hd.box(-2, 3, 2, 2, 3, 2, C.glass); const q = mesh(hd, {jitter: .02}); q.position.set(1.6 * size, 5 * size, -size); tm.add(q); }   // the miner, half out of the hatch, goggles up
    const lamps = new T.Group(); lamps.name = 'lamps'; for (const s of [-1, 1]) { const q = new T.Mesh(new T.BoxGeometry(size * 2, size * 1.6, size), new T.MeshBasicMaterial({color: 0xfff2a0})); q.position.set(s * (iw - 1.5) * size, (top - 3) * size, (nose + .4) * size); lamps.add(q); } g.add(lamps);
    if (gear.length) { const n = 34, link = new T.InstancedMesh(new T.BoxGeometry(size * tw * 1.02, size * 1.1, size * 1.5), new T.MeshLambertMaterial({color: 0x4a4650}), n * 2); link.name = 'links'; link.frustumCulled = false; g.add(link); link.userData = {n, x: gear, l: (l - 3.2) * size, r: 3.3 * size, y: 3.6 * size}; run(link, 0); }
    else { const pad = new T.Mesh(new T.BoxGeometry(size * w * 1.7, size * .8, size * l * 1.5), new T.MeshBasicMaterial({color: SAP[0], toneMapped: false})); pad.position.y = 2.4 * size; g.add(pad); }
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; }); return g;
  }
  function run(link, go) {   // the links go round two wheels and two flats
    const {n, x, l, r, y} = link.userData, flat = 2 * l, half = Math.PI * r, all = 2 * (flat + half); let i = 0;
    for (const X of x) for (let k = 0; k < n; k++) {
      const s = ((k / n * all + go) % all + all) % all; let z, u, a = 0;
      if (s < flat) { z = l - s; u = -r; } else if (s < flat + half) { a = (s - flat) / r; z = -l - Math.sin(a) * r; u = -Math.cos(a) * r; } else if (s < 2 * flat + half) { z = -l + s - flat - half; u = r; } else { a = (s - 2 * flat - half) / r; z = l + Math.sin(a) * r; u = Math.cos(a) * r; }
      m4.compose(p3.set(X, y + u, z), q4.setFromAxisAngle(s3.set(1, 0, 0), a), s3.set(1, 1, 1)); link.setMatrixAt(i++, m4);
    }
    link.instanceMatrix.needsUpdate = true;
  }

  // ---- every frame
  const puff = (x, y, up, size, life, o = {}) => { if (puffs.list.length >= puffs.max) puffs.list.shift(); puffs.list.push({x, y, up, size, life, t: 0, vx: 0, vy: 0, vh: 6, grow: 1.6, a: .5, rot: Math.random() * 6.28, seed: Math.random(), tone: 0, ...o}); };
  const kept = new Map();
  const lie = (dx, dy, yaw, out) => { const e = 9, nx = -(at(dx + e, dy) - at(dx - e, dy)) / (2 * e), nz = -(at(dx, dy + e) - at(dx, dy - e)) / (2 * e); out.setFromUnitVectors(UP, v3.set(nx, 1, nz).normalize()); return out.multiply(q4.setFromAxisAngle(UP, yaw)); };
  function pose(s, m, dx, dy, dt, w) { if (phone) casts(m, Math.hypot(dx, dy) < 150);   // the hull lies on the slope and heels when it pulls away; the turret keeps to the aim
    let k = kept.get(s.id); if (!k) kept.set(s.id, k = {run: 0, nose: 0, side: 0, f: 0, gap: 0, dust: 0}); const hull = s.hull ?? s.a, c = Math.cos(hull), n = Math.sin(hull), f = s.vx * c + s.vy * n, inn = m.userData.inner, link = inn.getObjectByName('links'), hover = !link;
    if (dt > 0) { k.nose += (clamp((f - k.f) / dt * .00045, -.09, .09) - k.nose) * (1 - Math.exp(-dt * 7)); k.f = f; const d = hull - (k.h ?? hull), tr = Math.atan2(Math.sin(d), Math.cos(d)) / dt; k.h = hull; k.side += (clamp(tr * .03, -.07, .07) - k.side) * (1 - Math.exp(-dt * 6)); }
    lie(dx, dy, -hull, qa); if (!k.q) k.q = qa.clone(); else k.q.slerp(qa, 1 - Math.exp(-dt * 9)); m.quaternion.copy(k.q).multiply(q4.setFromEuler(e3.set(k.side, 0, k.nose + (hover ? 0 : Math.sin(w.t * 23) * .0035 * Math.min(1, Math.abs(f) / 60)), 'XYZ')));
    m.position.y = at(dx, dy) + (hover ? 2.5 + Math.sin(w.t * 2.4) * .8 : -.6); const t = inn.getObjectByName('turret'); if (t) t.rotation.y = hull - s.a;
    const SZ = m.scale.x, sp = Math.hypot(s.vx, s.vy), half = SZ * .47; if (link && Math.abs(f) > 2) { k.run += f * dt / SZ; run(link, k.run); }
    k.gap += sp * dt; if (k.gap > 7.4 && !hover) { k.gap = 0; for (const e of [-1, 1]) { if (prints.list.length >= prints.max) prints.list.shift(); prints.list.push({x: s.x - c * SZ * .5 - n * half * e, y: s.y - n * SZ * .5 + c * half * e, a: hull, t: w.t, w: SZ * .27}); } }
    k.dust += dt * Math.min(1, sp / 110) * (phone ? 13 : 26); while (k.dust > 1) { k.dust--; const e = Math.random() < .5 ? -1 : 1; puff(s.x - c * SZ * .85 - n * half * e + RND(-3, 3), s.y - n * SZ * .85 + c * half * e + RND(-3, 3), RND(1, 4), RND(4, 8), RND(.8, 1.7), {vx: s.vx * .22 - c * 12 + RND(-9, 9), vy: s.vy * .22 - n * 12 + RND(-9, 9), vh: RND(5, 13), a: .30 * Math.min(1, sp / 90), grow: 3.2}); }
  }
  const SKIN = {grump: 0, grub: 1, ma: 2}, tints = SKINS.map((k) => new T.Color(...k.tint)), kindOf = (o) => o.worm ? (o.seg === 0 ? 4 : o.tail ? 5 : 3) + SKIN[o.mood || 'grump'] * 3 : null;
  function place(rk, dx, dy, rP, rQ, kind) {   // worms carry their own height and heading; stone sits in the sand
    const r = rk.r0 ?? rk.r;
    if (rk.worm) { rP.set(dx, at(dx, dy) + rk.z, dy); rQ.setFromEuler(e3.set(-(rk.pitch || 0), Math.PI / 2 - rk.ang, Math.sin(rk.seg * 1.3 + rk.z * .02) * .07, 'YXZ')); return; }
    rP.set(dx, at(dx, dy) + r * .28, dy); rQ.setFromEuler(e3.set(Math.sin(kind * 7 + r) * .35, rk.x * 1.7, Math.cos(kind * 5 + r) * .3, 'YXZ'));
  }
  const things = (w) => { const a = w.rocks.filter((o) => !o.spire && !o.worm); for (const q of w.worms || []) if (q.st !== 'gone' && q.st !== 'travel') for (const p of q.parts) if (!p.dead) a.push(p); return a; };   // a worm is drawn as it comes up, before anything can touch it
  const splats = [], head = new T.Vector3(); let headR = 40;
  // is a thing r wide anywhere in the picture? (a flat test on the ground, with room to spare for its shadow)
  const eyeAt = {x: 0, y: 0, c: 1, s: 0, t: 1, k: 1};
  const look = () => { const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; eyeAt.x = cam.position.x; eyeAt.y = cam.position.z; eyeAt.c = -e[8] / l; eyeAt.s = -e[10] / l; const t = Math.tan(cam.fov * Math.PI / 360) * cam.aspect / Math.max(.5, l); eyeAt.t = t; eyeAt.k = Math.hypot(1, t); };
  const sees = (dx, dy, r) => { const x = dx - eyeAt.x, y = dy - eyeAt.y, f = x * eyeAt.c + y * eyeAt.s, s = Math.abs(y * eyeAt.c - x * eyeAt.s); return f > -r && s - f * eyeAt.t < r * eyeAt.k; };
  function frame(w, me, dt) {
    { const q = (w.worms || []).find((q) => q.atk?.k === 'slam'), h = q?.parts[0]; uHR.value = 0; if (h && !h.dead) { const [dx, dy] = S.delta(O.x, O.y, h.x, h.y); head.set(dx, at(dx, dy) + h.z, dy); headR = h.r0; uHd.value.copy(head).applyMatrix4(cam.matrixWorldInverse); if (uHd.value.z < -20) uHR.value = h.r0 * 1.25; } }
    uTk.value.set(0, me ? 10 : 0, 0).applyMatrix4(cam.matrixWorldInverse); U.uT.value = w.t; dome.position.copy(cam.position); const near = (dx, dy, far) => dx * dx + dy * dy < far * far;
    const n3 = [0, 0, 0, 0, 0, 0]; (w.spires || []).forEach((o, i) => { const [dx, dy] = S.delta(O.x, O.y, o.x, o.y), d = Math.hypot(dx, dy), k = i % 3 * 2 + (d > (phone ? 420 : 800) ? 1 : 0); if (n3[k] >= 8 || d > 330 && !sees(dx, dy, o.r * 2)) return; m4.compose(p3.set(dx, at(dx, dy) - 3, dy), q4.setFromAxisAngle(UP, i * 2.1), s3.set(o.r * 1.12, o.r * (1.25 + (i * 37 % 10) * .06), o.r * 1.12)); spires[k].setMatrixAt(n3[k]++, m4); }); spires.forEach((s, k) => { s.count = n3[k]; s.instanceMatrix.needsUpdate = true; });
    {   // pebbles that stay where they are, so you see yourself move
      let np = 0; const CELL = 900, M = scat.instanceMatrix.count, r = seeded(91); for (let i = 0; i < M; i++) { const a = r() * CELL, b = r() * CELL, z = .8 + r() * r() * 2.2, x = ((a - O.x) % CELL + CELL) % CELL - CELL / 2, y = ((b - O.y) % CELL + CELL) % CELL - CELL / 2; if (!sees(x, y, 12)) continue; m4.compose(p3.set(x, at(x, y) - .6, y), q4.setFromAxisAngle(UP, a), s3.setScalar(z * clamp((1 - Math.hypot(x, y) / (CELL / 2)) * 5, 0, 1))); scat.setMatrixAt(np++, m4); } scat.count = np; scat.instanceMatrix.needsUpdate = true;
    }
    // worms: what the mined blocks do not draw (feet, jaws, joints), the wave over a hidden one, and the sand they throw
    let nr2 = 0, nf = 0, nj = 0, ns = 0, nb = 0, nw = 0, nJaw = 0; for (const q of U.uHump.value) q.z = 0;
    const hump = (dx, dy, amp, rad) => { if (nw < HUMPS) U.uHump.value[nw++].set(dx, dy, amp, rad); }, face = (p) => qa.setFromEuler(e3.set(-(p.pitch || 0), Math.PI / 2 - p.ang, 0, 'YXZ'));
    for (const q of w.worms || []) {
      if (q.st === 'gone') continue; const tint = tints[SKIN[q.mood || 'grump']], under0 = q.st === 'travel', rise = q.st === 'rise', at0 = q.parts.map((p) => { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); return {p, dx, dy, y: at(dx, dy) + p.z}; });
      at0.forEach(({p, dx, dy, y}, k) => {
        const r = p.r0, under = 1 - clamp(p.u * 1.6, 0, 1), moving = rise || p.u > .03 && p.u < .97;
        if (under0 ? k < 7 : k % 2 === 0 || moving && k < 6) hump(dx, dy, under0 ? r * (k ? .62 - .06 * k : .98 + .10 * Math.sin(w.t * 7)) * (.55 + .45 * Math.min(1, q.t)) : lerp(r * .14, r * .5, under) * (p.dead ? .3 : 1), r * (under0 ? (k ? 1.25 : .95) : 1.5));
        const spray = under0 ? (k < 1 ? 46 : k < 3 ? 16 : 4) : rise ? (k < 3 ? 26 : 0) : moving ? 16 : p.dead ? 0 : 1.6, big = moving || q.st !== 'up';
        if (near(dx, dy, 900) && Math.random() < spray * dt * (phone ? .5 : 1)) { const a = RND(0, 6.28), e = RND(.5, 1.15) * r; puff(p.x + Math.cos(a) * e, p.y + Math.sin(a) * e, RND(2, 10), RND(9, 18) * (big ? 1.4 : .8), RND(1.1, 2.3), {vx: Math.cos(a) * 16, vy: Math.sin(a) * 16, vh: RND(8, under0 && !k ? 62 : moving ? 40 : 18), a: big ? .5 : .24, grow: 2}); }
        if (under0) return;
        const nx = at0[k + 1]; if (nx) { const g = Math.min(r, nx.p.r0); if (!p.dead && !nx.p.dead) { if (nj < 20) { m4.compose(p3.set((dx + nx.dx) / 2, (y + nx.y) / 2 - g * .06, (dy + nx.dy) / 2), q4.setFromAxisAngle(UP, -p.ang), s3.setScalar(g * .68)); joints.setColorAt(nj, tint); joints.setMatrixAt(nj++, m4); } }
          else for (let i = 0; i < 4 && ns < 60; i++) { const t = (i + .5) / 4; m4.compose(p3.set(lerp(dx, nx.dx, t), lerp(y, nx.y, t) - g * .2, lerp(dy, nx.dy, t)), q4.setFromAxisAngle(UP, i + w.t), s3.setScalar(g * (.2 + .03 * Math.sin(w.t * 5 + i + k)))); spine.setMatrixAt(ns++, m4); } }
        if (p.dead || !sees(dx, dy, r * 2.5)) return;
        if (k) for (const e of [-1, 1]) { if (nf >= 40) break; const st = Math.sin(w.t * 5 - k * 1.1 + (e > 0 ? 0 : 1.4)); face(p); p3.set(e * r * .86, -r * .22, 0).applyQuaternion(qa); p3.x += dx; p3.y += y; p3.z += dy; qa.multiply(q4.setFromEuler(e3.set(0, st * .45, (st * .3 - .25) * e, 'XYZ'))); m4.compose(p3, qa, s3.set(-e * r * .92, r * .92, r * .92)); foot.setColorAt(nf, tint); foot.setMatrixAt(nf++, m4); }
        else {   // the head: the jaw drops with q.gape, the frill stands up with the temper
          const g = q.gape || 0, open = .10 + .05 * Math.sin(w.t * 2.6) + g * .8, mad = clamp((q.atk ? 1 : .35) + g * .3 + (q.mood === 'ma' ? .15 : 0), 0, 1);
          if (nJaw < 4) { face(p); p3.set(0, -r * .10, -r * .12).applyQuaternion(qa); p3.x += dx; p3.y += y; p3.z += dy; qa.multiply(q4.setFromEuler(e3.set(open, 0, 0, 'XYZ'))); m4.compose(p3, qa, s3.set(r * .98, r * .9, r * .98)); jaws.setColorAt(nJaw, tint); jaws.setMatrixAt(nJaw++, m4); }
          if (q.mood !== 'grub') for (let i = 0; i < 7 && nr2 < 28; i++) { const a = (i - 3) * .52; face(p); p3.set(Math.sin(a) * r * .84, Math.cos(a) * r * .74, -r * .5).applyQuaternion(qa); p3.x += dx; p3.y += y; p3.z += dy; qa.multiply(q4.setFromEuler(e3.set(-1.25 + mad * .95 + .05 * Math.sin(w.t * 3 + i), 0, -a, 'ZXY'))); m4.compose(p3, qa, s3.setScalar(r * (.95 + .4 * mad))); frill.setColorAt(nr2, tint); frill.setMatrixAt(nr2++, m4); } }
      });
    }
    bellFrame(w);
    // warning circles, and the glowsap on its way down
    for (const m of rings) m.visible = false; let nr = 0;
    const ringAt = (x, y, r, k, c, a) => { const m = rings[nr++]; if (!m) return; const [dx, dy] = S.delta(O.x, O.y, x, y), P1 = m.geometry.attributes.position, K = m.userData.K; let i = 0; for (const j of [.02, .4, .72, .9, 1]) for (let q = 0; q <= K; q++) { const t = q / K * 6.28318, X = dx + Math.cos(t) * j * r, Y = dy + Math.sin(t) * j * r; P1.setXYZ(i++, X, at(X, Y) + 1.5, Y); } P1.needsUpdate = true; const u = m.material.uniforms; u.uK.value = k; u.uC.value.setHex(c); u.uA.value = a; m.visible = true; };
    for (const t of w.tells || []) {
      const k = clamp((w.t - t.t0) / (t.at - t.t0), 0, 1); ringAt(t.x, t.y, t.r, k, k > .72 && (w.t * 12 | 0) % 2 ? 0xff7a30 : 0xff2a12, .95);
      if (t.k !== 'spit') { if (Math.random() < dt * (10 + 30 * k)) { const a = RND(0, 6.28), e = RND(.2, 1) * t.r; puff(t.x + Math.cos(a) * e, t.y + Math.sin(a) * e, 1, RND(4, 9), RND(.5, 1), {vh: RND(12, 34), a: .35}); } }
      else if (nb < 12) { const [ax, ay] = S.delta(O.x, O.y, t.fx, t.fy), [bx, by] = S.delta(O.x, O.y, t.x, t.y); m4.compose(p3.set(lerp(ax, bx, k), lerp(at(ax, ay) + t.fz, at(bx, by), k) + Math.sin(k * 3.1416) * 62, lerp(ay, by, k)), q4.setFromEuler(e3.set(w.t * 6, w.t * 4, 0, 'XYZ')), s3.setScalar(5.6)); blobs.setMatrixAt(nb++, m4); }
    }
    for (let i = splats.length - 1; i >= 0; i--) { const q = splats[i]; q.t += dt; if (q.t >= 3) { splats.splice(i, 1); continue; } ringAt(q.x, q.y, q.r * .8, 1, SAP[0], .55 * (1 - q.t / 3)); }
    for (const [m, n] of [[foot, nf], [jaws, nJaw], [frill, nr2], [joints, nj], [spine, ns], [blobs, nb]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    { let n = 0; const A = prints.m.geometry.attributes.aA; prints.list = prints.list.filter((p) => w.t - p.t < 16 && w.t >= p.t); for (const p of prints.list) { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); if (!near(dx, dy, 700)) continue; lie(dx, dy, Math.PI / 2 - p.a, qa); m4.compose(p3.set(dx, at(dx, dy) + .5, dy), qa, s3.set(p.w, 1, 8)); prints.m.setMatrixAt(n, m4); A.setX(n++, Math.min(1, (16 - w.t + p.t) / 7)); } prints.m.count = n; prints.m.instanceMatrix.needsUpdate = A.needsUpdate = true; }
    {   // dust, far to near
      const E = cam.position, li = puffs.list, dr = Math.exp(-dt * 1.9); for (let i = li.length - 1; i >= 0; i--) { const p = li[i]; p.t += dt; if (p.t >= p.life) { li.splice(i, 1); continue; } p.x += (p.vx + 7) * dt; p.y += (p.vy - 4) * dt; p.up += p.vh * dt; p.vx *= dr; p.vy *= dr; p.vh *= dr; const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); p.dx = dx; p.dy = dy; p.hy = at(dx, dy) + p.up; p.far = Math.hypot(dx - E.x, p.hy - E.y, dy - E.z); }
      if (uHR.value) { const hx = head.x - E.x, hy = head.y - E.y, hz = head.z - E.z, M = Math.hypot(hx, hy, hz); for (const p of li) { const x = p.dx - E.x, y = p.hy - E.y, z = p.dy - E.z, t = (x * hx + y * hy + z * hz) / (M * M); p.dim = t > 0 && t < 1 && Math.hypot(x - hx * t, y - hy * t, z - hz * t) < headR * t + p.size * 1.6 ? .22 : 1; } } else for (const p of li) p.dim = 1; li.sort((a, b) => b.far - a.far); li.forEach((p, i) => { const k = p.t / p.life; puffs.a.setXYZW(i, p.dx, p.hy + p.size * .4, p.dy, p.size * (1 + p.grow * Math.sqrt(k))); puffs.b.setXYZW(i, p.dim * p.a * Math.min(1, k * 9) * (1 - k) ** 1.3, p.rot + k * .5, p.seed, p.tone); }); puffs.g.instanceCount = li.length; puffs.a.needsUpdate = puffs.b.needsUpdate = true;
    }
  }
  // the picture climbs over a worm that lies between it and the tank
  let lift = 0, tip = 0, swing = 0, away = 0;
  const gapTo = (p) => { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); return Math.hypot(dx, dy) - p.r0; };
  // what to look at on a worm that is up: its head, if the picture can turn that far, or else the plate nearest to the middle
  function face(q, slam, eye, look) { const h = q.parts[0], turn = (p) => { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y), a = Math.atan2(dy - eye.z, dx - eye.x) - Math.atan2(look.z - eye.z, look.x - eye.x); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); }; if (slam || !h.dead && gapTo(h) < 620 && turn(h) < 1.5) return h; let g = null, d = 1.5; for (const p of q.parts) if (!p.dead && turn(p) < d) { d = turn(p); g = p; } return g; }
  function clear(eye, look, w, dt) {
    const L = Math.hypot(eye.x, eye.z) || 1, cx = eye.x / L, cz = eye.z / L; let need = 0;
    for (const o of w.rocks) if (o.worm && o.u > .15) { const [dx, dy] = S.delta(O.x, O.y, o.x, o.y), along = dx * cx + dy * cz, off = Math.abs(dy * cx - dx * cz), r = o.r0 * 1.15; if (off > r || along < -r * .4 || along > L + r) continue; const t = clamp((along + r * .5) / L, .3, 1), side = Math.sqrt(1 - (off / r) ** 2), top = at(dx, dy) + (o.z || 0) + r * side + 12; need = Math.max(need, (top - 14 * (1 - t)) / t - eye.y); }
    lift += (clamp(need, 0, L * .55) - lift) * (1 - Math.exp(-dt * (need > lift ? 7 : 2))); eye.y += lift; look.y -= lift * .5; const s = 1 - .25 * Math.min(1, lift / L); eye.x *= s; eye.z *= s;
    let up = 0, side = 0, back = 0; { const q = (w.worms || []).find((q) => q.atk?.k === 'slam') || (w.worms || []).find((q) => q.st === 'up' && q.parts.some((p) => !p.dead && gapTo(p) < 330)), slam = q?.atk?.k === 'slam', h = q && face(q, slam, eye, look), wall = q ? clamp(1 - (Math.min(...q.parts.map((p) => p.dead ? 999 : gapTo(p))) - 20) / 200, 0, 1) : 0; if (q && !slam) back = wall * .55; if (h && !h.dead) { const [dx, dy] = S.delta(O.x, O.y, h.x, h.y), far = Math.hypot(dx - eye.x, dy - eye.z), a = Math.atan2(at(dx, dy) + h.z + h.r0 * .9 - eye.y, far), b = Math.atan2(look.y - eye.y, Math.hypot(look.x - eye.x, look.z - eye.z)); const v = cam.fov * Math.PI / 360, wide = Math.atan(Math.tan(v) * cam.aspect), R = Math.atan(h.r0 / far), upR = cam.aspect < 1 ? .52 : .5, turn = Math.atan2(dy - eye.z, dx - eye.x) - Math.atan2(look.z - eye.z, look.x - eye.x), off = Math.atan2(Math.sin(turn), Math.cos(turn)), over = Math.abs(off) + R * .9 - wide * (cam.aspect < 1 ? .92 : .7), high = a - b - v * upR;
      if (Math.abs(off) < 2.2) { up = clamp(high, 0, cam.aspect < 1 ? .24 : .3); side = Math.sign(off) * clamp(over, 0, slam ? .6 : .75); back = Math.max(back, clamp(Math.max(high - .16, 0) * 1.2 + Math.max(over - .3, 0) * .6, 0, .4)); } } }   // a rearing head stays in the picture, under the bars and beside the map: the camera tips and turns to it and, for the rest, steps back
    if ((w.tells || []).some((t) => t.at > w.t && Math.hypot(...S.delta(O.x, O.y, t.x, t.y)) < t.r + 20)) back = Math.max(back, cam.aspect < 1 ? .75 : .3);   // in a red circle the whole circle belongs in the picture, clear of the buttons
    tip += (up - tip) * (1 - Math.exp(-dt * 6)); if (tip > .001) look.y += Math.tan(tip) * Math.hypot(look.x - eye.x, look.z - eye.z) * 1.15;
    swing += (side - swing) * (1 - Math.exp(-dt * 6)); if (Math.abs(swing) > .001) { const x = look.x - eye.x, z = look.z - eye.z, c = Math.cos(swing), n = Math.sin(swing); look.x = eye.x + x * c - z * n; look.z = eye.z + x * n + z * c; }
    away += (back - away) * (1 - Math.exp(-dt * 5)); if (away > .001) { eye.x *= 1 + away; eye.y *= 1 + away * .6; eye.z *= 1 + away; }
  }
  function centre(me) { O.x = me.x; O.y = me.y; O.h = h(me.x, me.y); U.uO.value.set(me.x, me.y, O.h); }   // before anything of a frame is placed
  function boom(x, y, r, n, up = 60) { n = Math.round(n * (phone ? .55 : 1)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + RND(-.2, .2), v = RND(.5, 1.3) * r * 1.5; puff(x + Math.cos(a) * r * RND(.1, .6), y + Math.sin(a) * r * RND(.1, .6), RND(0, 6), r * RND(.2, .38), RND(1.1, 2.4), {vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: RND(.1, 1) * up, a: .46, grow: 1.7, tone: RND(-.1, .15)}); } }
  function event(e, juice) {   // what the worms do, seen
    const clods = (n, v0, z, c, hot, up) => { for (let i = 0; i < n; i++) { const a = RND(0, 6.28), v = RND(v0 * .3, v0); juice.block({x: e.x, y: e.y, h: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: RND(up * .3, up), g: 0, z: RND(z * .35, z), life: RND(.9, 1.7), t: 0, hot, c: c[i % c.length], w: RND(-6, 6)}); } };
    if (e.k === 'throat') { clods(phone ? 5 : 9, 120, 3.4, SAP, 1, 110); return; } if (e.k === 'bell') { boom(e.x, e.y, 26, 10, 26); return; } if (e.k === 'belldown') { boom(e.x, e.y, 34, 14, 80); clods(16, 140, 5, [0xe0ac34, 0xf6d070, 0x5c3f2a], 0, 150); return; }
    if (e.k === 'thud') { boom(e.x, e.y, e.r, 36, e.of === 'slam' ? 70 : 150); clods(phone ? 14 : 30, 150, 4.5, [0xb8733f, 0x9a5a33, 0xd09058], 0, 150); }
    else if (e.k === 'splat') { boom(e.x, e.y, e.r * .7, 8, 30); splats.push({x: e.x, y: e.y, r: e.r, t: 0}); if (splats.length > 4) splats.shift(); clods(12, 90, 3, SAP, 1, 90); }
    else if (e.k === 'wormup' || e.k === 'wormdown') boom(e.x, e.y, 60, 18, 70); else if (e.k === 'plate') { boom(e.x, e.y, e.r, 10, 40); clods(phone ? 8 : 16, 130, 7, [0x3f2b47, 0xcdb68c, 0x4b3453], 0, 130); } else if (e.k === 'wormdead') { boom(e.x, e.y, 90, 44, 120); clods(24, 160, 4, SAP, 1, 170); }
  }
  // ---- small things built of the same blocks: the supper bell, what stands at a base, and the pictures in the shop. All are 1 high, standing on 0
  const box1 = (v) => { const b = v.bounds(), n = Math.max(b.max[1] - b.min[1] + 1, (b.max[0] - b.min[0] + 1) * .8), g = new T.Group(), q = v.geometry(T, {size: 1 / n, jitter: .05, seed: 9, center: 'bottom'}); g.add(new T.Mesh(q, cut(lam({color: 0xf2ece6}), 60))); return g; };
  const MAKE = {
    bell(v) { for (const s of [-1, 1]) for (let y = 0; y < 15; y++) { const x = s * Math.round(9 - y * .5); v.box(x, y, -4 + (y >> 2), x, y, -3 + (y >> 2), y % 5 ? 0x5c3f2a : C.tape); v.box(x, y, 3 - (y >> 2), x, y, 4 - (y >> 2), y % 5 ? 0x5c3f2a : C.tape); } v.box(-4, 15, -1, 4, 16, 0, 0x6e4a30); v.box(-9, 0, -4, 9, 0, 4, C.darker); v.box(-5, 0, 7, 5, 0, 7, C.red); },
    bay(v) { v.box(-10, 0, -8, 10, 1, 8, 0x5b5557); for (let x = -8; x <= 8; x++) { const h = Math.round(9 - x * x * .09); for (let z = -6; z <= 6; z++) for (let y = 2; y <= h; y++) if (y > h - 2 || Math.abs(z) > 5) v.set(x, y, z, y > h - 2 ? (x + 20) % 4 < 1 ? C.tealD : C.sand : C.cream); } v.box(-4, 2, 6, 4, 7, 6, C.darker); v.box(-4, 8, 6, 4, 8, 7, C.orange); v.box(-3, 2, 7, -2, 4, 7, C.grey); v.box(7, 8, -3, 8, 14, -2, C.grey); v.box(6, 15, -4, 9, 15, -1, C.dark); v.box(-9, 2, 3, -9, 5, 6, C.olive); },   // a round-roofed work shed
    tower(v) { v.box(-5, 0, -5, 5, 0, 5, 0x5b5557); for (const x of [-4, 4]) for (const z of [-4, 4]) v.box(x, 1, z, x, 10, z, C.dark); for (let y = 2; y < 10; y += 3) { v.box(-4, y, -4, 4, y, -4, C.grey); v.box(-4, y, 4, 4, y, 4, C.grey); v.box(-4, y, -4, -4, y, 4, C.grey); v.box(4, y, -4, 4, y, 4, C.grey); } v.box(-6, 11, -6, 6, 11, 6, C.sand); for (const s of [-6, 6]) { v.box(s, 12, -6, s, 13, 6, C.red); v.box(-6, 12, s, 6, 13, s, C.red); } v.box(-2, 12, -2, 2, 16, 2, C.tealD); v.box(-1, 14, 3, -1, 15, 11, C.dark); v.box(1, 14, 3, 1, 15, 11, C.dark); v.box(-2, 14, 10, 2, 15, 11, C.orange); },   // sandbags on a scaffold, twin guns
    yard(v) { v.box(-11, 0, -7, 11, 1, 7, 0x5b5557); for (let x = -9; x < 10; x += 3) v.box(x, 1, 5, x + 1, 1, 6, C.tape); for (const s of [-1, 1]) for (const z of [-5, 4]) v.box(s * 9, 2, z, s * 10, 12, z + 1, C.sand); v.box(-11, 13, -5, 11, 14, 5, C.orange); v.box(-11, 13, -5, 11, 13, 5, C.dark); v.box(2, 9, -1, 2, 12, -1, C.grey); v.box(1, 8, -2, 3, 8, 0, C.tape); v.box(-5, 2, -3, 3, 4, 3, C.teal); v.box(-6, 2, -4, -6, 3, 4, C.darker); v.box(4, 2, -4, 4, 3, 4, C.darker); v.box(-3, 5, -2, 1, 6, 2, C.cream); },   // a gantry over half a tank
    derrick(v) { v.box(-6, 0, -6, 6, 0, 6, 0x5b5557); for (let y = 1; y < 22; y++) { const w = Math.round(5.5 - y * .2); for (const x of [-w, w]) for (const z of [-w, w]) v.set(x, y, z, C.red); if (y % 5 === 0) { v.box(-w, y, -w, w, y, -w, C.cream); v.box(-w, y, w, w, y, w, C.cream); v.box(-w, y, -w, -w, y, w, C.cream); v.box(w, y, -w, w, y, w, C.cream); } } v.box(-2, 22, -2, 2, 23, 2, C.dark); v.box(0, 1, 0, 0, 22, 0, C.grey); v.box(-1, 1, -1, 1, 4, 1, SAP[0]); },
    tank(v) { for (const x of [-4, 4]) for (const z of [-4, 4]) v.box(x, 0, z, x, 8, z, 0x5c3f2a); for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z) < 6.4) v.box(x, 9, z, x, 17, z, (Math.abs(Math.atan2(z, x) * 3) | 0) & 1 ? 0xb4754a : 0x9c6340); for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) < 5.2) v.set(x, 18, z, C.dark); v.box(-6, 13, -1, 6, 13, 1, C.tealD); v.box(0, 4, 5, 0, 9, 5, C.grey); },
    dish(v) { v.box(-4, 0, -4, 4, 2, 4, C.cream); v.box(-1, 3, -1, 1, 8, 1, C.grey); for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { const d = Math.hypot(x, y); if (d < 8.4) v.set(x, 14 + y, Math.round(-3 + d * d * .07), d > 7 ? C.orange : (x + y) & 1 ? C.white : C.cream); } v.box(0, 14, 0, 0, 14, 6, C.dark); v.set(0, 14, 7, C.red); },
    crates(v) { v.box(-7, 0, -4, -2, 5, 1, 0x8a5a36); v.box(-1, 0, -4, 5, 4, 1, C.olive); v.box(-5, 6, -3, 0, 10, 1, C.tape); v.box(1, 0, 3, 5, 5, 7, 0x6e4a30); for (const [x, y] of [[-7, 2], [-1, 2], [1, 2]]) v.box(x, y, x === 1 ? 7 : 1, x + 4, y, x === 1 ? 7 : 1, C.darker); },
    // pictures only
    supper(v) { MAKE.bell(v); for (let y = 0; y < 11; y++) { const r = [6.6, 6, 5, 4.4, 4.2, 4.1, 4, 3.8, 3.2, 2, 1][y]; for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) if (Math.hypot(x, z) < r) v.set(x, y + 4, z, y === 0 ? 0xffe9a8 : y === 1 || y === 6 ? 0x8a5a14 : 0xf0bc3c); } },
    planet(v) { MAKE.crates(v); v.box(-9, 0, 8, 9, 0, 9, C.tape); v.box(8, 0, -3, 8, 18, -3, C.grey); v.box(1, 12, -3, 7, 18, -3, C.orange); v.box(3, 14, -3, 5, 16, -3, C.cream); },
    bot(v) { v.box(-5, 2, -4, 5, 9, 4, C.tape); v.box(-5, 2, -4, 5, 3, 4, 0x8a5a20); v.box(-3, 4, 5, 3, 8, 5, C.white); v.box(-1, 5, 6, 0, 6, 6, C.darker); v.box(-3, 10, -3, 3, 11, 3, C.grey); v.box(-1, 12, -1, 0, 13, 0, 0xfff2a0); v.box(6, 4, 0, 8, 5, 5, C.grey); v.box(8, 2, 5, 8, 8, 6, C.dark); for (const s of [-3, 2]) v.box(s, 0, -2, s + 1, 1, 2, C.darker); },
    harvester(v) { v.box(-7, 3, -7, 7, 9, 6, C.sand); v.box(-7, 7, 2, 7, 12, 6, C.teal); v.box(-5, 9, 7, 5, 11, 7, C.glass); v.box(-9, 0, 9, 9, 3, 12, C.grey); for (let x = -9; x <= 9; x += 3) v.box(x, 0, 13, x + 1, 1, 13, C.tape); v.box(-5, 10, -6, 5, 10, 0, SAP[0]); for (const s of [-1, 1]) v.box(s * 8, 0, -7, s * 9, 4, 6, C.darker); },
    gem(v) { for (let y = -8; y <= 8; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.abs(x) + Math.abs(z) + Math.abs(y) * .62 < 5.6) v.set(x, y, z, x + z > 1 ? SAP[1] : x - z > 1 ? SAP[0] : SAP[2]); },
    'up:shield'(v) { for (let x = -8; x <= 8; x++) for (let y = -10; y <= 8; y++) if (Math.abs(x) <= (y > -2 ? 8 : 8 + y + 2) ) { const e = Math.abs(x) >= (y > -2 ? 7 : 7 + y + 2) || y > 6; v.box(x, y, 0, x, y, e ? 2 : 1, e ? C.cream : x < 0 ? C.teal : C.tealD); } v.box(-1, -5, 2, 1, 4, 2, C.orange); v.box(-4, 0, 2, 4, 1, 2, C.orange); },
    'up:energy'(v) { v.box(-5, 0, -4, 5, 13, 4, C.dark); v.box(-5, 3, -4, 5, 4, 4, C.tape); v.box(-3, 14, -2, 3, 15, 2, C.grey); for (const [x, y, n] of [[0, 11, 3], [-1, 9, 3], [-2, 7, 5], [0, 6, 3], [-1, 5, 2], [-2, 3, 2]]) v.box(x, y, 5, x + n - 1, y + 1, 5, 0xffe27a); },
    'up:speed'(v) { v.box(-9, 0, -3, 9, 1, 3, C.darker); for (let x = -9; x <= 9; x += 3) v.box(x, -1, -3, x + 1, 8, 3, C.dark); for (const x of [-6, 0, 6]) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a, b) < 3.4) v.box(x + a, 4 + b, 4, x + a, 4 + b, 5, Math.hypot(a, b) < 1.3 ? C.tape : C.grey); v.box(-9, 9, -3, 9, 10, 3, C.dark); },
    'up:turn'(v) { for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const d = Math.hypot(a, b); if (d < 9.3 && d > 6.4 && !(a > 0 && b > 0 && a < 6)) v.box(a, b + 9, 0, a, b + 9, 2, C.teal); } for (let k = 0; k < 6; k++) v.box(1 + k, 18 - 5 + k - 2, 0, 1 + k, 18 + 5 - k - 2, 2, C.orange); v.box(-2, 7, 0, 2, 11, 2, C.cream); },
    'up:damage'(v) { v.box(-4, 0, -4, 4, 9, 4, C.gold); v.box(-4, 1, -4, 4, 1, 4, 0x8a6420); for (let y = 10; y < 19; y++) { const w = Math.round(4 - (y - 10) ** 1.5 * .15); v.box(-w, y, -w, w, y, w, y > 15 ? C.red : C.grey); } },
    'up:fire'(v) { for (const [x, h] of [[-7, 0], [0, 3], [7, 6]]) { v.box(x - 2, h, -2, x + 2, h + 6, 2, C.gold); v.box(x - 2, h + 1, -2, x + 2, h + 1, 2, 0x8a6420); v.box(x - 1, h + 7, -1, x + 1, h + 9, 1, C.grey); v.set(x, h + 10, 0, C.red); } },
  };
  const made = {}, thing = (n) => { if (made[n]) return made[n]; if (!MAKE[n]) return null; const v = new V2(); MAKE[n](v); return made[n] = box1(v); };
  const clapper = () => { const v = new V2(); for (let y = 0; y < 10; y++) { const r = [6.8, 6, 5, 4.4, 4.2, 4.1, 4, 3.7, 3, 1.4][y]; for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z); if (d < r && (d > r - 1.6 || y > 7)) v.set(x, y - 10, z, y === 0 ? 0xffe9a8 : y === 1 || y === 6 ? 0x8a5a14 : y > 5 ? 0xf6d070 : 0xe0ac34); } } v.box(-1, -13, -1, 1, -8, 1, C.darker); v.box(-1, 0, 0, 1, 1, 0, C.darker); return new T.Mesh(v.geometry(T, {size: 1 / 24, jitter: .03, seed: 3, center: false}), cut(lam({color: 0xffffff}))); };
  let bells = null;
  function bellFrame(w) {
    const b = (w.bells || []).find((q) => q.hp > 0); if (!b) { if (bells) bells.visible = false; return; }
    if (!bells) { bells = new T.Group(); bells.add(shady(thing('bell').clone(true))); const c = shady(clapper()); c.name = 'c'; c.position.y = .88; bells.add(c); scene.add(bells); }
    const [dx, dy] = S.delta(O.x, O.y, b.x, b.y), age = w.t - b.t0, drop = age < .4 ? (1 - age / .4) ** 2 * 60 : 0, hit = b.hit ? Math.exp(-(w.t - b.hit) * 2.5) : 0; bells.visible = true; bells.position.set(dx, at(dx, dy) + drop - .5, dy); bells.scale.setScalar(42); bells.rotation.set(hit * .3 * Math.sin(w.t * 18), .6, (b.hp < 2 ? .14 : 0)); bells.getObjectByName('c').rotation.x = Math.sin(w.t * 5.2) * (.45 + hit * .5);
  }
  // ---- a base: a paved pad you drive onto, posts with the owner's lamps, buildings round the rim
  const bases = new Map(); let padGeo, padFar;
  const paved = (plain) => {
    const v = new V2(); for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) { const d = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .72); if (d > 20) continue; const edge = d > 18.4; v.set(x, 0, z, edge ? plain ? 0x8a733e : ((x + z) >> 1) & 1 ? C.tape : C.darker : plain ? 0x6e6562 : d > 14 && d < 15.2 ? C.cream : x % 7 === 0 || z % 7 === 0 ? 0x5b5557 : (x * 13 + z * 7) % 31 === 0 ? 0x857a72 : 0x736a66); if (edge && !plain) for (let y = 1; y < 5; y++) v.set(x, -y, z, 0x4b4346); }
    for (const [x, z] of [[14, 14], [-14, 14], [-14, -14], [14, -14]]) { v.box(x - 1, 1, z - 1, x, 9, z, C.dark); v.box(x - 1, 5, z - 1, x, 5, z, C.tape); } return vg(v, 1 / 17, {max: plain ? 40 : 9, flat: true});
  };
  const casts = (m, on) => { if (m.userData.cast === on) return; m.userData.cast = on; m.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial && !o.userData.low) o.castShadow = on; }); };   // on a phone only what is near throws a shadow: each one is drawn a second time for it
  const shady = (m) => { m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; }); return m; };
  function base(p, dx, dy, colour, building, on) {
    let b = bases.get(p.id); if (!b) {
      b = new T.Group(); { const pad = new T.Mesh(padGeo ||= paved(), cut(lam(), 60)); pad.receiveShadow = true; pad.userData.low = 1; b.add(pad); b.userData.pad = pad; } b.userData.has = {}; scene.add(b); bases.set(p.id, b);
      b.userData.lamps = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = new T.Mesh(new T.BoxGeometry(.13, .13, .13), new T.MeshBasicMaterial({toneMapped: false})); l.position.set(x * .82, .62, z * .82); b.add(l); return l; });
    }
    if (!b.userData.dressed) { b.userData.dressed = 1; const n = String(p.id).split('').reduce((a, c) => a + c.charCodeAt(0), 0), set = {mine: ['derrick', 'tank'], gun: ['crates', 'tank'], dock: ['tank', 'crates'], school: ['dish', 'crates']}[S.giftOf(p)] || [['derrick', 'crates'], ['tank', 'dish'], ['crates', 'tank']][n % 3]; set.forEach((k, i) => { const m = shady(thing(k).clone(true)), a = 4 + i * .62; m.scale.setScalar({derrick: 1.05, tank: .72, dish: .7, crates: .34}[k]); if (k !== 'derrick') (b.userData.small ||= []).push(m); m.position.set(Math.cos(a) * 1.34, 0, Math.sin(a) * 1.34); m.rotation.y = n + i; b.add(m); }); }
    b.visible = on && sees(dx, dy, p.r * 3.4 + 40); if (!b.visible) return; b.position.set(dx, at(dx, dy) - .2, dy); b.scale.setScalar(p.r * 1.12); col.setStyle(colour); for (const l of b.userData.lamps) l.material.color.copy(col);
    if (phone) { const tiny = Math.hypot(dx, dy) > 430; b.userData.pad.geometry = tiny ? padFar ||= paved(true) : padGeo; for (const m of b.userData.small || []) m.visible = !tiny; }   // far off a base is a plain slab with its big buildings
    const close = !phone || Math.hypot(dx, dy) < p.r + 140; if (b.userData.cast !== close) casts(b, close); const need = {bay: !!p.levels.bay, tower: (p.levels.battery || 0) > 0, yard: (p.levels.yard || 0) > 0}, has = b.userData.has, A = {bay: 2.5, tower: .9, yard: -.6};
    for (const k in need) {
      if (need[k] && !has[k]) { const m = has[k] = shady(thing(k).clone(true)); m.position.set(Math.cos(A[k]) * 1.3, 0, Math.sin(A[k]) * 1.3); m.rotation.y = -A[k] + 1.57; b.add(m); b.userData.cast = null; } else if (!need[k] && has[k]) { b.remove(has[k]); has[k] = null; }
      if (has[k]) has[k].scale.setScalar(.6 * (1 + .12 * (((k === 'tower' ? p.levels.battery : k === 'yard' ? p.levels.yard : 1) || 1) - 1)));
    }
  }
  const goneBases = (w) => { const s = new Set(w.worlds.map((p) => p.id)); for (const [id, b] of bases) if (!s.has(id)) b.visible = false; };
  return {stage, cut, hole: uTR, thing, trim, look, sees, scene: () => scene, head: () => uHR.value ? [head, headR] : null, rock, ship: tank, pose, place, things, kindOf, centre, clear, frame, event, base, goneBases, at, puffs: () => puffs.list.length};
}
