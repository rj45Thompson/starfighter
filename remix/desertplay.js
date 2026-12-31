// Driving, aiming and the few extra signs of the desert world (themes.js). The stick or WASD drives where you push it on the screen; the turret is its own thing: the mouse points it, on a phone it finds the ore itself.
export function make(x) {
  const {S, W, H, theme} = x, ang = (a) => S.wrap(a + Math.PI, 2 * Math.PI) - Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), said = {};
  let yaw = null, mark = null, drag = null;
  function target(w, me) {   // what the turret looks at by itself: ore and enemies ahead of the camera, sticking to what it has
    let best = null, bs = 1e9; const look = (o, r, plus) => { const [dx, dy] = S.delta(me.x, me.y, o.x, o.y), d = Math.hypot(dx, dy) - r; if (d > 245) return; const off = Math.abs(ang(Math.atan2(dy, dx) - yaw)); if (off > (d < 70 ? 1.9 : 1.05)) return; const s = d + off * 110 - plus - (o === mark ? 45 : 0); if (s < bs) { bs = s; best = o; } };
    for (const o of w.rocks) if (!o.spire && !S.shelled(w, o)) look(o, o.r, o.worm ? 90 : 0); for (const o of w.scraps || []) look(o, 12, 120); for (const o of w.drones) if (o.repo) look(o, 12, 120);
    return mark = best;
  }
  function control(w, me, i, dt) {   // i: {keys, stick, mouse, fire, laser}
    yaw ??= me.a; const k = i.keys, key = (a, b) => (k[a] || k[b] ? 1 : 0); let f = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'), s = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    if (i.stick) { f = -i.stick.y; s = i.stick.x; if (Math.hypot(f, s) < .15) f = s = 0; } const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
    const free = i.mouse && !i.touch, edge = free ? (i.mouse.x / innerWidth - .5) * 2 : 0; yaw = ang(yaw + (s * 1.15 + Math.sign(edge) * Math.max(0, Math.abs(edge) - .5) * 2.6) * dt);   // the picture comes round when you drive sideways, or point at its edge
    const big = (w.worms || []).find((q) => q.st === 'up' || q.st === 'rise'), to = big && (mark?.worm ? mark : big.parts[2]); if (to && !s && !drag && !edge && S.dist(me, to) < 480) { const [dx, dy] = S.delta(me.x, me.y, to.x, to.y), off = ang(Math.atan2(dy, dx) - yaw); if (Math.abs(off) > .12) yaw = ang(yaw + clamp(off * 1.4, -1.1, 1.1) * dt); }   // hands off the wheel, the picture finds the worm
    const c = Math.cos(yaw), q = Math.sin(yaw), t = target(w, me); let aim = t ? Math.atan2(...S.delta(me.x, me.y, t.x, t.y).reverse()) : yaw;
    if (free) { const p = x.ground(i.mouse.x, i.mouse.y); if (p) aim = Math.atan2(p[1], p[0]); }
    return {drive: {x: c * f - q * s, y: q * f + c * s}, look: yaw, aim, fire: k.Space || i.fire || free && i.mouse.left ? 1 : 0, laser: k.KeyE || k.ShiftLeft || k.ShiftRight || i.laser || free && i.mouse.right ? 1 : 0};
  }
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !drag && e.clientX > innerWidth / 2 && e.target.id === 'c') drag = {id: e.pointerId, x: e.clientX}; });   // the right thumb on open sand turns the picture
  addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id && yaw !== null) { yaw = ang(yaw + (e.clientX - drag.x) * .0075); drag.x = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (drag && e.pointerId === drag.id) drag = null; });
  const tell = (k, w, again = 40) => { if (said[k] !== undefined && w.t - said[k] < again) return null; said[k] = w.t; const n = theme.news[k]; return n && {text: n[0], until: w.t + n[1]}; };
  function news(e, w) { if (e.k === 'wormcome') return e.big ? tell('loud', w, 5) : tell('wormcome', w, 20); if (e.k === 'wormtell') { const t = w.tells.at(-1); return t && (t.k === 'slam' || t.k === 'mine') ? tell(t.k, w) : null; } return theme.news[e.k] ? tell(e.k, w) : null; }
  function hud(g, P, w, me, vw, vh, font) {
    const p = P(me.x, me.y, -14); if (p.front && w.noise > .22 && me.hp > 0) {   // how loud you are: full wakes a big one
      const bw = 74, x0 = Math.round(p.x - bw / 2), y0 = Math.round(Math.min(p.y + 26, vh - 40)); g.fillStyle = 'rgba(20,10,8,.72)'; g.fillRect(x0 - 2, y0 - 2, bw + 4, 9); const n = 12; for (let i = 0; i < n; i++) if (i / n < w.noise) { g.fillStyle = i > 8 ? '#ff4a22' : i > 5 ? '#ffc040' : '#e8d8b0'; g.fillRect(x0 + i * bw / n + 1, y0, bw / n - 2, 5); }
      g.font = font(11); g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,10,8,.85)'; g.strokeText('NOISE', p.x, y0 + 18); g.fillStyle = w.noise > .75 ? '#ff7a50' : '#f0e0c0'; g.fillText('NOISE', p.x, y0 + 18);
    }
    for (const q of w.worms || []) {   // where the worm is when it is out of the picture
      if (q.st === 'gone') continue; const h = q.parts[0], z = P(h.x, h.y, 20); if (z.front && z.x > 20 && z.x < vw - 20 && z.y > 0 && z.y < vh) continue; const [dx, dy] = S.delta(me.x, me.y, h.x, h.y), a = ang(Math.atan2(dy, dx) - yaw), R = Math.min(vw, vh) * .30, X = vw / 2 + Math.sin(a) * Math.min(R * 1.5, vw / 2 - 60), Y = vh * .52 - Math.cos(a) * R * .8;
      g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = q.st === 'travel' ? '#ffb060' : '#35f0c8'; g.strokeStyle = 'rgba(20,10,8,.85)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-11 + i * 2, i * 9); g.lineTo(0, i * 9 - 9 + i * 2); g.lineTo(11 - i * 2, i * 9); g.lineTo(0, i * 9 - 4 + i * 2); g.closePath(); g.stroke(); g.fill(); } g.restore();
    }
  }
  const say = (t) => { if (typeof t !== 'string') return t; for (const [a, b] of theme.words) t = t.replace(a, b); return t; };
  function words(g) {   // the shared page speaks of ships and planets: here it speaks of tanks and bases
    const fix = (n) => { if (n.nodeType === 3) { if (/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) return; const t = say(n.data); if (t !== n.data) n.data = t; } else for (const k of n.childNodes || []) fix(k); };
    new MutationObserver((l) => { for (const m of l) { if (m.type === 'characterData') fix(m.target); for (const n of m.addedNodes) fix(n); } }).observe(document.body, {childList: true, subtree: true, characterData: true}); fix(document.body);
    for (const k of ['fillText', 'strokeText', 'measureText']) { const f = CanvasRenderingContext2D.prototype[k]; g[k] = function (t, ...a) { return f.call(this, say(t), ...a); }; }
  }
  function paint() {   // the page's own style sheets in this world's colours
    const walk = (l) => { for (const r of l) { if (r.style) for (const p of [...r.style]) { let v = r.style.getPropertyValue(p); const v0 = v; for (const [a, b] of theme.paint) v = v.replaceAll(a, b); if (v !== v0) r.style.setProperty(p, v, r.style.getPropertyPriority(p)); } if (r.cssRules) walk(r.cssRules); } };
    for (const s of document.styleSheets) try { walk(s.cssRules); } catch {} const e = document.createElement('style'); e.textContent = '#view,#gun,#gunhint{display:none!important}'; document.head.append(e);
  }
  return {paint, control, news, hud, words, get yaw() { return yaw; }, set yaw(a) { yaw = a; }};
}
