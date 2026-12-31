// A player for whole solo matches: it looks at the world and says what a thumb would do. The same head flies in the rules alone (node tools/pilot.mjs) and on a phone page by touch (tools/touch-match.mjs).
// style: 'win' builds, upgrades and takes worlds; 'calm' does the same but never takes a world (a rival should win); 'slow' only takes worlds from a rival who counts down, until minute 25 (a long match)
// usage: node tools/pilot.mjs [win|calm|slow] [matches] [first seed] [folder of sim.js]     statistics; LOG=1 prints the play log's story of each
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LIST = ['bay', 'up:energy', 'up:damage', 'tower', 'yard', 'planet', 'SHIP', 'up:shield', 'up:speed', 'up:damage', 'up:energy', 'up:fire', 'up:turn'];
export function make(S, style = 'win', rnd = Math.random) {
  const bought = new Set(), st = {bought, next: 0, plan: {}, mine: null, job: '', buyAt: -9};
  const wish = (w, me) => {   // the next thing to buy: the order above, then every upgrade, then the planet and the next hull again
    const items = S.shop(w, me); if (items.some((i) => i.id === 'bay' && !i.done)) bought.clear();   /* home was lost: all over again */ const get = (id) => items.find((i) => i.id === id && !i.done), hull = items.find((i) => i.id.startsWith('ship:'));
    for (const id of LIST) { const it = id === 'SHIP' ? hull : get(id); if (it && (!it.why || /more gems/.test(it.why)) && !(LIST.indexOf(id) < 6 && (id.startsWith('up:') ? it.level > 0 : bought.has(id)))) return it; }
    return get('planet') || null;
  };
  const go = (w, me, o, stop, top = 250) => {   // fly there and stop: the wanted speed falls with the distance, rocks and foreign towers in the way are flown round
    const [dx, dy] = S.delta(me.x, me.y, o.x, o.y), d = Math.hypot(dx, dy); let head = Math.atan2(dy, dx); const v = Math.max(0, Math.min(top, (d - stop) * .75));
    for (const r of w.rocks) { if (r === o) continue; const [rx, ry] = S.delta(me.x, me.y, r.x, r.y), q = Math.hypot(rx, ry), need = r.r + 34; if (q > need + 170 || q > d) continue; const off = wrapA(head - Math.atan2(ry, rx)), half = Math.asin(Math.min(1, need / Math.max(q, 1))); if (Math.abs(off) < half) head = Math.atan2(ry, rx) + (off < 0 ? -half : half); }
    const ax = Math.cos(head) * v - me.vx, ay = Math.sin(head) * v - me.vy; if (Math.hypot(ax, ay) < 26) return {aim: head, thrust: 0, d}; const aim = Math.atan2(ay, ax); return {aim, thrust: Math.abs(wrapA(aim - me.a)) < .7 ? 1 : 0, d};
  };
  const shoot = (w, me, f, keep) => { const [dx, dy] = S.delta(me.x, me.y, f.x, f.y), d = Math.hypot(dx, dy), t = d / S.CLASSES[me.cls].guns[0][3], aim = Math.atan2(dy + ((f.vy || 0) - me.vy) * t, dx + ((f.vx || 0) - me.vx) * t); if (d > keep) { const g = go(w, me, f, keep); if (d > 420) return g; } return {aim, thrust: d > keep && Math.hypot(me.vx, me.vy) < 220 && Math.abs(wrapA(aim - me.a)) < .5 ? 1 : 0, fire: Math.abs(wrapA(aim - me.a)) < .2 && d < 420 ? 1 : 0, d}; };
  function think(w, me) {
    const h = S.homeOf(w, me) || w.worlds.find((p) => p.owner === me.id), m = S.stats(me), life = (me.hp + me.shield) / (m.hullMax + m.shieldMax), near = (l, far, ok = () => true) => { let b = null, bd = far; for (const o of l) if (ok(o)) { const d = S.dist(me, o); if (d < bd) { bd = d; b = o; } } return b; };
    if (!h) { const q = S.wayBack(w, me); if (q && q.short <= 0) { st.job = 'win a world back'; return go(w, me, q.p, 4); } }
    else {
      if (life < .3) st.flee = w.t + 9; if (st.flee > w.t) { st.job = 'flee'; return go(w, me, h, 20, 300); }
      const scrap = w.scraps.find((d) => d.for === me.id); if (scrap && S.dist(scrap, me) < 500) { st.job = 'drone'; return shoot(w, me, scrap, 200); }
      const repo = w.rent?.live && near(w.drones.filter((d) => d.repo && d.hp > 0), 900); if (w.rent?.live || w.rent?.at && w.rent.in < 6) { st.job = 'rent day'; return repo && S.dist(repo, h) < 700 ? shoot(w, me, repo, 160) : go(w, me, h, h.r + 20); }
      const foe = near(w.ships, 400, (s) => s !== me && s.hp > 0 && !(s.safe > 0) && me.lastBy === s.id && me.calm < 5); if (foe) { st.job = 'fight'; return shoot(w, me, foe, 200); }
      const it = wish(w, me), purse = (me.bank || 0) + me.bar, home = S.dist(h, me) < h.r + 60;
      if (me.bar && S.dist(h, me) < h.r + 150 && !st.carry) { st.job = 'bring gems home'; return go(w, me, h, 4, 170); }
      if (it && home && it.cost <= S.purse(w, me) && w.t > st.buyAt + 1) { st.buyAt = w.t; st.job = 'buy ' + it.id; return {...go(w, me, h, 6), buy: it.id}; }
      const late = style === 'slow' ? w.t > 1500 || w.lead && w.lead.id !== me.id : style === 'win', strong = S.power(me) >= 24, mine = w.worlds.filter((p) => p.owner === me.id && !p.home).length;
      const worlds = late && strong && !(w.lead?.id === me.id && mine > 4) ? w.worlds.filter((p) => p.owner !== me.id && !p.home).sort((a, b) => (a.owner ? 700 : 0) + (a.owner && a.owner === w.lead?.id ? -900 : 0) + S.dist(me, a) - ((b.owner ? 700 : 0) + (b.owner && b.owner === w.lead?.id ? -900 : 0) + S.dist(me, b))) : [], tw = worlds[0];
      if (tw) { const cost = S.need(w, me, tw) - (tw.claim[me.id] || 0) + 4; st.carry = 1; if (me.bar >= cost || me.at === tw.id && me.bar) { st.job = `take ${tw.name}`; return go(w, me, tw, 3, 230); } } else st.carry = 0;
      if (!tw && it && purse >= it.cost && it.cost > (me.bank || 0) * 0) { st.job = `home for ${it.id}`; return go(w, me, h, 4, 230); }
      if (!tw && me.bar >= 70) { st.job = 'home, full'; return go(w, me, h, 4, 230); }
    }
    st.job = 'mine'; const gem = near(w.gems, 260); if (gem && !(me.beam?.hit)) return {...go(w, me, gem, 0, 190), laser: 0};
    if (!st.mine || !w.rocks.includes(st.mine) || S.dist(st.mine, me) > 700) st.mine = near(w.rocks, 3000, (o) => o.r >= 13 && !S.shelled(w, o) && !w.worlds.some((p) => p.owner && p.owner !== me.id && S.dist(p, o) < 330)) || w.rocks[0];
    const o = st.mine; if (!o) return {}; const d = S.dist(o, me) - o.r; if (d > 190) return go(w, me, o, o.r + 120); const [dx, dy] = S.delta(me.x, me.y, o.x, o.y), aim = Math.atan2(dy, dx); if (Math.hypot(me.vx - (o.vx || 0), me.vy - (o.vy || 0)) > 60) return {aim: Math.atan2((o.vy || 0) - me.vy, (o.vx || 0) - me.vx), thrust: 1}; return {aim, laser: Math.abs(wrapA(aim - me.a)) < .3 && me.energy > 8 ? 1 : 0, fire: me.energy > 70 && Math.abs(wrapA(aim - me.a)) < .12 ? 1 : 0};
  }
  return {st, look(w, me) { if (w.t >= st.next || w.t < st.next - 1) { st.next = w.t + .15; st.err = (rnd() - .5) * .16; st.plan = me.hp > 0 && !me.out ? think(w, me) : {}; } const p = st.plan, turn = p.aim == null ? 0 : wrapA(p.aim + st.err - me.a); return {turn: Math.max(-1, Math.min(1, turn * 2.2)), thrust: p.thrust || 0, fire: p.fire || 0, laser: p.laser || 0, buy: p.buy || null, job: st.job}; }};
}
if (typeof process !== 'undefined' && process.argv?.[1]?.replace(/\\/g, '/').endsWith('tools/pilot.mjs')) {
  const {pathToFileURL} = await import('node:url'), path = await import('node:path'), dir = process.argv[5], S = await import(dir ? pathToFileURL(path.resolve(dir, 'sim.js')).href : '../sim.js'), {createPlayLog} = await import('../playlog.js'), {story} = await import('./readlog.mjs');
  const style = process.argv[2] || 'win', N = +process.argv[3] || 4, first = +process.argv[4] || 1, all = []; let r0 = 7; const rnd = () => (r0 = (r0 * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let seed = first; seed < first + N; seed++) {
    const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; const me = S.addShip(w, 'me'); S.addBot(w); S.addBot(w); const log = createPlayLog({S}), p = make(S, style, rnd), r = {seed, mark2: 0, mark3: 0, full: 0, hitFull: 0, tFull: 0, wrecksFull: 0, worlds: 0}; log.begin(`pilot ${style} seed ${seed}`, w, me); let deaths = 0;
    while (!w.winner && !me.out && w.t < 40 * 60) {
      if (w.t > 240) me.done8 = 1; const i = p.look(w, me), was = me.hp + me.shield; if (i.buy) { const it = S.shop(w, me).find((q) => q.id === i.buy), ok = S.buy(w, me, i.buy); log.bought(i.buy, ok, it?.why, it?.cost, S.purse(w, me), log.where(w, me)); p.st.plan.buy = null; if (ok) p.st.bought.add(i.buy); }
      S.step(w, {me: i}); log.step(w, me, i); const t = S.CLASSES[me.cls].tier; if (t > 1) r.mark2 ||= w.t; if (t > 2) r.mark3 ||= w.t; if (t > 2 && S.power(me) >= 42) { r.full ||= w.t; r.tFull += S.DT; if (me.hp + me.shield < was) r.hitFull += was - me.hp - me.shield; if (me.deaths > deaths) r.wrecksFull++; } deaths = me.deaths; r.worlds = Math.max(r.worlds, w.worlds.filter((q) => q.owner === 'me' && !q.home).length);
    }
    r.end = w.t; r.won = w.winner === 'me' ? 'WIN' : me.out ? 'OUT' : w.winner ? 'rival' : 'none'; r.deaths = me.deaths; r.perMin = r.tFull ? r.hitFull / r.tFull * 60 : 0; r.warn = log.lines.filter((l) => /WARNING/.test(l)).length; all.push(r); console.log(JSON.stringify(r, (_, v) => typeof v === 'number' ? Math.round(v) : v)); if (process.env.LOG) console.log(story(log.text()));
  }
}
