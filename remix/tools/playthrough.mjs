// a scripted new player (not the perfect bot: slow reactions, shaky aim) played through a whole match; prints when the milestones happen.
// usage: node tools/playthrough.mjs [solo|join] [matches] [firstSeed]    (join: the player enters a shared arena at 5 minutes)
import {newWorld, addShip, addBot, step, botInput, settler, homeOf, CLASSES, DT, maxed, STATS, delta} from '../sim.js';
export function human(w, s, st) {
  if (w.t >= st.next) { st.cmd = botInput(w, s); st.next = w.t + .2; st.err = (st.rng() - .5) * .6; }
  const o = {...st.cmd}; o.turn = Math.max(-1, Math.min(1, (o.turn || 0) * 0.9 + st.err * .5)); if (o.fire && st.err > .3) o.fire = 0;
  if (o.fire && w.ships.some((q) => q !== s && q.hp > 0 && Math.hypot(q.x - s.x, q.y - s.y) < 330)) o.fire = 0; // a peaceful miner: shoots rocks, not captains
  const sc = (w.scraps || []).find((d) => d.for === s.id);
  if (sc && w.t - sc.t0 > 3.5) { const [dx, dy] = delta(s.x, s.y, sc.x, sc.y); o.aim = Math.atan2(dy, dx) + st.err * .5; o.fire = 1; o.thrust = 0; o.laser = 0; }   // the newcomer sees the drone and the hint, and shoots back
  return o;
}
export function play(mode, seed, rng, builder = false) {
  const w = newWorld(seed); w.gentle = mode === 'solo'; while (w.ships.length < (mode === 'solo' ? 2 : 4)) addBot(w);
  let me = null; const st = {cmd: {}, next: 0, err: 0, rng}; const r = {seed, deaths: 0};
  const joinAt = mode === 'join' ? 200 : 0;
  while (!w.winner && w.t < 1200) {
    if (!me && w.t >= joinAt) { let id = 'bot20'; for (let k = 20; settler(w, {id: 'bot' + k}) === builder; k++) id = 'bot' + (k + 1); me = addShip(w, id); me.name = 'You'; me.bot = false; r.joined = w.t; r.home = !!homeOf(w, me); r.tier0 = CLASSES[me.cls].tier; r.fieldTop = Math.max(...w.ships.filter((s) => s !== me).map((s) => CLASSES[s.cls].tier)); }
    const inputs = {};
    if (me) { const b = botInput(w, me); inputs[me.id] = human(w, me, st); if (b.spend) inputs[me.id].spend = b.spend; if (b.evolve) inputs[me.id].evolve = b.evolve; }
    step(w, inputs);
    if (me) {
      const t = w.t - (r.joined || 0);
      for (const e of w.events) { if (e.k === 'scrapwarn' && e.by === me.id) { r.fight ??= t; if (e.again) r.back = t; } if (e.k === 'scrappop' && e.by === me.id) r[r.back ? 'backWon' : 'scrapWon'] = true; }
      if (me.deaths > r.deaths) { r.deaths = me.deaths; (r.firstDeath ??= t); }
      if (!r.upgrade && STATS.some((k) => me.stat[k] > 0)) r.upgrade = t;
      if (!r.planet && w.worlds.filter((p) => p.owner === me.id).length > 1) r.planet = t;
      if (!r.mark2 && CLASSES[me.cls].tier > 1) r.mark2 = t;
    }
  }
  r.end = w.t; r.won = w.winner === me?.id; r.why = w.why; r.winner = w.winner; r.deaths = me?.deaths; return r;
}
if (import.meta.url === 'file:///' + process.argv[1].replace(/\\/g, '/')) {
  const mode = process.argv[2] || 'solo', N = +process.argv[3] || 6, first = +process.argv[4] || 1;
  let seedState = 7; const rng = () => (seedState = (seedState * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
  for (let k = 0; k < N; k++) { const r = play(mode, first + k, rng, process.env.BUILDER === '1'); console.log(JSON.stringify(r, (_, v) => typeof v === 'number' ? Math.round(v) : v)); }
}
