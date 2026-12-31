// The rules of the desert world (themes.js, ?world=dunes): tracks instead of drift, still rocks, stone spires, and the lodeworms. Pure and seeded like sim.js: no DOM, no drawing.
// A worm is a chain of ordinary rocks (w.rocks) laid along the path its head took, so the beam, the bolts, the miner bots, the crumbling blocks and the gems need no code of their own.
// Under the sand its parts are out of w.rocks and nothing can touch it. Everything it does to you is first a circle on the sand (w.tells) that lasts at least TELL seconds.
export const TELL = .7;
export const WORM = {
  radii: [50, 46, 48, 46, 43, 39, 34, 28, 21], gap: 1.5, ring: 225, dive: 150, crawl: 20, first: 7, back: 16, dull: 3, next: 34, bites: 24, head: 46,
  slam: {tell: 1.35, r: 70, dmg: 14, shove: 190, reach: 175, stun: 2.6}, spit: {wind: .45, tell: 1.25, r: 32, dmg: 6, shove: 40}, rise: {tell: 1.35, r: 74, dmg: 8, shove: 210}, mine: {tell: 1.5, r: 58, dmg: 10, shove: 230},
};
// three tempers. A grub is small and shy: one weak strike now and then, and it digs off early. A grump is the usual one. Old Ma is huge, strikes often, slams twice, and pays for it.
export const MOODS = {
  grub: {k: .62, ring: .74, parts: [0, 1, 3, 5, 6, 8], up: 17, every: 7.5, slams: 1, dmg: .5, shy: 2, rich: .6},
  grump: {k: 1, ring: 1, parts: [0, 1, 2, 3, 4, 5, 6, 7, 8], up: 27, every: 5.2, slams: 1, dmg: 1, rich: 1},
  ma: {k: 1.35, ring: 1.22, parts: [0, 1, 2, 3, 4, 5, 6, 7, 8], up: 34, every: 3.6, slams: 2, dmg: 1.15, rich: 1.5},
};
export const BELL = {wait: 45, last: 42, hp: 2, call: 1.2};   // the supper bell: planted where you stand, the next worm comes up round it and hits the bell first
export const FULL = 200;   // a tank's tray holds this much glowsap: the rest stays on the sand until you have been home (a player who banks never sees it)
export const THROAT = 3;   // a slam opens its mouth: every bite and bolt into the head counts this often, and glowsap falls out
export const TRACKS = {drag: 1.6, grip: 7, turn: 3.2, back: .7, rev: [2.35, 1.5]};   // a tank does not drift: the sideways slide dies, and a pull straight back drives it backwards
export function rules(S) {
  const {W, H, wrap, delta, dist, hurt} = S, ang = (a) => wrap(a + Math.PI, 6.283185307) - Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const rnd = (w) => (w.wrs = (w.wrs * 16807) % 2147483647) / 2147483647;
  const say = (w, k, x, y, o = {}) => w.events.push({k, x: wrap(x, W), y: wrap(y, H), ...o});
  const prey = (w) => w.ships.filter((s) => !s.bot && s.hp > 0 && !s.out);
  const tell = (w, k, x, y, o = WORM[k]) => w.tells.push({k, x: wrap(x, W), y: wrap(y, H), r: o.r, t0: w.t, at: w.t + Math.max(TELL, o.tell), dmg: o.dmg, shove: o.shove});

  function setup(w) {
    w.world = 'dunes'; w.wrs = (w.seed * 31 % 2147483646) + 1; w.worms = []; w.tells = []; w.noise = 0; w.wormN = 0; w.wormAt = WORM.first; w.spires = []; w.bells = []; w.bellN = 0;
    for (let k = 0; k < 900 && w.spires.length < 15; k++) {   // stone needles: nothing in them, bolts and beam stop at them (a shell that never opens)
      const p = {x: rnd(w) * W, y: rnd(w) * H}, r = 24 + rnd(w) * 24;
      if (w.worlds.some((q) => dist(q, p) < q.r + 240) || w.ships.some((q) => dist(q, p) < 330) || w.giants.some((G) => dist(G, p) < 430) || w.spires.some((q) => dist(q, p) < 170)) continue;
      const o = {id: 'spire' + w.spires.length, x: p.x, y: p.y, r, r0: r, vx: 0, vy: 0, spire: 1, shell: [], open: 0, lock: 1e9}; w.spires.push(o); w.rocks.push(o);
      w.rocks = w.rocks.filter((q) => q === o || q.spire || q.g || dist(q, o) > q.r + r + 14);
    }
    calm(w);
  }
  function calm(w) { for (const G of w.giants) { G.spin = G.vx = G.vy = 0; } for (const o of w.rocks) if (!o.worm) o.vx = o.vy = 0; }   // on the ground nothing floats

  // --- driving
  function drive(w, s, i, m, dt) {
    if (i.bell && w.t >= (s.bellAt || 0) && s.hp > 0) plant(w, s);
    let x = 0, y = 0; if (i.drive) ({x, y} = i.drive); else if (i.thrust) { x = Math.cos(s.a); y = Math.sin(s.a); }
    const push = Math.min(1, Math.hypot(x, y)); s.hull ??= s.a; if (Number.isFinite(i.look)) s.look = i.look; s.thr = push > .12 ? 1 : 0;
    if (s.thr) {
      let off = ang(Math.atan2(y, x) - s.hull); s.rev = !!i.drive && Math.abs(off) > TRACKS.rev[s.rev ? 1 : 0]; if (s.rev) off = ang(off + Math.PI);
      s.hull = ang(s.hull + clamp(off, -1, 1) * Math.min(1, TRACKS.turn * dt * m.turnRate / 3.5 * (Math.abs(off) < .3 ? 1.6 : 1)) * (Math.abs(off) > 1 ? 1 / Math.max(1, Math.abs(clamp(off, -1, 1))) : 1));
      const go = Math.max(0, Math.cos(off)) * push * (s.rev ? -TRACKS.back : 1) * m.accel * dt; s.vx += Math.cos(s.hull) * go; s.vy += Math.sin(s.hull) * go;
    }
    const c = Math.cos(s.hull), n = Math.sin(s.hull), side = (s.vy * c - s.vx * n) * (1 - Math.exp(-TRACKS.grip * dt)); s.vx += n * side; s.vy -= c * side;
  }

  // --- the supper bell
  const bellOf = (w) => w.bells.find((b) => b.hp > 0);
  function plant(w, s) {   // it is thrown ahead of the hull: what comes for it comes up in front of you
    const f = s.hull ?? s.a ?? 0, bx = wrap(s.x + Math.cos(f) * 125, W), by = wrap(s.y + Math.sin(f) * 125, H);
    s.bellAt = w.t + BELL.wait; w.bells = [{id: 'bell' + w.bellN++, x: bx, y: by, t0: w.t, until: w.t + BELL.last, hp: BELL.hp, by: s.id}]; say(w, 'bell', bx, by);
    if (!w.worms.length) w.wormAt = Math.min(w.wormAt, w.t + BELL.call); for (const q of w.worms) if (q.st === 'gone') q.t = 1e3;
  }
  // --- worms
  const alive = (q) => q.parts.filter((p) => !p.dead);
  function arc(w, q, s) {   // it comes round you under the sand, on a ring, and rises where you are looking
    const f = s.look ?? s.hull ?? s.a ?? rnd(w) * 6.283; let best = null, bs = -1e9;
    for (let k = 0; k < 14; k++) {
      const a = f + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .42, way = k % 4 < 2 ? 1 : -1; let sc = -k * 9;
      for (let j = -5; j <= 5; j++) { const p = {x: wrap(s.x + Math.cos(a + j * .22) * q.ring, W), y: wrap(s.y + Math.sin(a + j * .22) * q.ring, H)}; for (const o of w.spires) if (dist(o, p) < o.r + 50) sc -= 60; for (const o of w.worlds) if (dist(o, p) < o.r + 60) sc -= 50; for (const o of w.rocks) if ((o.g || o.r > 30) && !o.spire && dist(o, p) < o.r + 34) sc -= 22; }
      if (sc > bs) { bs = sc; best = [a, way]; }
    }
    const [a, way] = best; Object.assign(q, {cx: s.x, cy: s.y, way, th: a - way * 2.7, goal: a + way * 1.1, st: 'travel', t: 0, trail: [], lift: 0, atk: null, atkAt: 3.6, n: 0});
    for (let d = q.len + 80; d >= 0; d -= 10) q.trail.push(onRing(q, q.th - way * d / q.ring));
  }
  const onRing = (q, th) => [q.cx + Math.cos(th) * q.ring, q.cy + Math.sin(th) * q.ring];
  function spawn(w, s, mood = 'grump') {
    const M = MOODS[mood], k = M.k, q = {id: 'worm' + w.wormN++, k, mood, ring: WORM.ring * M.ring, parts: [], first: w.wormN === 1}; let d = 0;
    M.parts.forEach((j, i) => { const r = WORM.radii[j] * k; if (i) d += (q.parts[i - 1].r0 + r) / 2 * WORM.gap; const bitesN = Math.round((i ? WORM.bites : WORM.head) * k * (j > 6 ? .7 : 1)); q.parts.push({id: q.id + 'p' + i, worm: q.id, seg: i, d, x: 0, y: 0, z: -99, ang: 0, r, r0: r, vx: 0, vy: 0, bitesN, hp: r * (i ? 2.4 : 5), rich: Math.round((i ? 5 : 30) * M.rich), soft: 1, mood, tail: j === 8 ? 1 : 0}); });
    q.len = d + 30; arc(w, q, s); w.worms.push(q); say(w, 'wormcome', q.trail.at(-1)[0], q.trail.at(-1)[1], {big: k > 1, mood, first: q.first}); return q;
  }
  const along = (q, d) => { const f = q.trail.length - 1 - d / 10, i = clamp(Math.floor(f), 0, q.trail.length - 2), u = clamp(f - i, 0, 1), a = q.trail[i], b = q.trail[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  function crawl(q, n) { q.run = (q.run || 0) + n; while (q.run >= 10) { q.run -= 10; q.th += q.way * 10 / q.ring; q.trail.push(onRing(q, q.th)); if (q.trail.length > 90 + q.len / 10) q.trail.shift(); } }
  function die(w, q) {
    for (const p of alive(q)) { const i = w.rocks.indexOf(p); if (i >= 0) w.rocks.splice(i, 1); say(w, 'break', p.x, p.y, {r: p.r0}); for (let k = 0; k < 2; k++) { const a = rnd(w) * 6.283; w.gems.push({x: p.x, y: p.y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, life: S.GEM_LIFE, src: 'g', n: 5}); } }
    const h = q.parts[0]; say(w, 'wormdead', h.x, h.y, {mood: q.mood}); w.worms.splice(w.worms.indexOf(q), 1); w.wormAt = w.t + WORM.next; for (const s of prey(w)) s.worms = (s.worms || 0) + 1;
  }
  function strike(w, q, s, dt) {
    const h = q.parts[0], A = q.atk, M = MOODS[q.mood];
    if (!A) {
      if (q.t < q.atkAt || !s || s.safe > 0 && q.n) return; const d = dist(h, s); q.n++;
      if (d < WORM.slam.reach + WORM.slam.r && (q.n % 3 !== 2 || q.mood === 'grub' || s.until)) { const [dx, dy] = delta(h.x, h.y, s.x, s.y), k = Math.min(1, WORM.slam.reach / (d || 1)); q.atk = {k: 'slam', t: 0, T: WORM.slam.tell * (q.k > 1 ? 1.3 : 1), dx: dx * k, dy: dy * k}; tell(w, 'slam', h.x + dx * k, h.y + dy * k, {...WORM.slam, r: WORM.slam.r * Math.max(.8, q.k), dmg: WORM.slam.dmg * M.dmg, tell: q.atk.T}); say(w, 'wormtell', h.x, h.y, {mood: q.mood}); }
      else if (d < 620 && q.mood !== 'grub') q.atk = {k: 'spit', t: 0}; else q.atkAt = q.t + 1;
      return;
    }
    A.t += dt; if (A.k === 'spit' && !A.shot && !s) { q.atk = null; q.atkAt = q.t + 1; return; }   // whom it aimed at is gone: this stopped the whole match with an error
    if (A.k === 'spit' && !A.shot && A.t > WORM.spit.wind) { A.shot = 1; for (let i = 0; i < 3; i++) { const a = rnd(w) * 6.283, r = i ? 48 + rnd(w) * 26 : 0; tell(w, 'spit', s.x + (s.vx || 0) * .35 * (i % 2) + Math.cos(a) * r, s.y + (s.vy || 0) * .35 * (i % 2) + Math.sin(a) * r); Object.assign(w.tells.at(-1), {fx: h.x, fy: h.y, fz: h.z + h.r * .4}); } say(w, 'spit', h.x, h.y); }
    if (A.t > (A.k === 'slam' ? A.T + WORM.slam.stun + .7 : 1.2)) { const again = A.k === 'slam' && M.slams > 1 && !q.twice; q.twice = again; q.atk = null; q.atkAt = q.t + (again ? .9 : M.every); if (again) q.n = 0; }
  }
  // how far the head has left its path for a slam (0..1) and how high it is reared
  const lunge = (A) => { const T = A.T, t = A.t; return t < T - .16 ? [0, ease(t / (T * .7))] : t < T ? [ease((t - T + .16) / .16), 1 - ease((t - T + .16) / .16)] : t < T + WORM.slam.stun ? [1, 0] : [1 - ease((t - T - WORM.slam.stun) / .7), 0]; };
  function stepWorm(w, q, dt) {
    const M = MOODS[q.mood], s = bellOf(w) || prey(w).sort((a, b) => dist(a, q.parts[0]) - dist(b, q.parts[0]))[0], head = q.parts[0]; q.t += dt;
    head.open = q.atk?.k === 'slam' && q.atk.t > .3 && q.atk.t < q.atk.T + WORM.slam.stun ? 1 : 0;
    { const b = head.bites || 0, gone = b - (q.b0 || 0), lost = (q.h0 ?? head.hp) - head.hp; q.hp0 ??= head.hp || 1;   // the soft throat
      if (head.open && (gone > 0 || lost > .01)) { const A = q.atk, left = Math.max(0, .34 - (A.got || 0)), more = Math.min(gone * (THROAT - 1), left * head.bitesN), hurt = lost > .01 ? Math.min(lost * (THROAT - 1), left * q.hp0) : 0; A.got = (A.got || 0) + Math.max(more / head.bitesN, hurt / q.hp0); head.bites = Math.min(head.bitesN - 1, b + more); head.hp -= hurt;   // one open mouth gives at most a third of the head
        q.sap = (q.sap || 0) + gone * .5 + lost * .12; while (q.sap >= 1) { q.sap--; const a = rnd(w) * 6.283; w.gems.push({x: head.x, y: head.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, life: S.GEM_LIFE, src: 'g', n: 2}); } if (!(w.t < q.ouch)) { q.ouch = w.t + .35; say(w, 'throat', head.x, head.y); } }
      q.b0 = head.bites || 0; q.h0 = head.hp; }
    if (q.st === 'gone' && (M.shy && q.parts.length - alive(q).length >= M.shy || q.dull >= WORM.dull)) { w.worms.splice(w.worms.indexOf(q), 1); w.wormAt = w.t + WORM.next; return; }   // a grub that ran, or one nobody bit for some rises, is off for good and leaves room for the next
    if (q.st === 'gone') { if (q.t > WORM.back && s) { arc(w, q, s); say(w, 'wormcome', q.trail.at(-1)[0], q.trail.at(-1)[1], {}); } else return; }
    else if (q.st === 'travel') { crawl(q, WORM.dive * dt); if (q.way * (q.goal - q.th) <= 0) { q.st = 'rise'; q.t = 0; const [x, y] = q.trail.at(-1); tell(w, 'rise', x, y); say(w, 'wormtell', x, y); } }
    else if (q.st === 'rise') { if (q.t >= WORM.rise.tell) { q.st = 'up'; q.t = 0; say(w, 'wormup', ...q.trail.at(-1), {r: 60 * q.k, mood: q.mood}); } }
    else if (q.st === 'up') { q.lift = Math.min(3, q.lift + dt * 1.5); if (!q.atk) crawl(q, WORM.crawl * dt); strike(w, q, s, dt); if (!q.atk && (q.t > M.up || M.shy && q.parts.length - alive(q).length >= M.shy || s && dist(s, q.parts[0]) > 900)) { q.st = 'down'; q.t = 0; say(w, 'wormdown', ...q.trail.at(-1), {mood: q.mood}); } }
    else if (q.st === 'down') { q.lift -= dt * 1.6; crawl(q, 60 * dt); if (q.lift <= 0) { q.st = 'gone'; q.t = 0; q.lift = 0; const left = alive(q).length; q.dull = left < (q.left ?? q.parts.length) ? 0 : (q.dull || 0) + 1; q.left = left; } }
    const L = q.atk?.k === 'slam' ? lunge(q.atk) : [0, 0], n = q.parts.length, spitUp = q.atk?.k === 'spit' ? Math.sin(clamp(q.atk.t / 1.1, 0, 1) * Math.PI) : 0;
    for (const p of q.parts) {
      const k = p.seg, u = ease(q.st === 'rise' ? .12 * q.t / WORM.rise.tell : q.lift - k * .17), [bx, by] = along(q, p.d + (q.run ? -q.run : 0)), f = [1, .7, .4, .16][k] || 0, up = [1, .62, .26, .05][k] || 0, r = p.r0;
      const x = wrap(bx + (q.atk?.dx || 0) * L[0] * f, W), y = wrap(by + (q.atk?.dy || 0) * L[0] * f, H);
      p.vx = p.vy = 0; p.x = x; p.y = y; p.u = u;
      p.z = r * (-1.5 + 1.88 * u) + u * r * .2 * Math.sin(k * 1.15 - w.t * 2.1) + (L[1] * 74 + spitUp * 26) * up * q.k - L[0] * f * r * .12;
      if (p.dead) continue;
      const here = w.rocks.includes(p); if (p.in && !here) { p.dead = 1; p.in = 0; say(w, 'plate', p.x, p.y, {r}); continue; }
      const want = u > .55; if (want && !p.in) { w.rocks.push(p); p.in = 1; } else if (!want && p.in) { w.rocks.splice(w.rocks.indexOf(p), 1); p.in = 0; }
    }
    for (let k = 0; k < n; k++) { const a = q.parts[Math.min(n - 1, k + 1)], b = q.parts[Math.max(0, k - 1)], [dx, dy] = delta(a.x, a.y, b.x, b.y), p = q.parts[k]; p.ang = Math.atan2(dy, dx); p.pitch = Math.atan2(b.z - a.z, Math.hypot(dx, dy)); }
    if (q.atk && s) { const h = q.parts[0], [dx, dy] = delta(h.x, h.y, s.x, s.y), T = q.atk.k === 'slam' ? q.atk.T + WORM.slam.stun : .9, k = ease(q.atk.t / .4) * (1 - ease((q.atk.t - T) / .5)); h.ang += ang(Math.atan2(dy, dx) - h.ang) * k * .85; h.pitch *= 1 - k * .6; }   // it looks at whom it means
    { const A = q.atk, want = A ? A.k === 'slam' ? (head.open ? 1 : .1) : Math.sin(clamp(A.t / 1.1, 0, 1) * Math.PI) * .7 : 0; q.gape = (q.gape || 0) + (want - (q.gape || 0)) * (1 - Math.exp(-dt * 9)); head.pitch += q.gape * .3; }
    if (q.parts[0].dead || alive(q).length < 3) die(w, q);
  }
  function wall(w, q, dt) {   // no gap to slip through between two plates that stand: a tank is eased back to the side it came from
    for (const s of w.ships) if (s.hp > 0) for (let i = 0; i + 1 < q.parts.length; i++) {
      const a = q.parts[i], b = q.parts[i + 1]; if (a.dead || b.dead || a.u < .5 || b.u < .5) continue; const [dx, dy] = delta(a.x, a.y, b.x, b.y), [px, py] = delta(a.x, a.y, s.x, s.y), L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, (px * dx + py * dy) / L2)), ox = px - dx * t, oy = py - dy * t, d = Math.hypot(ox, oy) || 1, reach = Math.min(a.r0, b.r0) * .85 + 14;
      if (d >= reach) continue; const nx = ox / d, ny = oy / d, k = Math.min(reach - d, 260 * dt), v = s.vx * nx + s.vy * ny; s.x = wrap(s.x + nx * k, W); s.y = wrap(s.y + ny * k, H); if (v < 0) { s.vx -= nx * v; s.vy -= ny * v; }
    }
  }
  function shoulder(w, q, dt) {   // loose stone in its way is pushed aside, bases and needles are not in its way
    for (const p of q.parts) if (p.u > .1 && !p.dead) for (const o of w.rocks) if (!o.worm && !o.spire && !o.g) { const [dx, dy] = delta(p.x, p.y, o.x, o.y), d = Math.hypot(dx, dy) || 1, gap = p.r0 * .9 + o.r * .8 - d; if (gap > 0) { const k = Math.min(gap, 90 * dt); o.x = wrap(o.x + dx / d * k, W); o.y = wrap(o.y + dy / d * k, H); } }
  }
  function land(w, t) {
    say(w, t.k === 'spit' ? 'splat' : 'thud', t.x, t.y, {r: t.r, of: t.k}); t.hit = [];
    for (const b of w.bells) if (b.hp > 0 && t.k !== 'rise' && dist(b, t) < t.r + 12) { b.hp--; b.hit = w.t; say(w, b.hp > 0 ? 'bellhit' : 'belldown', b.x, b.y); }
    for (const s of w.ships) {
      if (s.hp <= 0 || s.out) continue; const [dx, dy] = delta(t.x, t.y, s.x, s.y), d = Math.hypot(dx, dy) || 1; if (d > t.r + S.CLASSES[s.cls].r * .3) continue;
      const tame = w.wormN < 2 ? Math.max(0, s.hp + s.shield - 12) : 1e9; t.hit.push(s.id); s.struck = w.t; s.striker = w.worms.some((q) => q.mood === 'ma' && q.st !== 'gone') ? 'Old Ma' : 'a lodeworm'; hurt(w, s, Math.min(t.dmg, tame)); s.vx += dx / d * t.shove; s.vy += dy / d * t.shove;   // the first worm bruises, it never wrecks
    }
  }
  function step(w, inputs, dt) {
    calm(w);
    const s = prey(w)[0], loud = s && (s.beam?.hit ? .034 : 0); w.noise = clamp(w.noise + (loud || -.02) * dt, 0, 1);   // half a minute of drilling without a pause wakes a big one
    if (s) { if (s.bar >= FULL && !s.brim) { s.brim = 1; say(w, 'full', s.x, s.y); } else if (s.bar < FULL * .8) s.brim = 0; }
    w.bells = w.bells.filter((b) => b.hp > 0 && w.t < b.until);
    if (s && !w.worms.length && w.t >= w.wormAt) { const x = rnd(w); spawn(w, bellOf(w) || s, !w.wormN ? 'grump' : x < .4 ? 'grub' : x < .88 ? 'grump' : 'ma'); }
    if (s && w.noise >= 1 && w.worms.length < 2 && !w.worms.some((q) => q.mood === 'ma')) { w.noise = .25; spawn(w, bellOf(w) || s, 'ma'); }
    if (s && w.t > 45 && w.t >= (w.mineAt || 0) && w.noise > .55 && !w.worms.some((q) => q.st === 'up') && Math.hypot(s.vx, s.vy) < 25) { w.mineAt = w.t + 14; tell(w, 'mine', s.x, s.y); say(w, 'wormtell', s.x, s.y); }   // standing still and loud: the ground under you gives way
    for (const q of [...w.worms]) { stepWorm(w, q, dt); if (q.st === 'rise' || q.st === 'up') { shoulder(w, q, dt); wall(w, q, dt); } }
    for (const t of w.tells) if (w.t >= t.at) land(w, t); w.tells = w.tells.filter((t) => w.t < t.at);
  }
  return {full: FULL, lean: 110, setup, step, drive, drag: TRACKS.drag, spawn, arc};
}
