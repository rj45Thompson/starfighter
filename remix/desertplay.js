// Driving, aiming and the few extra signs of the desert world (themes.js). The stick or WASD drives where you push it on the screen; the turret is its own thing: the mouse points it, on a phone it finds the ore itself.
export function make(x) {
  const {S, W, H, theme} = x, ang = (a) => S.wrap(a + Math.PI, 2 * Math.PI) - Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), said = {};
  let yaw = null, mark = null, drag = null, ring = false, hum = 0;
  function target(w, me) {   // what the turret looks at by itself: ore and enemies ahead of the camera, sticking to what it has
    let best = null, bs = 1e9; const look = (o, r, plus) => { const [dx, dy] = S.delta(me.x, me.y, o.x, o.y), d = Math.hypot(dx, dy) - r; if (d > 245) return; const off = Math.abs(ang(Math.atan2(dy, dx) - yaw)); if (off > (d < 70 ? 1.9 : 1.05)) return; const s = d + off * 110 - plus - (o === mark ? 45 : 0); if (s < bs) { bs = s; best = o; } };
    for (const o of w.rocks) if (!o.spire && !S.shelled(w, o)) look(o, o.r, o.worm ? 90 + (o.open ? 150 : 0) : 0); for (const o of w.scraps || []) look(o, 12, 120); for (const o of w.drones) if (o.repo) look(o, 12, 120);
    return mark = best;
  }
  function control(w, me, i, dt, face) {   // i: {keys, stick, mouse, fire, laser}
    yaw ??= me.a; const k = i.keys, key = (a, b) => (k[a] || k[b] ? 1 : 0); let f = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'), s = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    if (i.stick) { f = -i.stick.y; s = i.stick.x; if (Math.hypot(f, s) < .15) f = s = 0; } const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
    const free = i.mouse && !i.touch, edge = free ? (i.mouse.x / innerWidth - .5) * 2 : 0; yaw = ang(yaw + (s * 1.15 + Math.sign(edge) * Math.max(0, Math.abs(edge) - .5) * 2.6) * dt);   // the picture comes round when you drive sideways, or point at its edge
    const big = (w.worms || []).find((q) => q.st === 'up' || q.st === 'rise'), hit = big?.atk?.k === 'slam' && !big.parts[0].dead, to = big && (hit ? big.parts[0] : mark?.worm ? mark : big.parts[2]); if (to && !s && !drag && !edge && S.dist(me, to) < 480) { const [dx, dy] = S.delta(me.x, me.y, to.x, to.y), off = ang(Math.atan2(dy, dx) - yaw); if (Math.abs(off) > (hit ? .04 : .12)) yaw = ang(yaw + clamp(off * (hit ? 3 : 1.4), hit ? -2 : -1.1, hit ? 2 : 1.1) * dt); }   // hands off the wheel, the picture finds the worm
    if (face !== undefined) yaw = ang(yaw + clamp(ang(face - yaw) * 4, -2.6, 2.6) * dt);
    const c = Math.cos(yaw), q = Math.sin(yaw), t = target(w, me); let aim = t ? Math.atan2(...S.delta(me.x, me.y, t.x, t.y).reverse()) : yaw;
    if (free) { const p = x.ground(i.mouse.x, i.mouse.y); if (p) aim = Math.atan2(p[1], p[0]); }
    const b = ring || k.KeyQ; ring = false; button(w, me);
    return {bell: b ? 1 : 0, drive: {x: c * f - q * s, y: q * f + c * s}, look: yaw, aim, fire: k.Space || i.fire || free && i.mouse.left ? 1 : 0, laser: k.KeyE || k.ShiftLeft || k.ShiftRight || i.laser || free && i.mouse.right ? 1 : 0};
  }
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !drag && e.clientX > innerWidth / 2 && e.target.id === 'c') drag = {id: e.pointerId, x: e.clientX}; });   // the right thumb on open sand turns the picture
  addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id && yaw !== null) { yaw = ang(yaw + (e.clientX - drag.x) * .0075); drag.x = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (drag && e.pointerId === drag.id) drag = null; });
  // the supper bell: a button above MINE (Q on a keyboard), it counts down until the next one
  let bt = null, face = '', pics = 0;
  // the first minute without a word: the thing to touch next pulses. The stick until a rock is near, MINE until the tray has what the first building costs, then the house, then BUILD (which the page pulses itself)
  const fresh = (w, me) => { const h = S.homeOf(w, me); return !!h && !h.levels.bay && !me.stat?.energy && me.hp > 0 && (me.bar || 0) + (me.bank || 0) < 12; };
  let one = null;   // the first rock for somebody new: the nearest one, kept until it is gone, with a chevron that hops over it; the gold arrow points there too
  function first(w, me) { if (!fresh(w, me)) return one = null; if (!w.rocks.includes(one) || S.dist(one, me) > 900) { const far = (o) => { const [dx, dy] = S.delta(me.x, me.y, o.x, o.y); return Math.hypot(dx, dy) * (1 + Math.abs(ang(Math.atan2(dy, dx) - (yaw ?? 0)))); }; one = w.rocks.reduce((a, o) => o.spire || o.worm || o.r < 13 || S.shelled(w, o) || a && far(a) < far(o) ? a : o, null); } return one && {id: 'first', x: one.x, y: one.y, r: one.r, gems: 12}; }
  let shown = '', nextAt = 0;
  function guide(w, me) {
    if (w.t < nextAt && w.t > nextAt - 1) return; nextAt = w.t + .2; const h = S.homeOf(w, me), held = (me.bar || 0) + (me.bank || 0); let id = '';
    if (h && !h.levels.bay && !me.stat?.energy && me.hp > 0 && document.body.classList.contains('touch')) {
      if (held < 12) id = w.rocks.some((o) => !o.spire && S.dist(o, me) - o.r < S.LASER.range * .8) ? me.beam?.hit ? '' : 'laser' : Math.hypot(me.vx, me.vy) > 20 ? '' : 'stick';
      else if (me.bar >= 6 && S.dist(h, me) > h.r + 60) id = 'build';
    }
    if (id === shown) return; for (const k of ['laser', 'stick', 'build']) if (k === shown || k === id) document.getElementById(k)?.classList.toggle('nudge', k === id); shown = id;
  }
  function button(w, me) { guide(w, me);
    if (!bt) { bt = document.createElement('button'); bt.id = 'bell'; bt.className = 'big quiet'; bt.title = 'plant the supper bell (Q)'; bt.innerHTML = '<img alt=""><span></span>'; document.body.append(bt); bt.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ring = true; }); }
    const left = Math.max(0, Math.ceil((me.bellAt || 0) - w.t)), txt = left ? `${left}` : document.body.classList.contains('touch') ? 'BELL' : 'BELL Q'; if (txt !== face) { face = txt; bt.lastChild.textContent = txt; bt.classList.toggle('wait', !!left); } if (!bt.firstChild.src) { const p = x.picture?.('supper'); if (p) bt.firstChild.src = p; }
    if (w.t > pics) { pics = w.t + .5; { const i = document.querySelector('#ship img'), p = i && !i.src.startsWith('data:') && x.picture?.(me.cls); if (p) i.src = p; } for (const i of document.querySelectorAll('img[data-pic]')) if (!i.getAttribute('src')) { const p = x.picture?.(i.dataset.pic); if (p) i.src = p; } }
    if (document.body.classList.contains('touch') && !(shown === 'laser' && bt.style.left)) { const r = document.getElementById('laser').getBoundingClientRect(); if (r.width) { const up = innerHeight > innerWidth, f = document.getElementById('fire').getBoundingClientRect(), l = `${Math.round(up && f.width ? f.right - r.width : r.left)}px`, t = `${Math.round(up ? r.top - r.height * 2.15 : r.top - r.height - 10)}px`; if (bt.style.left !== l || bt.style.top !== t) Object.assign(bt.style, {left: l, top: t, right: 'auto', width: r.width + 'px', height: r.height + 'px'}); } }
  }
  // the ground trembles under you when one goes by, and you hear it
  function rumble(w, me, audio) {
    let near = 0; for (const q of w.worms || []) { const h = q.parts[0], d = S.dist(h, me), k = q.st === 'travel' ? 1 : q.st === 'rise' ? 1.5 : q.st === 'down' ? .8 : 0; near = Math.max(near, k * q.k * Math.max(0, 1 - d / 620)); }
    if (near > .06 && w.t > hum) { hum = w.t + .95; audio.play('worm_under', Math.min(1, near * 1.2)); } return near * 2.6;
  }
  const quake = (e, me) => { const k = {thud: 13, wormup: 11, wormdown: 5, plate: 3.5, wormdead: 12, throat: 1.6, splat: 2}[e.k]; return k && e.x != null ? k * (e.mood === 'ma' ? 1.4 : e.mood === 'grub' ? .6 : 1) * Math.max(0, 1 - S.dist(me, e) / 520) : 0; };
  const sound = (e) => e.k === 'thud' ? 'worm_slam' : e.k === 'wormtell' && e.mood ? (e.mood === 'grub' ? 'worm_grub' : 'worm_rear') : e.k === 'wormup' ? (e.mood === 'ma' ? 'worm_ma' : e.mood === 'grub' ? 'worm_grub' : 'worm_rise') : null;
  const tell = (k, w, again = 40) => { if (said[k] !== undefined && w.t - said[k] < again) return null; said[k] = w.t; const n = theme.news[k]; return n && {text: n[0], until: w.t + n[1]}; };
  function news(e, w) { if (e.k === 'wormcome') return e.mood === 'ma' ? tell('loud', w, 5) : tell('wormcome', w, 20); if (e.k === 'wormup') return tell({grub: 'grubup', ma: 'maup'}[e.mood] || 'wormup', w, 25); if (e.k === 'wormtell') { const t = w.tells.at(-1); return t && (t.k === 'slam' || t.k === 'mine') ? tell(t.k, w) : null; } if (e.k === 'throat' && w.tells.some((t) => t.at > w.t)) return null; return theme.news[e.k] ? tell(e.k, w) : null; }   // the warning stays up until the blow has landed
  // standing in a red circle: chevrons on the sand run from the tank over the nearest open edge. A way that ends under a button, outside the picture, in another circle or in a worm is taken only when there is no other
  let way = null;
  function escape(g, P, w, me, vw, vh) {
    const t = me.hp > 0 && (w.tells || []).filter((k) => k.at > w.t && S.dist(k, me) < k.r + 6).sort((a, b) => a.at - b.at)[0], cl = document.body.classList; if (cl.contains('dodge') !== !!t) cl.toggle('dodge', !!t); if (!t) { way = null; return; }
    const [cx, cy] = S.delta(t.x, t.y, me.x, me.y), R = t.r + 24, run = (a) => { const q = cx * Math.cos(a) + cy * Math.sin(a); return -q + Math.sqrt(Math.max(0, q * q - cx * cx - cy * cy + R * R)); };
    if (!way || way.of !== t || w.t > way.next) {
      const rs = ['stick', 'laser', 'fire', 'pauseq', 'vitals', 'bar'].map((id) => document.getElementById(id)?.getBoundingClientRect()).filter((r) => r?.width), old = way?.of === t ? way.a : null; let best = 1e9, a0 = 0;
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10, c = Math.cos(a), s = Math.sin(a), d = run(a), z = P(me.x + c * d, me.y + s * d); let cost = d - (old !== null && Math.abs(ang(a - old)) < .1 ? 30 : 0);
        if (!z.front || z.x < 16 || z.x > vw - 16 || z.y < 70 || z.y > vh - 42 || rs.some((r) => z.x > r.left - 14 && z.x < r.right + 14 && z.y > r.top - 14 && z.y < r.bottom + 14)) cost += 90;
        if ((w.tells || []).some((k) => k !== t && k.at > w.t && S.dist(k, {x: me.x + c * d, y: me.y + s * d}) < k.r)) cost += 200;
        for (const o of [...(w.worms || []).filter((q) => q.st !== 'travel' && q.st !== 'gone').flatMap((q) => q.parts), ...w.rocks]) { if (o.dead) continue; const [x, y] = S.delta(me.x, me.y, o.x, o.y), u = clamp(x * c + y * s, 0, d + 16); if (Math.hypot(x - c * u, y - s * u) < (o.r || 0) + 13) { cost += 300; break; } }
        if (cost < best) { best = cost; a0 = a; }
      }
      way = {of: t, a: a0, next: w.t + .25};
    }
    const c = Math.cos(way.a), s = Math.sin(way.a), d = run(way.a), n = Math.max(2, Math.round((d - 14) / 17)), at = (u, v) => P(me.x + c * u - s * v, me.y + s * u + c * v, 3);
    g.save(); g.lineJoin = 'round'; for (let i = 0; i <= n; i++) {
      const u = 20 + (d - 14) * i / n, big = i === n ? 1.7 : 1, L = [[9, 0], [-3, 11], [-9, 11], [3, 0], [-9, -11], [-3, -11]].map(([a, b]) => at(u + a * big, b * big)); if (L.some((z) => !z.front)) continue; const lit = .55 + .45 * Math.cos(w.t * 13 - i * 1.25);
      g.beginPath(); L.forEach((z, k) => k ? g.lineTo(z.x, z.y) : g.moveTo(z.x, z.y)); g.closePath(); g.strokeStyle = 'rgba(20,10,8,.9)'; g.lineWidth = 4; g.stroke(); g.fillStyle = lit > .6 || i === n ? '#fffbe6' : '#ffd24a'; g.fill();
    } g.restore();
  }
  function hud(g, P, w, me, vw, vh, font) { escape(g, P, w, me, vw, vh);
    const p = P(me.x, me.y, -14); if (p.front && w.noise > .22 && me.hp > 0) {   // how loud you are: full wakes a big one
      const bw = 74, x0 = Math.round(p.x - bw / 2), y0 = Math.round(Math.min(p.y + 26, vh - 40)); g.fillStyle = 'rgba(20,10,8,.72)'; g.fillRect(x0 - 2, y0 - 2, bw + 4, 9); const n = 12; for (let i = 0; i < n; i++) if (i / n < w.noise) { g.fillStyle = i > 8 ? '#ff4a22' : i > 5 ? '#ffc040' : '#e8d8b0'; g.fillRect(x0 + i * bw / n + 1, y0, bw / n - 2, 5); }
      g.font = font(11); g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,10,8,.85)'; g.strokeText('NOISE', p.x, y0 + 18); g.fillStyle = w.noise > .75 ? '#ff7a50' : '#f0e0c0'; g.fillText('NOISE', p.x, y0 + 18);
    }
    if (one && w.rocks.includes(one) && fresh(w, me)) { const z = P(one.x, one.y, one.r * 1.5), y = z.y - 14 - 9 * Math.abs(Math.sin(w.t * 4)); if (z.front && z.x > 10 && z.x < vw - 10 && y > 60) { g.fillStyle = '#ffc400'; g.strokeStyle = '#2a1004'; g.lineWidth = 4; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(z.x, y); g.lineTo(z.x - 17, y - 19); g.lineTo(z.x - 7, y - 19); g.lineTo(z.x - 7, y - 34); g.lineTo(z.x + 7, y - 34); g.lineTo(z.x + 7, y - 19); g.lineTo(z.x + 17, y - 19); g.closePath(); g.stroke(); g.fill(); } }
    for (const b of w.bells || []) if (b.hp > 0) { const z = P(b.x, b.y, 58); if (!z.front) continue; for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(20,10,8,.8)'; g.fillRect(z.x - 15 + i * 16, z.y, 14, 7); if (i < b.hp) { g.fillStyle = '#ffd070'; g.fillRect(z.x - 13 + i * 16, z.y + 2, 10, 3); } } }
    for (const q of w.worms || []) if (q.parts[0].open) { const h = q.parts[0], z = P(h.x, h.y, (h.z || 0) + h.r * .2); if (z.front) { const R = 26 + 5 * Math.sin(w.t * 14); g.strokeStyle = '#fff6d8'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(z.x + c * R - s * 9, z.y + s * R + c * 9); g.lineTo(z.x + c * R * 1.25, z.y + s * R * 1.25); g.lineTo(z.x + c * R + s * 9, z.y + s * R - c * 9); g.stroke(); } } }   // the soft throat
    for (const q of w.worms || []) {   // where the worm is when it is out of the picture
      if (q.st === 'gone') continue; const h = q.parts[0], z = P(h.x, h.y, 20); if (z.front && z.x > 20 && z.x < vw - 20 && z.y > 0 && z.y < vh) continue; const [dx, dy] = S.delta(me.x, me.y, h.x, h.y), a = ang(Math.atan2(dy, dx) - yaw), R = Math.min(vw, vh) * .30, X = vw / 2 + Math.sin(a) * Math.min(R * 1.5, vw / 2 - 60), Y = vh * .52 - Math.cos(a) * R * .8;
      g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = q.st === 'travel' ? '#ffb060' : '#35f0c8'; g.strokeStyle = 'rgba(20,10,8,.85)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-11 + i * 2, i * 9); g.lineTo(0, i * 9 - 9 + i * 2); g.lineTo(11 - i * 2, i * 9); g.lineTo(0, i * 9 - 4 + i * 2); g.closePath(); g.stroke(); g.fill(); } g.restore();
    }
  }
  function radar(w, dot) { for (const q of w.worms || []) { if (q.st === 'gone') continue; q.parts.forEach((p, i) => { if (!p.dead && (i % 2 === 0 || q.st === 'up')) dot(p, i ? 3 : 5, q.st === 'travel' && i ? '#e8a060' : '#35f0c8'); }); } for (const b of w.bells || []) if (b.hp > 0 && (w.t * 3 | 0) % 2) dot(b, 6, '#ffd070'); }   // the worm is the blue-green chain, the bell blinks
  const known = new Map(), say = (t) => { if (typeof t !== 'string') return t; let o = known.get(t); if (o === undefined) { o = t; for (const [a, b] of theme.words) o = o.replace(a, b); if (known.size > 900) known.clear(); known.set(t, o); } return o; };
  const over = (g, [x0, y0]) => { const h = x.head?.(); if (!h) return false; const m = g.getTransform(), z = innerWidth / g.canvas.width, X = (m.a * x0 + m.c * y0 + m.e) * z, Y = (m.b * x0 + m.d * y0 + m.f) * z; return X > h[0] - 20 && X < h[2] + 20 && Y > h[1] - 4 && Y < h[3] + 10; };   // no words over the head of a worm that strikes
  function words(g) {   // the shared page speaks of ships and planets: here it speaks of tanks and bases
    const fix = (n) => { if (n.nodeType === 3) { if (/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) return; const t = say(n.data); if (t !== n.data) n.data = t; } else for (const k of n.childNodes || []) fix(k); };
    new MutationObserver((l) => { for (const m of l) { if (m.type === 'characterData') fix(m.target); for (const n of m.addedNodes) fix(n); } }).observe(document.body, {childList: true, subtree: true, characterData: true}); fix(document.body);
    for (const k of ['fillText', 'strokeText', 'measureText']) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (t, ...a) { if (this === g && k !== 'measureText' && over(this, a)) return; return f.call(this, say(t), ...a); }; }   // on the shared kind, not on one canvas: the page puts its own writer on the canvas when the picture leans
  }
  function paint() {   // the page's own style sheets in this world's colours
    const walk = (l) => { for (const r of l) { if (r.style) for (const p of [...r.style]) { let v = r.style.getPropertyValue(p); const v0 = v; for (const [a, b] of theme.paint) v = v.replaceAll(a, b); if (v !== v0) r.style.setProperty(p, v, r.style.getPropertyPriority(p)); } if (r.cssRules) walk(r.cssRules); } };
    for (const s of document.styleSheets) try { walk(s.cssRules); } catch {} const e = document.createElement('style'); e.textContent = '#view,#gun,#gunhint{display:none!important} body #bell{position:fixed;z-index:6;right:8px;top:236px;width:104px;height:56px;min-width:0;padding:0;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;font-size:13px;line-height:15px;letter-spacing:.04em;touch-action:none;color:#24120a} #bell img{height:26px;width:26px;object-fit:contain;margin:-4px 0 0} #bell.wait{filter:brightness(.62) saturate(.6)} body:not(.playing3) #bell,body.hq #bell,body:has(#menu[style*="flex"]) #bell{display:none} #base .fly img,#vitals .meter::before,#laser,#fire,#build,#retreat{filter:none!important} .nudge{animation:nudge .8s ease-in-out infinite!important} @keyframes nudge{50%{scale:1.18}}' + ['buildcan', 'retreatflash', 'tutpoint', 'rent', 'firstbuy', 'coach'].map((n) => `@keyframes ${n}{50%{transform:scale(${n === 'rent' || n === 'firstbuy' ? 1.03 : 1.1})}}`).join(''); document.head.append(e);   // these pulse by size only: a glow filter makes the browser stop for a fifth of a second the first time
  }
  // a browser builds its own drawing programs the first time a kind of thing is drawn, and that costs a fifth of a second: each kind is drawn once behind the title, a few dots wide
  function prime() {
    const box = document.createElement('div'), css = document.createElement('style'), cv = document.createElement('canvas'), t0 = performance.now(); cv.width = 640; cv.height = 240; cv.style.cssText = 'width:4px;height:4px'; box.style.cssText = 'position:fixed;left:0;bottom:0;z-index:2147483647;display:flex;pointer-events:none';
    css.textContent = '#prime i{width:4px;height:4px;background:#2a1710;border-radius:0}'; box.id = 'prime';
    box.innerHTML = '<i style="filter:brightness(.62) saturate(.6)"></i><i style="filter:brightness(.92)"></i><i style="opacity:.4;background:radial-gradient(ellipse at center,transparent 62%,rgba(255,60,40,.75) 100%)"></i><i style="box-shadow:0 0 6px #ff3b30"></i>'; box.append(css, cv); document.body.append(box);
    const hit = document.getElementById('hit'); hit.style.backgroundImage = 'radial-gradient(ellipse at center, transparent 62%, rgba(255,60,40, .75) 100%)'; hit.style.opacity = '.02'; setTimeout(() => { hit.style.opacity = '0'; }, 900);
    const c = cv.getContext('2d'), draw = () => { const k = (performance.now() - t0) / 1000; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 640, 240); c.textAlign = 'center'; c.lineJoin = 'round';
      for (const [n, px] of [[0, 14], [1, 18], [2, 24]]) for (const lean of [0, .12]) { c.setTransform(1, lean, -lean, 1, 0, 0); c.font = `800 ${px}px "Chakra Petch",system-ui`; c.lineWidth = px / 4; c.strokeStyle = '#120a20'; c.strokeText('HOME Crashpad 1', 170 + lean * 2000, 40 + n * 60); c.fillStyle = n ? '#fff3dc' : 'rgba(255,255,255,.6)'; c.fillText('HOME Crashpad 1', 170 + lean * 2000, 40 + n * 60); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = 3; c.strokeStyle = '#ff3b30'; c.beginPath(); c.arc(560, 60, 40, k, k + 4); c.stroke(); c.setLineDash([14, 10]); c.stroke(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.4; c.stroke(); c.setLineDash([]); c.globalCompositeOperation = 'source-over'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(520, 150); c.lineTo(550, 180); c.lineTo(600, 150); c.stroke(); c.globalAlpha = .5; c.fill(); c.globalAlpha = 1; if (k < 1.6) requestAnimationFrame(draw); else box.remove(); };
    draw();
  }
  const hides = (l, t, r, b) => { const h = x.head?.(); return !!h && h[0] < r && l < h[2] && h[1] < b && t < h[3]; };   // no name is written over the head of a worm that strikes
  return {first, prime, hides, radar, rumble, quake, sound, paint, control, news, hud, words, get yaw() { return yaw; }, set yaw(a) { yaw = a; }};
}
