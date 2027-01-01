// Rocks that come apart block by block. A rock looks like all the others (one shared shape, view3d.js) until something bites it; from then on it has its own grid of blocks:
// the blocks nearest the bite tear off and fly, what lies under them comes to light (fresh stone, veins of ore), and the fresh cut glows and cools.
// Drawing only: how far a rock is gone is read from the match (bites, damage), so nothing here can change a game.
import {delta} from './sim.js';
const D = 21, D2 = D * D, MID = 10, CELLS = D * D * D, FACE = 1700, AO = [255, 214, 173, 133];   // the grid with an empty rim, so no look past an edge is needed
const at = (x, y, z) => x + MID + (y + MID) * D + (z + MID) * D2;
// each side of a block: the way out, its four corners, and for each corner the three blocks that can shade it
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => {
  const u = n[0] ? [0, 1, 0] : n[1] ? [0, 0, 1] : [1, 0, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], step = (a) => a[0] + a[1] * D + a[2] * D2, no = step(n);
  return {n, no, c: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({p: [0, 1, 2].map((i) => (n[i] + a * u[i] + b * v[i]) / 2), s1: no + a * step(u), s2: no + b * step(v), s3: no + a * step(u) + b * step(v)}))};
});
const GEMS = [0x3fe6ff, 0xff5adc, 0x7dff6a];

export function makeChipper(T, scene, juice, phone, land = null, ORE = GEMS, dim = 0x151a2a, finish = null) {
  const full = new WeakMap(), forms = {}, live = new Map(), idle = [], SLOTS = phone ? 7 : 12;
  const mat = new T.MeshLambertMaterial({vertexColors: true, color: 0xcfcfcf, emissive: dim});
  mat.onBeforeCompile = (sh) => {   // aGlow: x a gem (its own colour, unshaded), y heat of a fresh cut
    sh.vertexShader = 'attribute vec2 aGlow; varying vec2 vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;');
    sh.fragmentShader = 'varying vec2 vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vGlow.x + mix(vec3(.9, .16, .02), vec3(1.5, .95, .4), vGlow.y) * vGlow.y;').replace('#include <lights_fragment_begin>', 'diffuseColor.rgb *= 1. - vGlow.x;\n#include <lights_fragment_begin>');
  };
  if (land) land.cut(mat); finish?.on(mat, 'cut');
  const index = new Uint16Array(FACE * 6); for (let f = 0; f < FACE; f++) index.set([0, 1, 2, 0, 2, 3].map((k) => k + f * 4), f * 6); const idx = new T.BufferAttribute(index, 1);

  // the block grid of one rock shape: the outside as everybody sees it, the inside made up here
  function form(kind, model) {
    if (forms[kind]) return forms[kind]; const {v, g, size} = model.userData.vox, on = new Uint8Array(CELLS), col = new Uint8Array(CELLS * 3), gem = new Uint8Array(CELLS); let sd = kind * 7919 + 31; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const put = (m, isGem) => { for (const [k, c] of m) { const [x, y, z] = k.split(',').map(Number), i = at(x, y, z), j = isGem ? 1 : .95 + rr() * .1; on[i] = 1; gem[i] = isGem; col[i * 3] = Math.min(255, (c >> 16 & 255) * j); col[i * 3 + 1] = Math.min(255, (c >> 8 & 255) * j); col[i * 3 + 2] = Math.min(255, (c & 255) * j); } };
    put(v.m, 0); put(g.m, 1); const cells = []; for (let i = 0; i < CELLS; i++) if (on[i]) cells.push(i);
    const veins = []; for (let k = 0; k < 7; k++) { const a = rr() * 6.283, b = rr() * 2 - 1, r = 1.5 + rr() * 3.6, q = Math.sqrt(1 - b * b) * r; veins.push([Math.cos(a) * q, b * r, Math.sin(a) * q, k % 3, .9 + rr() * .7]); }
    for (const i of cells) if (!gem[i] && SIDES.every((s) => on[i + s.no])) {   // a block nobody has seen yet: paler, warmer stone, or ore
      const x = i % D - MID, y = (i / D | 0) % D - MID, z = (i / D2 | 0) - MID, vein = veins.find((q) => Math.hypot(x - q[0], y - q[1], z - q[2]) < q[4]), c = vein ? ORE[(vein[3] + kind) % 3] : null, j = .86 + rr() * .3;
      if (c) { gem[i] = 1; col.set([c >> 16 & 255, c >> 8 & 255, c & 255], i * 3); } else if (land) { const deep = kind > 2 ? .62 : .80; for (let q = 0; q < 3; q++) col[i * 3 + q] *= deep * j; } else { const t = Math.hypot(x, y, z) / 7; col.set([Math.min(255, (col[i * 3] * .82 + 44 - 16 * t) * j), Math.min(255, (col[i * 3 + 1] * .82 + 36 - 12 * t) * j), Math.min(255, (col[i * 3 + 2] * .82 + 32 - 8 * t) * j)], i * 3); }
    }
    if (land) for (const i of cells) if (gem[i]) { const e = i * 3, m = Math.max(col[e], col[e + 1], col[e + 2]) || 1, deep = .62 + .2 * ((i * 7 % 5) / 4); for (let k = 0; k < 3; k++) col[e + k] = 235 * deep * (col[e + k] / m) ** 3; }   // glowsap laid open stays blue-green in the desert sun and does not burn out to white
    return forms[kind] = {on, col, gem, cells, size};
  }
  function slot() {
    const s = idle.pop(); if (s) return s; const g = new T.BufferGeometry(), a = (A, n, norm) => { const b = new T.BufferAttribute(new A(FACE * 4 * n), n, norm); b.setUsage(T.DynamicDrawUsage); return b; };
    g.setAttribute('position', a(Float32Array, 3, false)); g.setAttribute('normal', a(Int8Array, 3, true)); g.setAttribute('color', a(Uint8Array, 3, true)); g.setAttribute('aGlow', a(Uint8Array, 2, true)); g.setIndex(idx);
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.castShadow = m.receiveShadow = !!land; scene.add(m); return {mesh: m, on: new Uint8Array(CELLS), heat: new Float32Array(CELLS)};
  }
  // only what can be seen is built: a side with a block in front of it is left out
  function build(c, now) {
    const {on, heat} = c.s, {col, gem, size} = c.f, A = c.s.mesh.geometry.attributes, P = A.position.array, N = A.normal.array, C = A.color.array, G = A.aGlow.array; let f = 0, hot = false;
    for (const i of c.cells) {
      const x = i % D - MID, y = (i / D | 0) % D - MID, z = (i / D2 | 0) - MID, h = heat[i] ? Math.max(0, 1 - (now - heat[i]) / 1.1) : 0; if (h > 0) hot = true;
      for (let k = 0; k < 6; k++) { const s = SIDES[k]; if (on[i + s.no] || f >= FACE) continue;
        for (let q = 0; q < 4; q++) { const e = s.c[q], o1 = on[i + e.s1], o2 = on[i + e.s2], sh = gem[i] ? 255 : AO[o1 && o2 ? 3 : o1 + o2 + on[i + e.s3]], v = (f * 4 + q) * 3, w = (f * 4 + q) * 2;
          P[v] = (x + e.p[0]) * size; P[v + 1] = (y + e.p[1]) * size; P[v + 2] = (z + e.p[2]) * size; N[v] = s.n[0] * 127; N[v + 1] = s.n[1] * 127; N[v + 2] = s.n[2] * 127;
          C[v] = col[i * 3] * sh / 255; C[v + 1] = col[i * 3 + 1] * sh / 255; C[v + 2] = col[i * 3 + 2] * sh / 255; G[w] = gem[i] ? 255 : 0; G[w + 1] = h * h * 255 * (land ? gem[i] ? .12 : .5 : 1); }
        f++; }
    }
    c.s.mesh.geometry.setDrawRange(0, f * 6); for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, f * 4 * A[k].itemSize); A[k].needsUpdate = true; } c.hot = hot; c.built = now;
  }
  const score = new Float32Array(CELLS), bins = new Int32Array(128), lp = new T.Vector3(), inv = new T.Matrix4(), wp = new T.Vector3();
  // n blocks go: the nearest to the bite first, and what stands out goes before what lies deep
  function tear(c, n, rk, hx, hy, r, now, hotCut) {
    lp.set(hx, r * .3, hy).applyMatrix4(inv.copy(c.s.mesh.matrix).setPosition(0, 0, 0).invert()).multiplyScalar(1 / c.f.size); const {on, heat} = c.s, {col, gem, size} = c.f;
    // the n lowest scores, found by counting them into bins: no sorting of a thousand blocks a few times a second
    const N = c.cells.length, BIN = 128; bins.fill(0); let lo = 1e9, hi = -1e9;
    for (let k = 0; k < N; k++) { const i = c.cells[k], x = i % D - MID, y = (i / D | 0) % D - MID, z = (i / D2 | 0) - MID, a = x - lp.x, b = y - lp.y, e = z - lp.z, v = Math.sqrt(a * a + b * b + e * e) - .45 * Math.sqrt(x * x + y * y + z * z); score[k] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
    const sc = (BIN - 1) / (hi - lo || 1); for (let k = 0; k < N; k++) bins[(score[k] - lo) * sc | 0]++; let sum = 0, top = 0; while (top < BIN && (sum += bins[top]) < n) top++;
    const list = [], stay = []; for (let k = 0; k < N; k++) if (list.length < n && ((score[k] - lo) * sc | 0) <= top) { const i = c.cells[k]; list.push([0, i, i % D - MID, (i / D | 0) % D - MID, (i / D2 | 0) - MID]); } else stay.push(c.cells[k]);
    const gone = new Set(), cube = size * r, hd = Math.hypot(hx, hy) || 1, show = Math.max(1, Math.ceil(list.length / (phone ? 5 : 10) / (land ? 2.2 : 1)));
    list.forEach(([, i, x, y, z], k) => { on[i] = 0; gone.add(i); if (k % show && !(gem[i] && k % 2)) return;
      wp.set(x, y, z).multiplyScalar(size).applyMatrix4(c.s.mesh.matrix); const ox = wp.x - c.dx, oy = wp.z - c.dy, ol = Math.hypot(ox, wp.y, oy) || 1, R = () => Math.random() - .5, fast = 30 + Math.random() * 65;
      juice.block({x: rk.x + ox, y: rk.y + oy, h: land ? wp.y - land.at(wp.x, wp.z) : wp.y, vx: ox / ol * fast + hx / hd * 45 + R() * 46, vy: oy / ol * fast + hy / hd * 45 + R() * 46, vh: wp.y / ol * fast + 14 + R() * 40, g: 0, z: (land ? Math.min(cube, 3.6) : cube) * (show > 3 ? 1.35 : 1.1) * (.8 + Math.random() * .4), life: .6 + Math.random() * .8, t: 0, hot: gem[i], gem: gem[i], rock: !gem[i], c: land && gem[i] ? ORE[i % 3] : (col[i * 3] << 16) | (col[i * 3 + 1] << 8) | col[i * 3 + 2], w: R() * 12}); });
    c.cells = stay; if (hotCut) for (const i of gone) for (const s of SIDES) if (on[i + s.no]) heat[i + s.no] = now - Math.random() * .25;
    c.dirty = true;
  }
  // called for each rock in view, with the place the view would draw it at; true: it is drawn here
  function draw(rk, model, kind, m4, r, dx, dy, w, frame, bitesFor, tough) {
    const cut = rk.bites || rk.cut > .02 ? ((rk.bites || 0) + Math.min(1, (rk.cut || 0) / .12)) / bitesFor(rk) : 0, dmg = rk.hp !== undefined ? 1 - Math.max(0, rk.hp) / (full.get(rk) || (full.set(rk, Math.max(rk.hp, tough(rk))), full.get(rk))) : 0; let c = live.get(rk);
    if (!c) {
      if (cut <= 0 && dmg <= 0) return false; if (live.size >= SLOTS) { let old = null, od = -1; for (const q of live.values()) { const d = q.seen < frame - 1 ? 1e9 : q.dx * q.dx + q.dy * q.dy; if (d > od) { od = d; old = q; } } if (od <= dx * dx + dy * dy) return false; drop(old); }   // the ones near you matter: the furthest gives up its place
      const f = form(kind, model), s = slot(); s.on.set(f.on); s.heat.fill(0); c = {rk, f, s, cells: f.cells.slice(), dirty: true, built: -9}; live.set(rk, c);
    }
    c.seen = frame; c.dx = dx; c.dy = dy; c.s.mesh.matrix.copy(m4); c.s.mesh.matrixWorldNeedsUpdate = true; c.s.mesh.visible = true;
    const all = c.f.cells.length, want = Math.max(all * .05, all * (1 - .93 * Math.min(1, cut)) * (1 - .5 * dmg)), over = c.cells.length - want;
    if (over >= Math.max(3, all * .004)) {
      const hole = rk.holes?.at(-1), byBeam = hole && w.t - hole.t < .5 || (rk.cut || 0) !== c.cut; let hx, hy;
      let near = null, nd = 1e9; for (const s of w.ships) if (s.hp > 0) { const ax = s.x - rk.x, ay = s.y - rk.y, d = Math.hypot(ax, ay); if (d < nd) { nd = d; near = [ax / d, ay / d]; } }
      if (hole && w.t - hole.t < .5) { hx = hole.x; hy = hole.y; } else { hx = (near?.[0] ?? 0) * r * .8; hy = (near?.[1] ?? 1) * r * .8; }
      const hl = Math.hypot(hx, hy) || 1, k = Math.max(r * .72, Math.min(r, hl)) / hl; tear(c, Math.min(Math.ceil(over), 260), rk, hx * k, hy * k, r, w.t, byBeam);
    }
    c.cut = rk.cut || 0; const near2 = dx * dx + dy * dy < 90000, gap = (phone ? .075 : .03) * (near2 ? 1 : 4); if (c.dirty && w.t - c.built > gap || c.hot && near2 && w.t - c.built > (phone ? .2 : .1) || w.t < c.built) { build(c, w.t); c.dirty = false; }
    return true;
  }
  function drop(c) { c.s.mesh.visible = false; live.delete(c.rk); idle.push(c.s); }
  function end(frame, w) { for (const c of live.values()) { if (c.seen !== frame) c.s.mesh.visible = false; if (frame % 30 === 0 && c.seen !== frame && !w.rocks.includes(c.rk)) drop(c); } }
  // the last of a rock: all of it flies
  function burst(x, y, r, kind = 0) {
    const n = Math.round((phone ? 16 : 28) * Math.min(1.5, .6 + r / 40)), f = forms[kind] || Object.values(forms)[0], R = () => Math.random() - .5;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 110, j = f ? f.cells[Math.random() * f.cells.length | 0] : 0, ore = i % 5 === 0, c = ore ? ORE[i % 3] : f && !f.gem[j] ? (f.col[j * 3] << 16) | (f.col[j * 3 + 1] << 8) | f.col[j * 3 + 2] : 0x7a6a62;
      juice.block({x: x + Math.cos(a) * r * .5 * Math.random(), y: y + Math.sin(a) * r * .5 * Math.random(), h: R() * r * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: R() * 110 + 16, g: 0, z: r * (.12 + Math.random() * .2), life: .9 + Math.random() * 1.1, t: 0, hot: ore ? 1 : 0, gem: ore, rock: !ore, c, w: R() * 13}); }
    juice.ring(x, y, r * 1.9, 0xffd9a0, .32);
  }
  return {draw, end, burst, has: (rk) => live.has(rk), stat: () => [...live.values()].map((c) => ({left: c.cells.length, of: c.f.cells.length})), prime() { for (const s of idle) { s.mesh.geometry.setDrawRange(0, 3); s.mesh.matrix.makeTranslation(0, -9e3, 0); s.mesh.visible = true; } setTimeout(() => { for (const s of idle) s.mesh.visible = false; }, 400); },   // one draw of nothing builds the program
    warm: (kind, model) => { form(kind, model); if (!idle.length) idle.push(slot()); }};
}

// The shared arena sends the whole world anew 20 times a second, so every rock comes as a new object. The picture remembers a rock by its object (which blocks are gone, chip3d.js):
// here the rocks of a message are recognised as the ones we already had, and the old objects go on with the new numbers. Page side only: nothing is asked of the arena.
const full = (o) => o.r0 ?? o.r, NEAR = 40;
// how far apart two that can be the same rock are; Infinity: they are not the same
const off = (a, b) => a.id !== undefined || b.id !== undefined ? a.id === b.id ? 0 : Infinity : Math.abs(full(a) - full(b)) < .02 ? Math.hypot(...delta(a.x, a.y, b.x, b.y)) : Infinity;
export function carryRocks(before, now) {
  if (!before?.length || !now?.length) return now;
  let from = 0; const used = new Set();   // both lists are in the same order, with some gone and new ones at the end: the next one is nearly always the right one
  return now.map((b) => {
    let k = from; while (k < before.length && (used.has(k) || off(before[k], b) > 3)) k++;
    if (k < before.length) from = k + 1;
    else { let d = NEAR; k = -1; before.forEach((a, i) => { if (used.has(i)) return; const q = off(a, b); if (q < d) { d = q; k = i; } }); if (k < 0) return b; }   // pushed hard since the last message, or one of two halves: the nearest
    used.add(k); const a = before[k]; for (const key in a) if (!(key in b)) delete a[key]; return Object.assign(a, b);
  });
}
