// What things are made of in the space view: metal mirrors the sky, rock is dull and takes shadows, gems are cut facets that glint; and what is near another thing
// darkens it, shades it from the sun and lends it colour. Everything is worked out in the materials that are there already: no shadow picture, no extra draw call.
// Drawing only. A world with real shadows (the desert) does not use it.
const SHIPS = 3, ROCKS = 3, N = SHIPS + ROCKS;
export function makeFinish(T, sun) {
  const L = sun.clone().normalize(), num = (x) => x.toFixed(4), sunV = `vec3(${num(L.x)}, ${num(L.y)}, ${num(L.z)})`;
  const U = {uFc: {value: Array.from({length: N}, () => new T.Vector4())}, uFk: {value: Array.from({length: N}, () => new T.Vector3())}, uFp: {value: new T.Vector4(0, -9e3, 0, 1)}, uFq: {value: new T.Vector3()}};
  const VERT = `
  vec4 fw = vec4(transformed, 1.), fo = vec4(0., 0., 0., 1.);
  #ifdef USE_INSTANCING
    fw = instanceMatrix * fw; fo = instanceMatrix * fo;
  #endif
  vFw = (modelMatrix * fw).xyz; vFo = vFw - (modelMatrix * fo).xyz;`;
  // skip: which of the near things may be the very thing that is being drawn (it does not shade itself)
  const NEAR = (skip, gain = '1.', lift = '0.') => `
  vec3 fN = inverseTransformDirection(normal, viewMatrix), fB = vec3(0.); float fS = 1., fA = 1.;
  for (int i = 0; i < ${N}; i++) { vec4 c = uFc[i]; vec3 q = c.xyz + vec3(0., c.w * ${lift}, 0.) - vFw; float d = max(length(q), .01); if (c.w <= 0. || ${skip} && d < c.w * 1.2) continue;
    float along = dot(q, ${sunV}), off = length(q - ${sunV} * along);
    if (along > 0.) fS *= 1. - .82 * (1. - smoothstep(c.w * .5, c.w * 1.1, off)) * (1. - smoothstep(c.w * 4., c.w * 11., along));
    float k = min(1., ${gain} * c.w * c.w / (d * d)) * clamp(dot(fN, q / d) * .75 + .25, 0., 1.); fA *= 1. - .85 * k; fB += uFk[i] * k; }
  { vec3 q = uFp.xyz - vFw; float d = max(length(q), .01); fB += uFq * clamp(dot(fN, q / d) * .7 + .3, 0., 1.) * exp(-max(d - uFp.w, 0.) / 55.); }
  reflectedLight.directDiffuse *= fS * mix(1., fA, .7); reflectedLight.indirectDiffuse = (reflectedLight.indirectDiffuse * fA) + diffuseColor.rgb * fB;`;
  const SKY = `
  vec3 fSky(vec3 r) { float s = max(dot(r, ${sunV}), 0.), y = r.y;
    vec3 c = mix(vec3(.05, .03, .13), vec3(.30, .46, 1.05), smoothstep(-.25, .75, y));
    c += vec3(.95, .85, 1.05) * smoothstep(.17, .02, abs(y - .22 - .12 * sin(r.x * 4.)));
    return c + vec3(1., .74, .46) * (2.4 * pow(s, 10.) + 6. * pow(s, 80.)); }`;
  const FACET = (glow) => `
  { vec3 gN = normalize(${glow ? 'fN' : 'vFn'}), gE = normalize(cameraPosition - vFw), gH = normalize(gE + ${sunV}); float gf = .42 + .5 * max(dot(gN, ${sunV}), 0.) + .3 * pow(1. - abs(dot(gN, gE)), 2.), gs = pow(max(dot(normalize(gN + .35 * normalize(vFo)), gH), 0.), 26.);`;
  const DULL = ' reflectedLight.directDiffuse *= .66; reflectedLight.indirectDiffuse *= .62;';   // stone gives back the least light of the three
  const BODY = {
    rock: () => NEAR('i >= ' + SHIPS) + DULL,
    cut: () => NEAR('i >= ' + SHIPS) + DULL + FACET(1) + ' totalEmissiveRadiance = mix(totalEmissiveRadiance, vColor.rgb * gf * 1.25 + gs * vec3(1.6), vGlow.x); }',
    // a world under a ship that sits on it: a dark round patch, wide enough to be seen past the hull
    ground: () => NEAR('false', '2.8', '.9') + `
  { float g = 1.; for (int i = 0; i < ${SHIPS}; i++) { vec4 c = uFc[i]; if (c.w > 0. && abs(vFw.y - c.y) < c.w * 3.) g *= mix(.12, 1., smoothstep(c.w * .8, c.w * 2.1, length(c.xz - vFw.xz))); } reflectedLight.directDiffuse *= g; reflectedLight.indirectDiffuse *= mix(.3, 1., g); }`,
    metal: () => NEAR('i < ' + SHIPS) + `
  { vec3 mE = normalize(cameraPosition - vFw), mN = normalize(fN + .55 * normalize(vFo)), mR = reflect(-mE, mN), al = diffuseColor.rgb; float hi = max(al.r, max(al.g, al.b)), lo = min(al.r, min(al.g, al.b)), bare = 1. - smoothstep(.25, .6, (hi - lo) / max(hi, .02)), fr = pow(1. - max(dot(mN, mE), 0.), 4.), k = mix(.34, .8, bare);
    vec3 tint = mix(mix(vec3(1.), al * 1.6, .55), al * 1.5 + .12, bare); reflectedLight.directDiffuse *= .5; reflectedLight.indirectDiffuse *= .36;
    reflectedLight.directDiffuse += fSky(mR) * tint * (k + .5 * fr) * mix(.35, 1., fS) * mix(.5, 1., fA); }`,
  };
  // m: a material the view already has; kind: rock | cut (rock with gem blocks in it) | ground | metal | gem
  return {U, on(m, kind) {
    if (m.userData.finish) return m; m.userData.finish = kind; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), k0 = key ? key() : '';
    m.onBeforeCompile = (sh, r) => {
      was?.call(m, sh, r); const gem = kind === 'gem'; Object.assign(sh.uniforms, U); const head = `varying vec3 vFw, vFo${gem ? ', vFn' : ''};\n`;
      sh.vertexShader = head + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT + (gem ? '\n vFn = mat3(modelMatrix) * ' + (`
  #ifdef USE_INSTANCING
    mat3(instanceMatrix) *
  #endif
  normal;`) : ''));
      let f = sh.fragmentShader; const at = (a, b) => { if (!f.includes(a)) throw new Error('finish: no ' + a); f = f.replace(a, b); };
      if (gem) at('#include <opaque_fragment>', FACET(0) + (m.isMeshBasicMaterial ? ' outgoingLight = outgoingLight * gf * 1.3 + gs * vec3(1.3); }' : ' outgoingLight = outgoingLight * (.35 + gf) + gs * vec3(2.); }') + '\n#include <opaque_fragment>');
      else at('#include <aomap_fragment>', '#include <aomap_fragment>\n' + BODY[kind]());
      sh.fragmentShader = head + `uniform vec4 uFc[${N}], uFp; uniform vec3 uFk[${N}], uFq;\n` + f.replace('void main() {', (kind === 'metal' ? SKY : '') + '\nvoid main() {');
    };
    m.customProgramCacheKey = () => k0 + '|' + kind; return m;
  },
  // what stands near: the three nearest ships and the three nearest rocks [distance, x, y, z, radius, colour], and the nearest world
  set(ships, rocks, world) {
    const put = (list, from, n) => { list.sort((a, b) => a[0] - b[0]); for (let i = 0; i < n; i++) { const o = list[i], c = U.uFc.value[from + i]; if (o) { c.set(o[1], o[2], o[3], o[4]); U.uFk.value[from + i].set(...o[5]); } else c.w = 0; } };
    put(ships, 0, SHIPS); put(rocks, SHIPS, ROCKS); if (world) { U.uFp.value.set(...world.at); U.uFq.value.set(world.colour.r, world.colour.g, world.colour.b); } else U.uFq.value.set(0, 0, 0);
  }};
}
