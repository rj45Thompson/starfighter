// The look of the desert world (themes.js, ?world=dunes), hung into view3d.js at the places it asks a theme: ground, sky and light, tanks, sandstone, lodeworms, bases, dust, tracks and warning circles.
// Drawing only, no rules (those are worms.js). Everything is built here from the same small blocks as the space world (voxel.js); no model file is loaded, so a better model can take any part's place later.
import {Vox} from './voxel.js';
const SUN_AZ = 2.35, SUN_EL = .30;   // where the low sun stands (arena angle, height)
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const seeded = (s) => () => (s = s * 16807 % 2147483647) / 2147483647, RND = (a, b) => a + Math.random() * (b - a);
class V2 extends Vox { box(a, b, c, d, e, f, k) { return super.box(Math.min(a, d), Math.min(b, e), Math.min(c, f), Math.max(a, d), Math.max(b, e), Math.max(c, f), k); } }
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
    const R = phone ? 84 : 116, K = phone ? 132 : 190, pos = [0, 0, 0], nor = [0, 1, 0], idx = [];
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
  const lam = (o = {}) => new T.MeshLambertMaterial({vertexColors: true, color: 0xe8e2dc, ...o}), glow = () => new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  const inst = (geo, mat, max, cast = true) => { const m = new T.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = cast; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); return m; };
  const vg = (v, size, o = {}) => { const g = v.geometry(T, {size, jitter: .05, seed: 3, center: false, ...o}); g.translate(-.5 * size, 0, -.5 * size); return g; };
  let spires, scat, foot, jaws, joints, spine, blobs, puffs, prints, rings;
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), qa = new T.Quaternion(), e3 = new T.Euler(), p3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color(), UP = new T.Vector3(0, 1, 0), v3 = new T.Vector3();
  function spireGeo(seed) {   // a needle of layered stone, cut by the wind: undercut bands, a cap that leans
    const v = new V2(), r = seeded(seed), tall = 26 + Math.floor(r() * 9), band = [0x8e4a33, 0xa65c3d, 0x7c3d30, 0xb97049, 0x6e3530]; let c = 0, ox = 0, oz = 0;
    for (let y = -4; y < tall; y++) {
      if (y % 4 === 0) { c = Math.floor(r() * 5); ox += (r() - .5) * .9; oz += (r() - .5) * .9; }
      const t = Math.max(0, y) / tall, wide = 6.4 * (1 - .52 * t) * (1 + (y % 7 === 0 || y % 7 === 1 ? -.13 : .04)) + (y < 1 ? 1.2 - y * .5 : 0) + (t > .82 ? 1.1 : 0);
      for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const a = Math.atan2(z - oz, x - ox), d = Math.hypot(x - ox, z - oz); if (d < wide * (1 + .13 * Math.sin(a * 3 + seed) + .07 * Math.sin(a * 7 + y * .3)) ) v.set(x, y, z, band[c]); }
    }
    return vg(v, 1 / 6.4, {jitter: .07});
  }
  function built() {
    spires = [11, 29, 53].map((s) => inst(spireGeo(s), lam(), 8));
    { const v = new V2(), r = seeded(5); for (let k = 0; k < 5; k++) { const x = Math.round((r() - .5) * 9), z = Math.round((r() - .5) * 9), n = 1 + Math.floor(r() * 2); v.box(x, 0, z, x + n, n - 1 + Math.floor(r() * 2), z + n, k % 2 ? 0x8a4a34 : 0x6e3a30); } scat = inst(vg(v, 1), lam(), phone ? 70 : 130, !phone); }
    // worm: paddle feet, jaws, the soft joints between the plates, and the glowing cord that is left where a plate is gone
    { const v = new V2(); for (let k = 0; k <= 22; k++) { const t = k / 22, wide = 1.5 + 3.4 * t * (1.25 - t * .55), y = Math.round(3 * Math.sin(t * 2.6) - 5 * t * t), z0 = 2.5 * t * t; for (let z = Math.round(z0 - wide); z <= Math.round(z0 + wide); z++) v.box(-k, y, z, -k, y + (t < .5 ? 2 : 1), z, t > .86 || z >= Math.round(z0 + wide) && t > .3 ? 0xe2cfa2 : (k + z) % 5 ? 0x614b78 : 0x54406a); }   // a paddle: thick at the root, broad and edged with bone
      foot = inst(vg(v, 1 / 21), lam({side: T.DoubleSide}), 40); }
    { const v = new V2(); for (let k = 0; k <= 26; k++) { const t = k / 26, r = 4.2 * (1 - t) ** .7 + .5, X = -7 * Math.sin(t * 2.5) + 6 * t * t, Z = k * .95; for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) if (Math.hypot(x, y * 1.2) < r) v.set(Math.round(X) + x, y, Math.round(Z), t < .22 ? 0x54406a : (k >> 1) % 4 === 0 ? 0xcdb68c : t > .7 ? 0xfaf0d4 : 0xe6d6ac); if (k > 9 && k < 22 && k % 4 < 2) v.box(Math.round(X) + Math.round(r), -1, Math.round(Z), Math.round(X) + Math.round(r) + 2, 0, Math.round(Z), 0xfaf0d4); }   // a hooked tusk with teeth on its inner side
      jaws = inst(vg(v, 1 / 21), lam({side: T.DoubleSide}), 4); }
    const ball = (n, c, c2) => { const v = new V2(); for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) if (Math.hypot(x, y * 1.15, z) < n + .4) v.set(x, y, z, (x * 3 + y * 5 + z * 7) % 4 === 0 ? c2 : c); const g = v.geometry(T, {size: 1 / n, jitter: .08, seed: 2, center: false}); g.translate(-.5 / n, -.5 / n, -.5 / n); return g; };
    joints = inst(ball(5, 0x5e3d58, 0x6e4864), lam(), 20); spine = inst(ball(3, SAP[0], SAP[1]), glow(), 60, false); blobs = inst(ball(3, SAP[0], SAP[1]), glow(), 12, false);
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
  const voxPack = (v, g, size, k, shown) => {   // a thing that can be mined block by block: v the crust, g the glowsap (all of it, for chip3d.js), shown: what already glows through
    const grp = new T.Group(), cut = (q, o) => { const a = q.geometry(T, {size, ...o, center: false}); a.translate(-.5 * size, -.5 * size, -.5 * size); return a; };
    grp.add(new T.Mesh(cut(v, {jitter: .06, seed: 5 + k}), lam({emissive: 0x1c1222}))); grp.userData.gems = cut(shown, {jitter: .04, seed: 1}); grp.userData.vox = {v, g, size}; return grp;
  };
  function wormPart(kind) {   // 3 a plate, 4 the head, 5 the tail. +Z is forward, up is +Y
    const v = new Vox(), g = new Vox(), sh = new Vox(), r = seeded(kind * 97 + 5), DARK = [0x54406a, 0x614b78, 0x493660], DEEP = [0x3b2a4c, 0x443056], BONE = [0xe2cfa2, 0xf0e0ba], put = (x, y, z, c) => v.set(x, y, z, c), pick = (a) => a[Math.floor(r() * a.length)];
    const len = kind === 4 ? 8 : 7, HW = 8.8, HH = 6.8, sap = (x, y, z, c = SAP[0]) => { v.clear(x, y, z); g.set(x, y, z, c); sh.set(x, y, z, c); };
    for (let z = -len; z <= len; z++) {
      const t = z / len, taper = kind === 4 ? (t > .1 ? 1 - .36 * (t - .1) : 1 - .12 * (.1 - t)) : kind === 5 ? 1 - .68 * (1 - t) / 2 : .86 + .14 * (t + 1) / 2, fl = kind === 4 ? (t > 0 ? 1 - .42 * t : 1) : 1;   // each plate is a bell: narrow behind, its front lip stands over the one before it
      for (let x = -9; x <= 9; x++) for (let y = -8; y <= 9; y++) {
        const d = Math.hypot(x / (HW * taper), y / (HH * taper * fl * (y < 0 ? .8 : 1))); if (d > 1) continue;
        const crust = d > .77, belly = y < -2, seam = y > -1 && kind !== 4 && (z === -1 || z === -5) && Math.abs(x) > 1 || kind !== 4 && y > 1 && Math.abs(x) === 4 && z < 4;
        if (crust && !seam) { let c = belly ? (z % 3 ? 0x8a6272 : 0x704c5e) : z < 1 ? pick(DEEP) : pick(DARK); if (!belly && kind !== 4 && z >= len - 1 || kind === 4 && y > 0 && z > 4 && Math.abs(x) < 3) c = pick(BONE); put(x, y, z, c); }
        else if (d > .42) { g.set(x, y, z, SAP[Math.floor(r() * 2)]); if (seam && d > .66) sh.set(x, y, z, SAP[0]); }
        else put(x, y, z, 0x7a4a62);
      }
    }
    if (kind !== 4) {   // a tall fin down the back and a hook on each flank: the outline from far away
      const big = kind === 5 ? .6 : 1; for (let k = 0; k < 4 * big; k++) { put(0, Math.min(9, 6 + k), 4 - k, BONE[k % 2]); put(0, Math.min(9, 6 + k), 3 - k, BONE[1]); } for (const s of [-1, 1]) for (let k = 0; k < 3 * big; k++) { put(s * (6 + (k > 1 ? 1 : 0)), 4 + k, 5 - k * 2, BONE[0]); put(s * (6 + (k > 1 ? 1 : 0)), 4 + k, 4 - k * 2, BONE[1]); }
    } else {   // a digger's face: a broad bone prow like a shovel, six lamps for eyes that are seen from the side too, a horned crest, a glowing gullet
      for (let x = -9; x <= 9; x++) { const back = (x * x) >> 4; for (let y = -5; y <= -3 + (Math.abs(x) < 3 ? 1 : 0); y++) for (let d = 0; d < 2; d++) put(x, y, 9 - back - d, BONE[(x + y) & 1]); }
      for (let x = -3; x <= 3; x++) for (let y = -1; y <= 1; y++) for (let z = 7; z <= 8; z++) if (Math.abs(x) < 3 || y < 1) sap(x, y, z, SAP[(x + y) & 1]);
      for (const s of [-1, 1]) for (const [x, y, z] of [[4, 4, 4], [6, 3, 1], [7, 2, -2]]) { for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) sap(s * (x + dx), y + dy, z + dz, dy ? 0xb8ffee : 0xeafff9); for (const dz of [0, 1]) put(s * x, y + 2, z + dz, BONE[dz]); }
      for (const s of [-1, 0, 1]) for (let k = 0; k < (s ? 5 : 4); k++) for (let d = 0; d < 2; d++) put(s * (3 + (k >> 1)), Math.min(9, 6 + (k >> (s ? 1 : 0))), (s ? -1 : 2) - k * 2 + d, BONE[(k + d) % 2]);
    }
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
    let mz = 12; const lens = d.gun === 'lens' || d.gun === 'pot', barrel = (x, y, n, c = C.grey, r = 0) => { t.box(x - r, y, 5, x + r, y + r, 5 + n, c); mz = Math.max(mz, 5 + n); };
    if (lens) { const n = d.gun === 'pot' ? 5 : 7; t.box(-1, 1, 5, 1, 3, 5 + n, C.grey); t.box(-2, 0, 4 + n, 2, 4, 6 + n, C.dark); t.box(-2, 0, 7 + n, 2, 4, 7 + n, C.orange); t.box(-2, 1, 7, 2, 3, 7, C.tape); mz = 7 + n; }
    else if (d.gun === 'slug') { t.box(-1, 1, 5, 1, 3, 13, C.dark); t.box(-2, 0, 13, 2, 4, 15, C.grey); mz = 15; } else if (d.gun === 'fan') { barrel(-3, 2, 6); barrel(0, 2, 9); barrel(3, 2, 6); } else if (d.gun === 'twin') { barrel(-2, 2, 7); barrel(2, 2, 7); } else if (d.gun === 'pair') { barrel(-3, 1, 9, C.dark, 1); barrel(3, 1, 9, C.dark, 1); t.box(-3, 1, -10, 3, 2, -8, C.grey); }
    else if (d.gun === 'long') barrel(0, 2, 17); else if (d.gun === 'rail') { t.box(-2, 1, 5, -2, 3, 21, C.dark); t.box(2, 1, 5, 2, 3, 21, C.dark); for (let z = 7; z < 21; z += 4) t.box(-2, 0, z, 2, 0, z + 1, C.gold); mz = 21; } else if (d.gun === 'pods') for (const s of [-1, 1]) { t.box(s * 5, 1, -3, s * 8, 4, 5, C.dark); for (const y of [1, 3]) for (const x of [5, 7]) t.set(s * x, y, 6, C.orange); }
    else if (d.gun === 'ball') for (let x = -5; x <= 5; x++) for (let y = 0; y <= 10; y++) for (let z = -5; z <= 5; z++) { const q = Math.hypot(x, y - 5, z); if (q < 5.5 && q > 3.5) t.set(x, y + 1, z, (x + y + z) & 1 ? C.white : C.glass); }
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
  function pose(s, m, dx, dy, dt, w) {   // the hull lies on the slope and heels when it pulls away; the turret keeps to the aim
    let k = kept.get(s.id); if (!k) kept.set(s.id, k = {run: 0, nose: 0, side: 0, f: 0, gap: 0, dust: 0}); const hull = s.hull ?? s.a, c = Math.cos(hull), n = Math.sin(hull), f = s.vx * c + s.vy * n, inn = m.userData.inner, link = inn.getObjectByName('links'), hover = !link;
    if (dt > 0) { k.nose += (clamp((f - k.f) / dt * .00045, -.09, .09) - k.nose) * (1 - Math.exp(-dt * 7)); k.f = f; const d = hull - (k.h ?? hull), tr = Math.atan2(Math.sin(d), Math.cos(d)) / dt; k.h = hull; k.side += (clamp(tr * .03, -.07, .07) - k.side) * (1 - Math.exp(-dt * 6)); }
    lie(dx, dy, -hull, qa); if (!k.q) k.q = qa.clone(); else k.q.slerp(qa, 1 - Math.exp(-dt * 9)); m.quaternion.copy(k.q).multiply(q4.setFromEuler(e3.set(k.side, 0, k.nose + (hover ? 0 : Math.sin(w.t * 23) * .0035 * Math.min(1, Math.abs(f) / 60)), 'XYZ')));
    m.position.y = at(dx, dy) + (hover ? 2.5 + Math.sin(w.t * 2.4) * .8 : -.6); const t = inn.getObjectByName('turret'); if (t) t.rotation.y = hull - s.a;
    const SZ = m.scale.x, sp = Math.hypot(s.vx, s.vy), half = SZ * .47; if (link && Math.abs(f) > 2) { k.run += f * dt / SZ; run(link, k.run); }
    k.gap += sp * dt; if (k.gap > 7.4 && !hover) { k.gap = 0; for (const e of [-1, 1]) { if (prints.list.length >= prints.max) prints.list.shift(); prints.list.push({x: s.x - c * SZ * .5 - n * half * e, y: s.y - n * SZ * .5 + c * half * e, a: hull, t: w.t, w: SZ * .27}); } }
    k.dust += dt * Math.min(1, sp / 110) * (phone ? 13 : 26); while (k.dust > 1) { k.dust--; const e = Math.random() < .5 ? -1 : 1; puff(s.x - c * SZ * .85 - n * half * e + RND(-3, 3), s.y - n * SZ * .85 + c * half * e + RND(-3, 3), RND(1, 4), RND(4, 8), RND(.8, 1.7), {vx: s.vx * .22 - c * 12 + RND(-9, 9), vy: s.vy * .22 - n * 12 + RND(-9, 9), vh: RND(5, 13), a: .30 * Math.min(1, sp / 90), grow: 3.2}); }
  }
  const kindOf = (o) => o.worm ? (o.seg === 0 ? 4 : o.seg === 8 ? 5 : 3) : null;
  function place(rk, dx, dy, rP, rQ, kind) {   // worms carry their own height and heading; stone sits in the sand
    const r = rk.r0 ?? rk.r;
    if (rk.worm) { rP.set(dx, at(dx, dy) + rk.z, dy); rQ.setFromEuler(e3.set(-(rk.pitch || 0), Math.PI / 2 - rk.ang, Math.sin(rk.seg * 1.3 + rk.z * .02) * .07, 'YXZ')); return; }
    rP.set(dx, at(dx, dy) + r * .28, dy); rQ.setFromEuler(e3.set(Math.sin(kind * 7 + r) * .35, rk.x * 1.7, Math.cos(kind * 5 + r) * .3, 'YXZ'));
  }
  const things = (w) => { const a = w.rocks.filter((o) => !o.spire && !o.worm); for (const q of w.worms || []) if (q.st !== 'gone' && q.st !== 'travel') for (const p of q.parts) if (!p.dead) a.push(p); return a; };   // a worm is drawn as it comes up, before anything can touch it
  const splats = [];
  function frame(w, me, dt) {
    U.uT.value = w.t; dome.position.copy(cam.position); const near = (dx, dy, far) => dx * dx + dy * dy < far * far;
    const n3 = [0, 0, 0]; (w.spires || []).forEach((o, i) => { const [dx, dy] = S.delta(O.x, O.y, o.x, o.y), k = i % 3; if (n3[k] >= 8) return; m4.compose(p3.set(dx, at(dx, dy) - 3, dy), q4.setFromAxisAngle(UP, i * 2.1), s3.set(o.r * 1.12, o.r * (1.25 + (i * 37 % 10) * .06), o.r * 1.12)); spires[k].setMatrixAt(n3[k]++, m4); }); spires.forEach((s, k) => { s.count = n3[k]; s.instanceMatrix.needsUpdate = true; });
    {   // pebbles that stay where they are, so you see yourself move
      const CELL = 900, M = scat.instanceMatrix.count, r = seeded(91); for (let i = 0; i < M; i++) { const a = r() * CELL, b = r() * CELL, z = .8 + r() * r() * 2.2, x = ((a - O.x) % CELL + CELL) % CELL - CELL / 2, y = ((b - O.y) % CELL + CELL) % CELL - CELL / 2; m4.compose(p3.set(x, at(x, y) - .6, y), q4.setFromAxisAngle(UP, a), s3.setScalar(z * clamp((1 - Math.hypot(x, y) / (CELL / 2)) * 5, 0, 1))); scat.setMatrixAt(i, m4); } scat.count = M; scat.instanceMatrix.needsUpdate = true;
    }
    // worms: what the mined blocks do not draw (feet, jaws, joints), the wave over a hidden one, and the sand they throw
    let nf = 0, nj = 0, ns = 0, nb = 0, nw = 0, nJaw = 0; for (const q of U.uHump.value) q.z = 0;
    const hump = (dx, dy, amp, rad) => { if (nw < HUMPS) U.uHump.value[nw++].set(dx, dy, amp, rad); }, face = (p) => qa.setFromEuler(e3.set(-(p.pitch || 0), Math.PI / 2 - p.ang, 0, 'YXZ'));
    for (const q of w.worms || []) {
      if (q.st === 'gone') continue; const under0 = q.st === 'travel', rise = q.st === 'rise', at0 = q.parts.map((p) => { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); return {p, dx, dy, y: at(dx, dy) + p.z}; });
      at0.forEach(({p, dx, dy, y}, k) => {
        const r = p.r0, under = 1 - clamp(p.u * 1.6, 0, 1), moving = rise || p.u > .03 && p.u < .97;
        if (k % 2 === 0 || moving && !under0 && k < 6) hump(dx, dy, under0 ? r * (k ? .42 : .62) * (1 - k * .06) : lerp(r * .14, r * .5, under) * (p.dead ? .3 : 1), r * (under0 ? 1.15 : 1.5));
        const spray = under0 ? (k < 2 ? 22 : 5) : rise ? (k < 3 ? 26 : 0) : moving ? 16 : p.dead ? 0 : 1.6, big = moving || q.st !== 'up';
        if (near(dx, dy, 900) && Math.random() < spray * dt * (phone ? .5 : 1)) { const a = RND(0, 6.28), e = RND(.5, 1.15) * r; puff(p.x + Math.cos(a) * e, p.y + Math.sin(a) * e, RND(2, 10), RND(9, 18) * (big ? 1.4 : .8), RND(1.1, 2.3), {vx: Math.cos(a) * 16, vy: Math.sin(a) * 16, vh: RND(8, moving ? 40 : 18), a: big ? .5 : .24, grow: 2}); }
        if (under0) return;
        const nx = at0[k + 1]; if (nx) { const g = Math.min(r, nx.p.r0); if (!p.dead && !nx.p.dead) { if (nj < 20) { m4.compose(p3.set((dx + nx.dx) / 2, (y + nx.y) / 2 - g * .06, (dy + nx.dy) / 2), q4.setFromAxisAngle(UP, -p.ang), s3.setScalar(g * .68)); joints.setMatrixAt(nj++, m4); } }
          else for (let i = 0; i < 4 && ns < 60; i++) { const t = (i + .5) / 4; m4.compose(p3.set(lerp(dx, nx.dx, t), lerp(y, nx.y, t) - g * .2, lerp(dy, nx.dy, t)), q4.setFromAxisAngle(UP, i + w.t), s3.setScalar(g * (.2 + .03 * Math.sin(w.t * 5 + i + k)))); spine.setMatrixAt(ns++, m4); } }
        if (p.dead) return;
        if (k) for (const e of [-1, 1]) { if (nf >= 40) break; const st = Math.sin(w.t * 5 - k * 1.1 + (e > 0 ? 0 : 1.4)); face(p); p3.set(e * r * .86, -r * .22, 0).applyQuaternion(qa); p3.x += dx; p3.y += y; p3.z += dy; qa.multiply(q4.setFromEuler(e3.set(0, st * .45, (st * .3 - .25) * e, 'XYZ'))); m4.compose(p3, qa, s3.set(-e * r * .92, r * .92, r * .92)); foot.setMatrixAt(nf++, m4); }
        else { const A = q.atk, open = A ? A.k === 'slam' ? clamp(A.t / .6, 0, 1) * (A.t < 1.15 ? 1 : Math.max(.25, 1 - (A.t - 1.15) * 4)) : Math.sin(clamp(A.t / 1.1, 0, 1) * 3.14) : .22 + .12 * Math.sin(w.t * 2.6);
          for (const e of [-1, 1]) { if (nJaw >= 4) break; face(p); p3.set(e * r * .56, -r * .16, r * .74).applyQuaternion(qa); p3.x += dx; p3.y += y; p3.z += dy; qa.multiply(q4.setFromEuler(e3.set(0, e * (-.1 + open * .75), 0, 'XYZ'))); m4.compose(p3, qa, s3.set(-e * r * .95, r * .95, r * .95)); jaws.setMatrixAt(nJaw++, m4); } }
      });
    }
    // warning circles, and the glowsap on its way down
    for (const m of rings) m.visible = false; let nr = 0;
    const ringAt = (x, y, r, k, c, a) => { const m = rings[nr++]; if (!m) return; const [dx, dy] = S.delta(O.x, O.y, x, y), P1 = m.geometry.attributes.position, K = m.userData.K; let i = 0; for (const j of [.02, .4, .72, .9, 1]) for (let q = 0; q <= K; q++) { const t = q / K * 6.28318, X = dx + Math.cos(t) * j * r, Y = dy + Math.sin(t) * j * r; P1.setXYZ(i++, X, at(X, Y) + 1.5, Y); } P1.needsUpdate = true; const u = m.material.uniforms; u.uK.value = k; u.uC.value.setHex(c); u.uA.value = a; m.visible = true; };
    for (const t of w.tells || []) {
      const k = clamp((w.t - t.t0) / (t.at - t.t0), 0, 1); ringAt(t.x, t.y, t.r, k, k > .72 && (w.t * 12 | 0) % 2 ? 0xff7a30 : 0xff2a12, .95);
      if (t.k !== 'spit') { if (Math.random() < dt * (10 + 30 * k)) { const a = RND(0, 6.28), e = RND(.2, 1) * t.r; puff(t.x + Math.cos(a) * e, t.y + Math.sin(a) * e, 1, RND(4, 9), RND(.5, 1), {vh: RND(12, 34), a: .35}); } }
      else if (nb < 12) { const [ax, ay] = S.delta(O.x, O.y, t.fx, t.fy), [bx, by] = S.delta(O.x, O.y, t.x, t.y); m4.compose(p3.set(lerp(ax, bx, k), lerp(at(ax, ay) + t.fz, at(bx, by), k) + Math.sin(k * 3.1416) * 62, lerp(ay, by, k)), q4.setFromEuler(e3.set(w.t * 6, w.t * 4, 0, 'XYZ')), s3.setScalar(5.6)); blobs.setMatrixAt(nb++, m4); }
    }
    for (let i = splats.length - 1; i >= 0; i--) { const q = splats[i]; q.t += dt; if (q.t >= 3) { splats.splice(i, 1); continue; } ringAt(q.x, q.y, q.r * .8, 1, SAP[0], .55 * (1 - q.t / 3)); }
    for (const [m, n] of [[foot, nf], [jaws, nJaw], [joints, nj], [spine, ns], [blobs, nb]]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    { let n = 0; const A = prints.m.geometry.attributes.aA; prints.list = prints.list.filter((p) => w.t - p.t < 16 && w.t >= p.t); for (const p of prints.list) { const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); if (!near(dx, dy, 700)) continue; lie(dx, dy, Math.PI / 2 - p.a, qa); m4.compose(p3.set(dx, at(dx, dy) + .5, dy), qa, s3.set(p.w, 1, 8)); prints.m.setMatrixAt(n, m4); A.setX(n++, Math.min(1, (16 - w.t + p.t) / 7)); } prints.m.count = n; prints.m.instanceMatrix.needsUpdate = A.needsUpdate = true; }
    {   // dust, far to near
      const E = cam.position, li = puffs.list, dr = Math.exp(-dt * 1.9); for (let i = li.length - 1; i >= 0; i--) { const p = li[i]; p.t += dt; if (p.t >= p.life) { li.splice(i, 1); continue; } p.x += (p.vx + 7) * dt; p.y += (p.vy - 4) * dt; p.up += p.vh * dt; p.vx *= dr; p.vy *= dr; p.vh *= dr; const [dx, dy] = S.delta(O.x, O.y, p.x, p.y); p.dx = dx; p.dy = dy; p.hy = at(dx, dy) + p.up; p.far = Math.hypot(dx - E.x, p.hy - E.y, dy - E.z); }
      li.sort((a, b) => b.far - a.far); li.forEach((p, i) => { const k = p.t / p.life; puffs.a.setXYZW(i, p.dx, p.hy + p.size * .4, p.dy, p.size * (1 + p.grow * Math.sqrt(k))); puffs.b.setXYZW(i, p.a * Math.min(1, k * 9) * (1 - k) ** 1.3, p.rot + k * .5, p.seed, p.tone); }); puffs.g.instanceCount = li.length; puffs.a.needsUpdate = puffs.b.needsUpdate = true;
    }
  }
  // the picture climbs over a worm that lies between it and the tank
  let lift = 0;
  function clear(eye, look, w, dt) {
    const L = Math.hypot(eye.x, eye.z) || 1, cx = eye.x / L, cz = eye.z / L; let need = 0;
    for (const o of w.rocks) if (o.worm && o.u > .15) { const [dx, dy] = S.delta(O.x, O.y, o.x, o.y), along = dx * cx + dy * cz, off = Math.abs(dy * cx - dx * cz), r = o.r0 * 1.15; if (off > r || along < -r * .4 || along > L + r) continue; const t = clamp((along + r * .5) / L, .3, 1), side = Math.sqrt(1 - (off / r) ** 2), top = at(dx, dy) + (o.z || 0) + r * side + 12; need = Math.max(need, (top - 14 * (1 - t)) / t - eye.y); }
    lift += (clamp(need, 0, L * 1.5) - lift) * (1 - Math.exp(-dt * (need > lift ? 7 : 2))); eye.y += lift; look.y -= lift * .5; const s = 1 - .25 * Math.min(1, lift / L); eye.x *= s; eye.z *= s;
  }
  function centre(me) { O.x = me.x; O.y = me.y; O.h = h(me.x, me.y); U.uO.value.set(me.x, me.y, O.h); }   // before anything of a frame is placed
  function boom(x, y, r, n, up = 60) { n = Math.round(n * (phone ? .55 : 1)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + RND(-.2, .2), v = RND(.5, 1.3) * r * 1.5; puff(x + Math.cos(a) * r * RND(.1, .6), y + Math.sin(a) * r * RND(.1, .6), RND(0, 6), r * RND(.2, .38), RND(1.1, 2.4), {vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: RND(.1, 1) * up, a: .46, grow: 1.7, tone: RND(-.1, .15)}); } }
  function event(e, juice) {   // what the worms do, seen
    const clods = (n, v0, z, c, hot, up) => { for (let i = 0; i < n; i++) { const a = RND(0, 6.28), v = RND(v0 * .3, v0); juice.block({x: e.x, y: e.y, h: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: RND(up * .3, up), g: 0, z: RND(z * .35, z), life: RND(.9, 1.7), t: 0, hot, c: c[i % c.length], w: RND(-6, 6)}); } };
    if (e.k === 'thud') { boom(e.x, e.y, e.r, 36, e.of === 'slam' ? 70 : 150); clods(phone ? 14 : 30, 150, 4.5, [0xb8733f, 0x9a5a33, 0xd09058], 0, 150); }
    else if (e.k === 'splat') { boom(e.x, e.y, e.r * .7, 8, 30); splats.push({x: e.x, y: e.y, r: e.r, t: 0}); if (splats.length > 4) splats.shift(); clods(12, 90, 3, SAP, 1, 90); }
    else if (e.k === 'wormup' || e.k === 'wormdown') boom(e.x, e.y, 60, 18, 70); else if (e.k === 'plate') { boom(e.x, e.y, e.r, 10, 40); clods(phone ? 8 : 16, 130, 7, [0x3f2b47, 0xcdb68c, 0x4b3453], 0, 130); } else if (e.k === 'wormdead') { boom(e.x, e.y, 90, 44, 120); clods(24, 160, 4, SAP, 1, 170); }
  }
  // ---- a base: a paved pad you drive onto, posts with the owner's lamps, buildings round the rim
  const bases = new Map(); let padGeo;
  const paved = () => {
    const v = new V2(); for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) { const d = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .72); if (d > 20) continue; const edge = d > 18.4; v.set(x, 0, z, edge ? ((x + z) >> 1) & 1 ? C.tape : C.darker : d > 14 && d < 15.2 ? C.cream : x % 7 === 0 || z % 7 === 0 ? 0x5b5557 : (x * 13 + z * 7) % 11 === 0 ? 0x857a72 : 0x736a66); if (edge) for (let y = 1; y < 5; y++) v.set(x, -y, z, 0x4b4346); }
    for (const [x, z] of [[14, 14], [-14, 14], [-14, -14], [14, -14]]) { v.box(x - 1, 1, z - 1, x, 9, z, C.dark); v.box(x - 1, 5, z - 1, x, 5, z, C.tape); } return vg(v, 1 / 17);
  };
  const shady = (m) => { m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; }); return m; };
  function base(p, dx, dy, colour, building, on) {
    let b = bases.get(p.id); if (!b) {
      b = new T.Group(); b.add(shady(new T.Mesh(padGeo ||= paved(), lam()))); b.userData.has = {}; scene.add(b); bases.set(p.id, b);
      b.userData.lamps = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = new T.Mesh(new T.BoxGeometry(.13, .13, .13), new T.MeshBasicMaterial({toneMapped: false})); l.position.set(x * .82, .62, z * .82); b.add(l); return l; });
    }
    b.visible = on; if (!on) return; b.position.set(dx, at(dx, dy) - .2, dy); b.scale.setScalar(p.r * 1.12); col.setStyle(colour); for (const l of b.userData.lamps) l.material.color.copy(col);
    const need = {bay: !!p.levels.bay, tower: (p.levels.battery || 0) > 0, yard: (p.levels.yard || 0) > 0}, has = b.userData.has, A = {bay: 2.5, tower: .9, yard: -.6};
    for (const k in need) {
      if (need[k] && !has[k]) { const m = has[k] = shady(building(T, k).clone(true)); m.position.set(Math.cos(A[k]) * 1.3, 0, Math.sin(A[k]) * 1.3); m.rotation.y = -A[k] + 1.57; b.add(m); } else if (!need[k] && has[k]) { b.remove(has[k]); has[k] = null; }
      if (has[k]) has[k].scale.setScalar(.6 * (1 + .12 * (((k === 'tower' ? p.levels.battery : k === 'yard' ? p.levels.yard : 1) || 1) - 1)));
    }
  }
  const goneBases = (w) => { const s = new Set(w.worlds.map((p) => p.id)); for (const [id, b] of bases) if (!s.has(id)) b.visible = false; };
  return {stage, rock, ship: tank, pose, place, things, kindOf, centre, clear, frame, event, base, goneBases, at, puffs: () => puffs.list.length};
}
