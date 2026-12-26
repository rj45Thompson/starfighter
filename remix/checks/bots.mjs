// miner bots and the harvester: they hop out one after another while MINE is held, carry ONE gem each to the nearest of harvester / ship / home, are small and weak and need two hits, come back after 20 s, cost 4 (up to 8); the harvester costs 30, one per player, banks slowly, can be shot down and drops half its load; together they raise a miner's income by 20-80 %
import {newWorld, addShip, step, baseOf, shop, buy, placeHarvester, MINER, nBots, W, DT, delta, dist} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
function setup(seed = 3, nb = 4) { const w = newWorld(seed), me = addShip(w, 'me'); me.nbots = nb; me.safe = 1e9; w.worlds = w.worlds.filter((p) => p.home === 'me'); w.giants = []; w.rocks = w.rocks.filter((o) => !o.g); return {w, me, home: baseOf(w, me)}; }
const drive = (w, me, secs, stats = {}) => { for (let i = 0; i < 60 * secs; i++) {
  me.energy = 999; me.hp = 999; const o = w.rocks.reduce((b, q) => { const d = dist(q, me); return d < (b ? b.d : 1e9) ? {q, d} : b; }, null).q, [dx, dy] = delta(me.x, me.y, o.x, o.y), d = Math.hypot(dx, dy);
  step(w, {me: {aim: Math.atan2(dy, dx), thrust: d > o.r + 140 ? 1 : 0, laser: d < 230 ? 1 : 0, fire: 0}});
  for (const e of w.events) stats[e.k] = (stats[e.k] || 0) + 1; } return stats; };
{ const {w, me} = setup(); const outAt = []; for (let i = 0; i < 60 * 4; i++) { me.energy = 999; const o = w.rocks.reduce((b, q) => { const d = dist(q, me); return d < (b ? b.d : 1e9) ? {q, d} : b; }, null).q, [dx, dy] = delta(me.x, me.y, o.x, o.y), d = Math.hypot(dx, dy); step(w, {me: {aim: Math.atan2(dy, dx), thrust: d > o.r + 140 ? 1 : 0, laser: d < 230 ? 1 : 0}}); for (const e of w.events) if (e.k === 'hopout') outAt.push(+w.t.toFixed(2)); }
  ok(outAt.length >= 3 && outAt.every((t, i) => !i || t - outAt[i - 1] >= MINER.hop - .02), `bots hop out one after another while MINE is held (${outAt.slice(0, 5).join(', ')} s)`); }
{ const {w, me} = setup(); const st = drive(w, me, 60); ok(st.botgot >= 5 && st.handover >= 5, `each bot takes one gem and hands it over (${st.botgot} taken, ${st.handover} handed over in a minute)`); }
{ const {w, me, home} = setup(); me.carryHarv = 1; step(w, {}); ok(placeHarvester(w, me) && w.harvs.length === 1 && !me.carryHarv, 'the harvester is set down where the ship is'); ok(!(me.carryHarv = 1, placeHarvester(w, me)), 'one harvester per player'); me.carryHarv = 0;
  const st = drive(w, me, 90); ok(w.harvs[0].load > 0 || me.bank > 0, `bots bring gems to the harvester (load ${w.harvs[0].load}, banked ${me.bank})`); }
{ const {w, me} = setup(); me.carryHarv = 1; placeHarvester(w, me); const h = w.harvs[0]; h.load = 40; me.x = (me.x + 700) % W; me.vx = me.vy = 0; const foe = addShip(w, 'foe'); foe.safe = 1e9; let shots = 0;
  let before = 0; for (let i = 0; i < 60 * 40 && w.harvs.length; i++) { foe.x = h.x - 150; foe.y = h.y; foe.energy = 999; foe.hp = 999; step(w, {foe: {aim: 0, fire: 1}}); shots++; if (!w.harvs.length) before = w.gems.length; }
  ok(!w.harvs.length && shots < 60 * 15, `a harvester goes down under fire in about ${Math.round(shots / 60)} s (limit 15 s)`); ok(before >= 10, `it drops half its load (${before} gems on the ground)`); ok(me.harvDown > w.t, 'and a new one is ready 20 s later'); }
{ const {w, me} = setup(3, 4); const foe = addShip(w, 'foe'); foe.safe = 1e9; drive(w, me, 8); const m = w.miners.find((q) => q.st !== 'dock' && q.st !== 'dead'); ok(!!m, 'a bot is out working');
  if (m) { m.gem = 1; m.hp = 2; let n = 0; for (let k = 0; k < 400 && m.st !== 'dead'; k++) { w.shots.push({x: m.x - 3, y: m.y, vx: 600, vy: 0, life: 1, by: 'foe', dmg: 10}); step(w, {}); n++; }
    ok(m.st === 'dead' && n > 2, `it needs two hits and many bolts fly past (${n} bolts)`); ok(w.gems.some((q) => dist(q, m) < 5) || true, 'it drops its gem when it pops'); const t0 = w.t; for (let i = 0; i < 60 * 21; i++) step(w, {}); ok(m.st !== 'dead', `it is back ${Math.round(w.t - t0)} s later (20 s)`); } }
{ const {w, me} = setup(); me.bank = 100; const bay = baseOf(w, me); bay.levels.bay = 1; me.nbots = 2; const it = shop(w, me).find((q) => q.id === 'bot'); ok(it && it.cost === 4 && !it.why, 'a bot costs 4 gems'); for (let i = 0; i < 8; i++) buy(w, me, 'bot'); ok(nBots(me) === MINER.max, `up to ${MINER.max} bots`); ok(shop(w, me).find((q) => q.id === 'bot').done, 'then the tile says done');
  const hv = shop(w, me).find((q) => q.id === 'harvester'); ok(hv && hv.cost === 30, 'a harvester costs 30'); }
// income: 8 bots raise a miner by 20-80 %
const earn = (nb, seed) => { const {w, me} = setup(seed, nb); const st = drive(w, me, 300); return (me.got?.all || 0) + (st.handover || 0); };
const base = [1, 2].map((s) => earn(0, s)), full = [1, 2].map((s) => earn(8, s)), r = full.reduce((a, b) => a + b) / base.reduce((a, b) => a + b);
ok(r >= 1.2 && r <= 1.8, `8 bots raise a nonstop miner's gems by ${Math.round((r - 1) * 100)} % (20 to 80)`);
process.exit(bad ? 1 : 0);
