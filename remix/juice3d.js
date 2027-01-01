// The 3D view's effects, all in blocks and all instanced: solid gems, exhaust, wrecks that come apart, the dust you fly through, gems poured home, the shield.
// The view asks for one update() a frame; nothing here changes the match.
export function makeJuice(T, S, scene, phone, theme = {}, at = null, cut = null, finish = null) {   // at: the ground's height, where a world has ground
  const G = theme.gravity || 0, gem3 = theme.gem || [0x58e890, 0x22b85c, 0x0c8a3e], lift = theme.muzzle || 1;
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), UP = new T.Vector3(0, 1, 0);
  const box = new T.BoxGeometry(1, 1, 1);
  const layer = (geo, mat, max) => { const m = new T.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, c.setHex(0xffffff)); scene.add(m); return m; };
  const done = (m, n) => { m.count = n; if (!n) return; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; };

  // flying blocks: hull pieces take the light, hot pieces are light
  const MAX = phone ? 240 : 420, bits = [];
  const solid = layer(box, new T.MeshLambertMaterial(), MAX), hot = layer(box, new T.MeshBasicMaterial({toneMapped: false}), MAX); if (cut) for (const m of [solid, hot]) cut(m.material, 110); finish?.on(solid.material, 'metal');
  // a gem out of a cut rock: a cut stone, not a block, with light and dark sides next to each other, so it is told from rock without its colour
  const WHITE = new T.Color(1, 1, 1), stone = new T.OctahedronGeometry(.95, 0); { const n = stone.attributes.position.count, v = new Float32Array(n * 3), F = [3.4, .3, 1.3, .55, .4, 2.4, .7, 1.7]; for (let i = 0; i < n; i++) v.fill(F[(i / 3 | 0) % 8], i * 3, i * 3 + 3); stone.setAttribute('color', new T.BufferAttribute(v, 3)); stone.scale(.8, 1.15, .8); }
  const stones = layer(stone, new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}), 90); if (cut) cut(stones.material, 110);
  const add = (b) => { if (bits.length >= MAX) bits.shift(); bits.push(b); };
  const R = (a, b) => a + Math.random() * (b - a);

  // a ring of light that runs out from a wreck
  const rings = [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0xffd9a0, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false})); m.visible = false; m.userData.t = 9; scene.add(m); return m; });
  function ring(x, y, r, col, life = .5) { const m = rings.reduce((a, b) => (b.userData.t > a.userData.t ? b : a)); Object.assign(m.userData, {x, y, r, t: 0, life}); m.material.color.setHex(col); }

  // a ship or a turret comes apart: a white-hot heart, burning blocks, then its own plates tumbling
  const HULL = [0xe6d9c0, 0x35b6ae, 0x8a8f98, 0xd98a3a, 0x3d4a78], FIRE = [0xffffff, 0xffe08a, 0xff9a3a, 0xff5a2a];
  function wreck(x, y, r) {
    const k = phone ? .7 : 1, z = Math.max(8, Math.min(40, r));
    for (let i = 0; i < 5; i++) add({x: x + R(-.3, .3) * z, y: y + R(-.3, .3) * z, h: R(-.2, .3) * z, vx: 0, vy: 0, vh: 0, g: 0, z: z * R(.5, .85), life: R(.12, .24), t: 0, hot: 1, c: i < 3 ? 0xffffff : 0xffe08a, w: 0});
    for (let i = 0; i < 26 * k; i++) { const a = R(0, 6.283), v = R(40, 190); add({x, y, h: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: R(-20, 110), g: 40, z: z * R(.08, .2), life: R(.35, .8), t: 0, hot: 1, c: FIRE[i % 4], w: R(-9, 9)}); }
    for (let i = 0; i < 24 * k; i++) { const a = R(0, 6.283), v = R(20, 120); add({x: x + Math.cos(a) * z * .3, y: y + Math.sin(a) * z * .3, h: R(-.2, .3) * z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: R(0, 70), g: 18, z: z * R(.12, .3), life: R(1.1, 2.2), t: 0, hot: 0, c: HULL[i % 5], w: R(-7, 7)}); }
    ring(x, y, z * 5.5, 0xffd9a0); ring(x, y, z * 3.2, 0xffffff, .3);
  }
  // blocks of flame behind a drive
  let puff = 0;
  function exhaust(sx, sy, a, size, vx, vy, col) {
    const n = size * .86, side = R(-.42, .42) * size, ca = Math.cos(a), sa = Math.sin(a);
    add({x: sx - ca * n - sa * side, y: sy - sa * n + ca * side, h: R(-1.5, .5), vx: vx - ca * R(90, 170), vy: vy - sa * R(90, 170), vh: R(-6, 6), g: 0, z: size * R(.1, .2), life: R(.22, .42), t: 0, hot: 1, c: Math.random() < .35 ? 0xfff0c0 : col, w: R(-6, 6)});
  }

  // bolts: a hot core in a coat of the shooter's colour, real lengths in the scene, so they shrink as they fly off
  const BMAX = 90, core = layer(box, new T.MeshBasicMaterial({toneMapped: false}), BMAX), coat = layer(box, new T.MeshBasicMaterial({transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false}), BMAX);

  // gems lie in space as gems: solid, turning, lit from inside
  const GMAX = 120, gem = layer(new T.OctahedronGeometry(1, 0), new T.MeshLambertMaterial({emissive: gem3[2], emissiveIntensity: .8, flatShading: true}), GMAX); finish?.on(gem.material, 'gem');

  // gems on their way home: an arc from the hold down to the ground
  const pour = []; let pourN = 0;
  function bank(from, to, r) { if (pour.length > 40) pour.shift(); const a = R(0, 6.283); pour.push({x0: from.x + R(-6, 6), y0: from.y + R(-6, 6), x1: to.x + Math.cos(a) * r * .3, y1: to.y + Math.sin(a) * r * .3, r, t: -(pourN++ % 6) * .045, life: R(.5, .7), up: R(14, 30)}); }

  // dust: it stands still in the arena, so it runs past you, and it stretches as you speed up
  const DN = phone ? 70 : 120, CELL = 560, dustMat = new T.MeshBasicMaterial({color: theme.air || 0x9fc4ff, transparent: true, opacity: .55, depthWrite: false, toneMapped: false}), dust = layer(box, dustMat, DN), seeds = [];
  { let sd = 77; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < DN; i++) seeds.push([rr() * CELL, rr() * CELL, rr() * 85 - 70, .35 + rr() * .55]); for (let i = 0; i < DN; i++) dust.setColorAt(i, c.setHex(i % 5 ? 0xffffff : 0xffd9a0)); dust.instanceColor.needsUpdate = true; }

  // the shield: clear in the middle, bright at the edge, and it lights up where it takes a hit
  const shieldMat = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uT: {value: 0}, uHit: {value: 0}, uK: {value: .5}},
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 w = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
    fragmentShader: `varying vec3 vN, vV, vP; uniform float uT, uHit, uK;
      void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.6);
        vec3 g = abs(fract(vP * 5.) - .5); float cell = smoothstep(.44, .5, max(g.x, max(g.y, g.z)));
        float band = smoothstep(.9, 1., sin(vP.y * 5. - uT * 2.4));
        float a = f * (.35 + .4 * uK) + cell * (.02 + .3 * uHit) * (.3 + f) + band * f * .25 + uHit * (.1 + f * .8);
        gl_FragColor = vec4(mix(vec3(.3, .75, 1.), vec3(.85, .97, 1.), clamp(uHit + f * .4, 0., 1.)), 1.) * a; }`});
  const shield = new T.Mesh(new T.IcosahedronGeometry(1, 4), shieldMat); shield.visible = false; scene.add(shield);
  let last = null, hit = 0;

  function update(w, me, O, o, dt, size) {
    // drives
    puff += dt; if (!at && puff > (phone ? .034 : .022)) { puff = 0;
      for (const sh of w.ships) { if (!sh.thr || sh.hp <= 0 || sh.out) continue; const [dx, dy] = S.delta(O.x, O.y, sh.x, sh.y); if (dx * dx + dy * dy > 360000) continue; exhaust(sh.x, sh.y, sh.a, o.size(sh.cls), sh.vx || 0, sh.vy || 0, sh === me ? 0xff8a2a : 0x6fb8ff); } }
    let a = 0, b = 0, j = 0;
    for (let i = bits.length - 1; i >= 0; i--) {
      const d = bits[i]; d.t += dt; if (d.t >= d.life) { bits.splice(i, 1); continue; }
      d.x += d.vx * dt; d.y += d.vy * dt; d.h += d.vh * dt; d.vh -= (d.g + G) * dt; if (at && d.h < d.z * .4 && d.vh < 0) { d.h = d.z * .4; d.vh *= -.3; d.vx *= .55; d.vy *= .55; d.w *= .5; } const drag = 1 - dt * 1.1; d.vx *= drag; d.vy *= drag;
      // (a block on its way into the camera shrinks away: none ever fills the picture)
      const [dx, dy] = S.delta(O.x, O.y, d.x, d.y), k = 1 - d.t / d.life; e.set(d.t * d.w, d.t * d.w * .7 + d.z, 0); q.setFromEuler(e); p.set(dx, d.h + (at ? at(dx, dy) : 0), dy); s.setScalar(d.z * (d.hot ? .25 + .75 * k : Math.min(1, k * 2.5)) * (o.eye ? Math.max(0, Math.min(1, (Math.hypot(dx - o.eye.x, d.h - o.eye.y, dy - o.eye.z) - 22) / 60)) : 1)); m4.compose(p, q, s);
      if (d.gem && j < 90) { stones.setMatrixAt(j, m4); stones.setColorAt(j++, c.setHex(d.c).lerp(WHITE, .22)); }
      else if (d.hot) { hot.setMatrixAt(a, m4); hot.setColorAt(a++, c.setHex(d.c)); } else { solid.setMatrixAt(b, m4); c.setHex(d.c); solid.setColorAt(b++, d.rock ? c.multiplyScalar(.5) : c); }
    }
    for (let i = pour.length - 1; i >= 0; i--) {
      const d = pour[i]; d.t += dt; if (d.t < 0) continue; const k = d.t / d.life; if (k >= 1) { pour.splice(i, 1); ring(d.x1, d.y1, d.r * .45, 0x7dffa0, .3); continue; }
      const ease = k * k * (3 - 2 * k), [dx0, dy0] = S.delta(O.x, O.y, d.x0, d.y0), [dx1, dy1] = S.delta(O.x, O.y, d.x1, d.y1); if (a >= MAX) continue;
      p.set(dx0 + (dx1 - dx0) * ease, 4 + Math.sin(k * 3.1416) * d.up - ease * 6, dy0 + (dy1 - dy0) * ease); e.set(k * 7, k * 9, 0); q.setFromEuler(e); s.setScalar(2.6 * (1.15 - k * .5)); m4.compose(p, q, s); hot.setMatrixAt(a, m4); hot.setColorAt(a++, c.setHex(0x6dff9a));
    }
    done(hot, a); done(solid, b); done(stones, j);
    for (const m of rings) { const u = m.userData; if (u.t > 5) { m.visible = false; continue; } u.t += dt; const k = u.t / u.life; if (k >= 1) { u.t = 9; m.visible = false; continue; } const [dx, dy] = S.delta(O.x, O.y, u.x, u.y); m.visible = true; m.position.set(dx, at ? at(dx, dy) + 3 : 1, dy); m.scale.setScalar(u.r * (1 - (1 - k) * (1 - k))); m.material.opacity = (1 - k) * .85; }

    let sn = 0; for (const h of w.shots) {
      if (sn >= BMAX) break; const [dx, dy] = S.delta(O.x, O.y, h.x, h.y); if (dx * dx + dy * dy > 1.9e6) continue;
      const own = h.by === me.id, z = own ? 1 : 1.25; q.setFromAxisAngle(UP, -Math.atan2(h.vy, h.vx)); p.set(dx, at ? at(dx, dy) + lift : 1, dy);
      s.set(17 * z, 2.5 * z, 2.5 * z); m4.compose(p, q, s); core.setMatrixAt(sn, m4); core.setColorAt(sn, c.setHex(own ? 0xfffbe0 : 0xffe2b0));
      s.set(27 * z, 5.6 * z, 5.6 * z); m4.compose(p, q, s); coat.setMatrixAt(sn, m4); coat.setColorAt(sn++, own ? c.setHex(0x35d8ff) : c.setHex(0xff4a1a));
    }
    done(core, sn); done(coat, sn);
    let n = 0; for (const g of w.gems) {
      if (n >= GMAX) break; const [dx, dy] = S.delta(O.x, O.y, g.x, g.y); if (dx * dx + dy * dy > 1.9e6) continue;
      const r = g.n > 1 ? 7.5 : 4.6; q.setFromAxisAngle(UP, w.t * 2.2 + g.x); p.set(dx, (at ? at(dx, dy) + 6 : 1) + Math.sin(w.t * 2.6 + g.x * .1) * 1.6, dy); s.set(r * .72, r, r * .72); m4.compose(p, q, s); gem.setMatrixAt(n, m4); gem.setColorAt(n++, c.setHex(g.n > 1 ? gem3[0] : gem3[1]));
    }
    done(gem, n);

    dust.visible = !o.calm;
    if (dust.visible) {
      const sp = Math.hypot(me.vx || 0, me.vy || 0), len = 1 + Math.min(26, sp * .055), yawV = -Math.atan2(me.vy || 0, me.vx || 1); q.setFromAxisAngle(UP, yawV);
      seeds.forEach((d, i) => { const x = ((d[0] - O.x) % CELL + CELL) % CELL - CELL / 2, y = ((d[1] - O.y) % CELL + CELL) % CELL - CELL / 2, far = Math.hypot(x, y) / (CELL / 2), k = d[3] * Math.max(0, Math.min(1, (1 - far) * 3)); p.set(x, d[2], y); s.set(k * len, k, k); m4.compose(p, q, s); dust.setMatrixAt(i, m4); });
      dust.count = DN; dust.instanceMatrix.needsUpdate = true; dustMat.opacity = .4 + Math.min(.35, sp / 1200);
    }

    const lv = me.stat?.shield || 0, up = (me.shield || 0) > 1; if (last !== null && me.shield < last - 2) hit = 1; last = me.shield || 0; hit = Math.max(0, hit - dt * 2.8);
    shield.visible = me.hp > 0 && !me.out && up && (lv > 0 || hit > 0) && !o.still;
    if (shield.visible) { shield.scale.setScalar(size * (1.12 + .06 * lv)); shield.rotation.y = w.t * .15; shieldMat.uniforms.uT.value = w.t; shieldMat.uniforms.uHit.value = hit; shieldMat.uniforms.uK.value = Math.min(1, lv / 2) * (.5 + .5 * Math.min(1, (me.shield || 0) / 40)); }
  }
  return {update, wreck, bank, ring, block: add, count: () => ({bits: bits.length, pour: pour.length, gems: gem.count})};
}
