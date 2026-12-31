// The play log: it only watches (the match with it is the same match), it tells what happened, and it warns about what a player calls a bug.   node checks/playlog.mjs [print]
import * as S from '../sim.js'; import {createPlayLog, sendLog, KEEP} from '../playlog.js'; import {story} from '../tools/readlog.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const start = (seed, log, bots = 2) => { const w = S.newWorld(seed); w.gentle = w.rts = w.raids = true; const me = S.addShip(w, 'me'); for (let i = 0; i < bots; i++) S.addBot(w); log?.begin(`test seed ${seed}`, w, me); return {w, me}; };
const run = ({w, me}, log, sec, input) => { for (let k = 0; k < sec * 60 && !w.winner; k++) { const i = input ? input(k) : S.botInput(w, me); S.step(w, {me: i}); log?.step(w, me, i); log?.frame(1000 / 60, {runs: true}); } };
// a miner that takes its gems home
const miner = (g) => () => { const {w, me} = g, h = S.homeOf(w, me); if (!h || me.bar < (me.at === h.id ? 1 : 25)) return S.botInput(w, me); const [dx, dy] = S.delta(me.x, me.y, h.x, h.y), d = Math.hypot(dx, dy), v = Math.min(200, d * .8), ax = dx / d * v - me.vx, ay = dy / d * v - me.vy; return {aim: Math.atan2(ay, ax), thrust: Math.hypot(ax, ay) > 20 && d > 15 ? 1 : 0}; };
const has = (log, re) => log.lines.some((l) => re.test(l));
{ // the same match with and without the log
  const store = {}, log = createPlayLog({S, store}), a = start(4, log), b = start(4, null); run(a, log, 300, miner(a)); run(b, null, 300, miner(b));
  ok(JSON.stringify([a.w.rs, a.me.x, a.me.bank, a.w.worlds.map((p) => p.owner)]) === JSON.stringify([b.w.rs, b.me.x, b.me.bank, b.w.worlds.map((p) => p.owner)]), 'the log changes nothing in a match of 5 minutes');
  ok(log.lines.filter((l) => / SNAP /.test(l)).length >= 29 && has(log, / HIT /) && has(log, / BANKED /), `snapshots, hits and banked gems are there (${log.lines.length} lines, ${Math.round(log.text().length / 1024)} KB in 5 minutes)`);
  if (process.argv[2] === 'print') console.log(log.text(), '\n', story(log.text()));
  ok(/seed 4/.test(store['astroLog.' + JSON.parse(store.astroLogs)[0]]), 'the game is in the browser\'s store'); ok(/GAME 1/.test(story(log.text())), 'readlog makes a story of it');
}
{ // RJ's match: over a rival's world with the gems in the bank, then paying a part of it
  const log = createPlayLog({S, store: {}}), g = start(7, log), {w, me} = g, p = w.worlds.find((q) => !q.home); p.owner = 'bot1'; p.pop = 3; w.rocks = []; w.refill = 1e9; me.bank = 240; me.scrapDone = 1;
  const sit = () => { me.x = p.x; me.y = p.y; me.vx = me.vy = 0; me.safe = 9; return {}; }, away = () => { me.x = S.wrap(p.x + 500, S.W); return {}; };
  run(g, log, .1, away); run(g, log, 4, sit); run(g, log, 2, away); const free = p.owner === 'me'; ok(free || me.bank < 240 && has(log, /PAY YOU -> /), 'over a rival\'s world with 240 in the bank and an empty hold: the bank pays, and the log says so');
  me.bank = 0; if (!free) { p.claim = {}; me.bar = 5; run(g, log, 4, sit); run(g, log, 3, away); ok(has(log, /PAY YOU -> .*\+5 gems, \d+\/\d+ paid.*no gems aboard/) && has(log, /WARNING NOT-TAKEN/), 'a part payment says how much, how much is needed and why it stopped');
    me.bar = 60; run(g, log, 12, sit); ok(p.owner === 'me' && has(log, /PAY YOU.*TAKEN/) && has(log, /WORLD .*: Vesk -> YOU/), 'taking the world is told'); }
}
{ // the other warnings, each made to happen
  const log = createPlayLog({S, store: {}}), g = start(9, log), {w, me} = g; w.rocks = []; w.refill = 1e9; me.scrapDone = 1; const bot = w.ships[1];
  const x = me.x, y = me.y; run(g, log, 4, () => { me.x = x; me.y = y; return {thrust: 1}; }); ok(has(log, /WARNING STUCK/), 'thrusting on the spot');
  const bx = bot.x, by = bot.y; run(g, log, 22, () => { bot.x = bx; bot.y = by; bot.vx = bot.vy = 0; return {}; }); ok(has(log, /WARNING FROZEN Vesk/), 'a rival that does not move');
  for (let k = 0; k < 9; k++) log.frame(k ? 700 : 180, {runs: true}); ok(has(log, /WARNING HITCH \d+ frames? over 100 ms/), 'slow frames');
  log.frame(16, {runs: true, pushed: true}); ok(has(log, /WARNING STOPPED/), 'the stick is pushed and the match stands still');
  log.press('laser', 'a', true); log.frame(800, {sig: 'a'}); ok(has(log, /WARNING DEAD-BUTTON laser/), 'a dead button'); log.press('mute', 'a', true); log.frame(800, {sig: 'b'}); ok(!has(log, /DEAD-BUTTON mute/), 'a button that worked is not one');
  log.frame(16, {runs: true, edges: [{kind: 'home', x: NaN, y: 5}], w: 390, h: 844}); ok(has(log, /WARNING ARROW home/), 'an arrow at nowhere'); log.error('boom'); ok(has(log, /WARNING ERROR boom/), 'a page error');
  me.safe = 1e9; run(g, log, 62, (k) => { if (k % 60 === 0) w.shots.push({x: me.x + 70, y: me.y, vx: -400, vy: 0, life: 1, dmg: 9, by: 'bot1'}); me.shield = 5; me.x = x; me.y = y; return {}; }); ok(has(log, /WARNING UNTOUCHED/), 'a minute under fire without a scratch');
  me.safe = 0; me.shield = 0; w.shots.push({x: me.x + 40, y: me.y, vx: -400, vy: 0, life: 1, dmg: 9, by: 'bot1'}); run(g, log, 3, () => ({})); ok(has(log, / HIT Vesk gun x1 -9/), 'a hit says who and how much'); me.vx = NaN; run(g, log, .1, () => ({})); ok(has(log, /WARNING NAN YOU/), 'a broken number');
}
{ // the last five games, also after a reload, also when the store is full or blocked
  const store = {}; for (let k = 1; k <= 7; k++) { const log = createPlayLog({S, store}); run(start(k, log), log, 12); log.save(); }
  const text = createPlayLog({S, store}).text(), n = (text.match(/ GAME test/g) || []).length; ok(n === KEEP && !/seed 2$/m.test(text) && /seed 3$/m.test(text) && /seed 7$/m.test(text) && Object.keys(store).length === KEEP + 1, `the last ${KEEP} of 7 games are kept (${n})`);
  const shut = new Proxy({}, {get() { throw new Error('blocked'); }, set() { throw new Error('blocked'); }, deleteProperty() { throw new Error('blocked'); }}), log = createPlayLog({S, store: shut}); run(start(3, log), log, 12); ok(/ SNAP /.test(log.text()), 'a browser that keeps nothing still logs the game that runs');
  const long = createPlayLog({S, store: {}}); start(1, long); for (let k = 0; k < 9000; k++) long.put('IN .'); long.warn('X', 'kept'); ok(long.lines.length <= 1500 && /GAME/.test(long.lines[0]) && /older lines dropped/.test(long.text()), 'a very long game stays small');
}
{ const got = []; const nav = {canShare: () => true, share: async (o) => got.push(o.files[0].name)}, clip = {clipboard: {writeText: async (s) => got.push(s)}};
  ok(await sendLog('abc', {nav}) === 'shared' && got[0] === 'astro-miner-log.txt', 'the share sheet gets a text file'); ok(await sendLog('abc', {nav: clip}) === 'copied' && got[1] === 'abc', 'without a share sheet it is copied');
  ok(await sendLog('abc', {nav: {canShare: () => true, share: async () => { throw Object.assign(new Error('x'), {name: 'AbortError'}); }}}) === 'closed', 'closing the sheet copies nothing'); }
process.exit(bad ? 1 : 0);
