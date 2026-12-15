// a new human player (slow reactions, shaky aim) in a match of four computer captains: how often they are wrecked, and how much they lose
// Measures the captains' own wreck rate on the same seeds (a guard: about 1 a minute against 0.6 for a captain; the rules' mercy lowers it only a little).
// What a wreck costs is checked directly: a first-mark ship keeps its upgrades, and captains leave a just-wrecked ship alone for a while.
// PACING_SEED=<n> starts at another seed; NOVICE=1 prints the numbers only.
import {newWorld, addShip, addBot, step, botInput, hurt, CLASSES, STATS, DT, maxed} from '../sim.js';
const first = +process.env.PACING_SEED || 1, N = 12, MAX = +process.env.MAX_PER_MIN || 1.2, RATIO = +process.env.NOVICE_RATIO || 2;
// a human: looks at the screen about 3 times a second, so a command stays 0.35 s; steering is off by up to ~0.25 rad (and wobbles); fires only when close to lined up; misses rocks that come up fast
function human(w, s, st) {
  if (w.t >= st.next) { st.cmd = botInput(w, s); st.next = w.t + .35; st.err = (Math.random() - .5); }
  const o = {...st.cmd}; o.turn = Math.max(-1, Math.min(1, (o.turn || 0) * 0.8 + st.err * .6)); if (o.fire && st.err > .3) o.fire = 0; if (process.env.PEACEFUL && s.calm > 4 && w.ships.some((q) => q !== s && q.hp > 0 && Math.hypot(q.x - s.x, q.y - s.y) < 420)) o.fire = 0; delete o.spend; delete o.evolve; delete o.build;
  return o;
}
let seedState = 1; Math.random = () => { seedState = (seedState * 1664525 + 1013904223) >>> 0; return seedState / 4294967296; };
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
{ // a first-mark ship keeps its upgrades through a wreck
  const w = newWorld(3), s = addShip(w, 'a'); w.rocks = []; w.refill = 1e9; s.safe = 0; Object.assign(s.stat, {shield: 2, energy: 2, speed: 1, turn: 0, damage: 0, fire: 2});
  hurt(w, s, 1e6); for (let i = 0; i < 5 / DT; i++) step(w, {a: {}});
  ok(s.hp > 0 && STATS.map((k) => s.stat[k]).join() === '2,2,1,0,0,2', 'a Cinder keeps its upgrade levels through a wreck: ' + STATS.map((k) => s.stat[k]).join());
}
{ // a captain does not open fire on a ship that was just wrecked (but does on one that was not)
  const shot = (just) => { const w = newWorld(3), a = addShip(w, 'bot1'); a.bot = true; const t = addShip(w, 'me'); w.rocks = []; w.gems = []; w.worlds = []; w.t = 100; a.x = 1000; a.y = 1000; a.a = 0; t.x = 1150; t.y = 1000; t.safe = 0; if (just) t.wrecked = w.t - 5; return botInput(w, a).fire || 0; };
  ok(shot(false) === 1 && shot(true) === 0, `captains hold fire on a just-wrecked ship (${shot(true)}) and not on another (${shot(false)})`);
}
const rows = [];
for (let k = 0; k < N; k++) {
  const w = newWorld(first + k), me = addShip(w, 'me'); me.bot = false; me.name = 'You'; while (w.ships.length < 5) addBot(w);
  const st = {cmd: {}, next: 0, err: 0}; let rock = 0, top = 1, lostPts = 0, alive = 0, tiersLost = 0, prev = 0, lastDeaths = 0, lastTier = 1;
  while (!w.winner) {
    const inputs = {me: human(w, me, st)};
    // the player's menu taps: spend points and refit as soon as offered (the tutorial does it)
    const b = botInput(w, me); if (b.spend) inputs.me.spend = b.spend; if (maxed(me) && CLASSES[me.cls].next.length) inputs.me.evolve = CLASSES[me.cls].next[0];
    const tier = CLASSES[me.cls].tier; top = Math.max(top, tier); const before = me.bar + me.points * 10; if (me.deaths > lastDeaths) { tiersLost += lastTier - 1; lastDeaths = me.deaths; }
    if (!me.down) lastTier = tier;
    step(w, inputs); if (me.deaths > lastDeaths) { lostPts += before; if (!me.lastBy) rock++; } if (me.hp > 0 && !me.down) alive += DT;
  }
  const caps = w.ships.filter((s) => s.bot && s.id !== 'me'), cmin = w.t / 60;
  rows.push({min: w.t / 60, me: me.deaths, rock, cap2: caps.filter((c) => CLASSES[c.cls].tier > 1).length, tiers: tiersLost, top, lost: lostPts, cap: caps.reduce((n, s) => n + s.deaths, 0) / caps.length, why: w.why});
}
const sum = (f) => rows.reduce((n, r) => n + f(r), 0), mins = sum((r) => r.min);
const rocksN = rows.reduce((n, r) => n + r.rock, 0), allN = rows.reduce((n, r) => n + r.me, 0); console.log(`${rocksN} of ${allN} novice wrecks were on rocks; captains reach mark 2+: ${rows.reduce((n, r) => n + r.cap2, 0)} of ${rows.length * 4}`);
console.log('top tiers', rows.map((r) => r.top).join(''), 'wrecks', rows.map((r) => r.me).join(','));
const meRate = sum((r) => r.me) / mins, capRate = sum((r) => r.cap) / mins, tiersPer = sum((r) => r.tiers) / Math.max(1, sum((r) => r.me));
console.log(`matches ${N} from seed ${first}, ${mins.toFixed(0)} min: novice ${meRate.toFixed(2)} wrecks/min, captains ${capRate.toFixed(2)} wrecks/min each, tiers lost per wreck ${tiersPer.toFixed(2)}`);
ok(meRate <= MAX, `novice wrecks ${meRate.toFixed(2)} a minute (limit ${MAX})`);
ok(meRate <= capRate * RATIO, `novice wrecks ${(meRate / capRate).toFixed(2)}x as often as a captain (limit ${RATIO}x)`);
process.exit(!bad || process.env.NOVICE ? 0 : 1);
