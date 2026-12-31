// The grader's hands: loaded ONLY with ?test=1 in a solo match (index.html), never otherwise. It moves the thumb stick and presses the buttons with
// pointer events, the way a finger does: nothing here writes the ship's controls. A button that is covered or hidden cannot be pressed (hold and tap return false).
//   ?test=1&minute=12 (or 6): starts from a real match of a scripted beginner at that minute: bay, tower and upgrades bought, the shipyard still to buy
//   __astro.aimNearest(kind, {fly: 0})  kind: rock, gem, drone, ship, home, repo; steers the nose at it until told otherwise; fly: also keep that many units away. null lets go
//   __astro.hold(button, on)            button: fire, mine, build, home, pause, resume, more, back, retreat, gunner, or tile:<id> in the shop
//   __astro.tap(button)                 press and let go
//   __astro.tiles()                   what the shop sells: [{id, name, price, affordable, why, done}]; buy by touch: tap('build'), tap('tile:' + id), tap('back'). affordable: a tap buys it now
//   __astro.give(credits)               gems into the bank
//   __astro.state()                     what is on the screen and in the world, as plain data
export const BUTTONS = {fire: '#fire', mine: '#laser', build: '#build', home: '#build', pause: '#pauseq', resume: '#resume', more: '#tray', back: '#basedone', retreat: '#retreat', gunner: '#gun'};
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function install({game, S, doc = document, win = window, canvas = doc.getElementById('c')}) {
  const down = new Map(); let next = 900, want = null, stick = null, live = false;
  const send = (el, type, id, x, y) => el.dispatchEvent(new win.PointerEvent(type, {bubbles: true, cancelable: true, composed: true, pointerId: id, pointerType: 'touch', isPrimary: false, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y}));
  const at = (name) => {
    if (name.startsWith('tile:') && game.hq?.open && !doc.querySelector(`#base .tile[data-id="${name.slice(5)}"]`)) doc.querySelector('#base .tab:not(.on)')?.click();   // it is in the other tab
    const el = doc.querySelector(name.startsWith('tile:') ? `#base .tile[data-id="${name.slice(5)}"]` : BUTTONS[name] || '#none'); if (!el) return null;
    if (name.startsWith('tile:')) el.scrollIntoView?.({block: 'center'});   // a finger would scroll the list to it
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = r.width ? doc.elementFromPoint(x, y) : null;
    return top && (top === el || el.contains(top)) ? {el: top, x, y} : null;
  };
  const near = (kind) => {
    const w = game.w, me = game.me; if (!w || !me) return null;
    const list = {rock: w.rocks, gem: w.gems, drone: w.scraps || [], ship: w.ships.filter((s) => s !== me && s.hp > 0), home: w.worlds.filter((p) => p.owner === me.id), repo: w.drones.filter((d) => d.repo)}[kind]; if (!list) return null;
    let best = null; for (const o of list) { const [dx, dy] = S.delta(me.x, me.y, o.x, o.y), d = Math.hypot(dx, dy) - (o.r || 0); if (!best || d < best.d) best = {id: o.id ?? null, dx, dy, d, vx: o.vx || 0, vy: o.vy || 0, hp: o.hp ?? null}; }
    return best;
  };
  // where the stick has to lean: straight at it, or toward the speed that brings the ship to the wanted distance
  const lean = (t, fly) => {
    const me = game.me, cam3 = doc.body.classList.contains('cam3'), L = Math.hypot(t.dx, t.dy) || 1; let aim = Math.atan2(t.dy, t.dx), push = 0;
    if (want.kind === 'drone' || want.kind === 'ship' || want.kind === 'repo') { const time = L / 520; aim = Math.atan2(t.dy + (t.vy - me.vy) * time, t.dx + (t.vx - me.vx) * time); }   // a little ahead of what moves
    if (fly != null) { const v = Math.max(-60, Math.min(170, (t.d - fly) * 1.2)), ax = t.dx / L * v - me.vx, ay = t.dy / L * v - me.vy; if (Math.hypot(ax, ay) > (t.d < fly + 60 ? 90 : 25)) { aim = Math.atan2(ay, ax); push = Math.abs(wrapA(aim - me.a)) < 1 ? 1 : 0; } }
    if (cam3) return [Math.max(-1, Math.min(1, wrapA(aim - me.a) * 1.6)), push ? -.8 : 0];
    return [Math.cos(aim) * (push ? 1 : .4), Math.sin(aim) * (push ? 1 : .4)];
  };
  const let0 = () => { if (stick) { send(canvas, 'pointerup', stick.id, stick.x, stick.y); stick = null; } };
  const tick = () => {
    if (!want) { live = false; return let0(); }
    win.requestAnimationFrame(tick); const t = near(want.kind); if (!t || game.hq?.open) return let0();
    if (!stick) { stick = {id: ++next, x: Math.min(95, win.innerWidth * .24), y: win.innerHeight - 100}; stick.x0 = stick.x; stick.y0 = stick.y; send(canvas, 'pointerdown', stick.id, stick.x, stick.y); }
    const [x, y] = lean(t, want.fly); stick.x = stick.x0 + x * 50; stick.y = stick.y0 + y * 50; send(canvas, 'pointermove', stick.id, stick.x, stick.y);
  };
  const api = {
    aimNearest(kind, {fly = null} = {}) { want = kind ? {kind, fly} : null; if (want && !live) { live = true; tick(); } else if (!want) let0(); return kind ? near(kind) : null; },
    hold(name, on = true) {
      if (on) { if (down.has(name)) return true; const p = at(name); if (!p) return false; p.id = ++next; down.set(name, p); send(p.el, 'pointerdown', p.id, p.x, p.y); return true; }
      const p = down.get(name); if (!p) return false; down.delete(name); send(p.el, 'pointerup', p.id, p.x, p.y);
      if (at(name)?.el === p.el) p.el.dispatchEvent(new win.MouseEvent('click', {bubbles: true, cancelable: true, clientX: p.x, clientY: p.y})); return true;   // a finger that comes up on the same thing is also a click
    },
    tap(name) { return api.hold(name, true) && api.hold(name, false); },
    tiles() { return S.shop(game.w, game.me).map((i) => ({id: i.id, name: i.name, price: i.cost, affordable: !i.why && !i.done, why: i.why || null, done: !!i.done})); },
    give(credits) { const n = Math.max(0, Math.floor(+credits || 0)); game.me.bank = (game.me.bank || 0) + n; return game.me.bank; },
    state() {
      const w = game.w, me = game.me, home = w.worlds.find((p) => p.home === me.id && p.owner === me.id) || w.worlds.find((p) => p.owner === me.id), text = (id) => { const e = doc.getElementById(id); return e && e.offsetWidth && win.getComputedStyle(e).visibility !== 'hidden' ? e.textContent.trim() : ''; }, dr = near('drone');
      return {t: w.t, hp: me.hp, shield: me.shield, energy: me.energy, x: me.x, y: me.y, vx: me.vx, vy: me.vy, a: me.a, cls: me.cls, stat: {...me.stat}, cargo: me.bar, bank: me.bank || 0, broke: me.broke || 0, kills: me.kills, deaths: me.deaths || 0, out: !!me.out, winner: w.winner || null,
        beam: me.beam ? {on: true, hit: !!me.beam.hit} : {on: false, hit: false}, levels: {...home?.levels}, worlds: w.worlds.filter((p) => p.owner === me.id).length,
        bots: w.miners.filter((m) => m.by === me.id).map((m) => m.st), harvesters: w.harvs.filter((h) => h.by === me.id).length,
        drone: dr && {d: dr.d, hp: dr.hp}, droneDone: !!me.scrapDone, droneLost: !!me.scrapLost, rent: w.rent ? {in: w.rent.in, live: w.rent.live, n: w.rent.n} : null,
        shop: !!game.hq?.open, tiles: [...doc.querySelectorAll('#base .tile')].map((e) => e.dataset.id), mission: text('adv'), alert: text('alert'), note: text('note'), held: [...down.keys()], stick: stick ? [stick.x - stick.x0, stick.y - stick.y0] : null};
    },
  };
  win.__astro = api; return api;
}
