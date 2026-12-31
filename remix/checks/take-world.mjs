// RJ 12-30 on the phone: "the enemy took four planets and then I fly over them pay gems but he still owns the planet? I can only build on my main planet?" and
// "I had a fully upgraded ship but I couldn't seem to take planets", "I think I paid them all and still didn't save me". Solo rules (w.rts), each cause on its own.
// usage: node checks/take-world.mjs [another sim.js, to see it fail]
import {pathToFileURL} from 'node:url'; import {readFileSync} from 'node:fs';
const S = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : '../sim.js'); const {DT} = S;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const sec = (n) => Math.round(n / DT);
// minute 15, a rival with n worlds, all grown and armed, and a fully upgraded ship of yours
function late(n = 4, cls = 'heron', o = {}) {
  const w = S.newWorld(o.seed || 5); w.rts = w.gentle = w.raids = true; const me = S.addShip(w, 'me'); me.bot = false; const b = S.addBot(w); S.step(w, {}); w.t = o.t || 605; w.rocks = []; w.giants = []; w.refill = 1e9; me.done8 = 1; me.scrapDone = 1; me.delivered = 1;
  me.cls = cls; if (o.max !== false) for (const k of S.STATS) me.stat[k] = S.cap(me); S.refill(me); me.safe = 1e9; me.bank = o.bank || 0; me.bar = o.bar || 0; me.points = o.points || 0; b.hp = 0; b.down = 1e9; b.founded = true; w.rent = {n: 0, in: 1e9, at: null, live: 0, landed: 0};
  const f = w.worlds.filter((p) => !p.home).slice(0, n); for (const p of f) { p.owner = b.id; p.pop = S.maxPop(p); p.levels = {battery: 3, yard: 0, foundry: 3, lab: 3}; p.gifted = 1; }
  return {w, me, b, f, home: S.homeOf(w, me), ev: []};
}
const run = (o, s, input = {}, stop = () => false) => { let t = 0; for (; t < sec(s); t++) { S.step(o.w, {me: input}); o.ev.push(...o.w.events); if (stop()) break; } return t * DT; };
const put = (me, p, dx = 0) => { me.x = S.wrap(p.x + dx, S.W); me.y = p.y; me.vx = me.vy = 0; };
const sit = (o, p, s = 20) => { put(o.me, p); return run(o, s, {}, () => p.owner === 'me'); };

{ const o = late(4, 'heron', {bar: 80}), t = sit(o, o.f[0]); ok(o.f[0].owner === 'me' && t < 8, `a whole price in the hold, one stop: the world is yours after ${t.toFixed(1)} s`); }
{ const o = late(4, 'cinder', {bar: 5, bank: 100, max: false}), p = o.f[0]; p.pop = 1.9; const p0 = S.need(o.w, o.me, p), seen = new Set(); put(o.me, p); const t = run(o, 30, {}, () => { if (p.owner !== 'me') seen.add(S.need(o.w, o.me, p)); return p.owner === 'me'; });
  ok(p.owner === 'me' && o.me.bank === 100 - (p0 - 5), `cargo 5 and 100 in the bank over a rival's world: it is yours after ${t.toFixed(1)} s, ${100 - o.me.bank} of the price of ${p0} from the bank`);
  ok([...seen].every((n) => n === p0), `the price stands still while you pay (${[...seen].join(', ')})`); }
{ const o = late(4, 'heron', {bar: 0, bank: 200}), t = sit(o, o.f[0]); ok(o.f[0].owner === 'me', `an empty hold and 200 in the bank: ${o.f[0].owner === 'me' ? `taken in ${t.toFixed(1)} s` : 'nothing happens'}`); }
{ const o = late(4, 'heron', {bank: 200}), p = o.f[0]; put(o.me, p, -300); o.me.vx = 400; o.me.a = 0; run(o, 2, {thrust: 1}); ok(o.me.bank === 200 && !p.claim.me, 'flying across costs nothing'); }
{ let hit = 0, n = 0; for (const cls of ['cinder', 'heron', 'bastion', 'hornet']) for (const v of [200, 350, 500]) for (const at of [-60, -30, 0]) { const o = late(4, cls, {bar: 60}), p = o.f[0]; put(o.me, p, at); o.me.vx = v; run(o, 12, {}, () => p.owner === 'me'); n++; if (p.owner === 'me') hit++; }
  ok(hit === n, `letting go over it at 200 to 500 stops any ship ON the world: ${hit} of ${n} taken (a maxed engine slid across)`); }
{ const o = late(3, 'kite', {bar: 6}), p = o.f[0]; put(o.me, p); run(o, 3); const paid = p.claim.me, price = S.need(o.w, o.me, p); put(o.me, p, 900); run(o, 1); const says = o.ev.find((e) => e.k === 'left')?.text; run(o, 240);
  ok(paid === 6 && p.claim.me === 6, `6 paid, four minutes away mining: ${p.claim.me || 0} are still there`); ok(says === `Not yours yet: ${price - 6} more gems. Your 6 are kept.`, `leaving says: ${says}`);
  p.owner = 'bot1'; o.me.bar = price - 6; ok(S.need(o.w, o.me, p) === price && (sit(o, p), p.owner === 'me'), `and the second trip with the other ${price - 6} takes it`); }
{ const o = late(4, 'kite', {bar: 6}), p = o.f[3], c = S.addShip(o.w, 'bot9'); c.bot = true; c.safe = 1e9; put(o.me, p); run(o, 3); put(o.me, p, 900); c.points = 9; for (let i = 0; i < sec(30) && p.owner !== 'bot9'; i++) { put(c, p); S.step(o.w, {bot9: {}}); } ok(p.owner === 'bot9' && p.claim.me === 6, `another captain takes the world meanwhile: your 6 still count (${p.claim.me || 0})`); }
{ let worst = 0; for (let r = 34; r <= 55; r++) { const p = {r, tech: ['terraces', 'charter'], pop: 0, owner: 'bot1'}; p.pop = S.maxPop(p); worst = Math.max(worst, S.asks ? S.asks(p, 'me', true) : S.price(p)); } ok(worst <= 40, `the dearest world there can be costs ${worst} (a miner has about 70 at minute 5)`); }
{ const o = late(4, 'heron', {bar: 80}), h = o.w.worlds.find((p) => p.home === 'bot1'); h.pop = S.maxPop(h); sit(o, h); ok(h.owner === 'me' && !h.home, "a rival's home world can be taken too"); }
{ let close = 1e9; for (let seed = 1; seed <= 60; seed++) { const w = S.newWorld(seed); w.rts = true; S.addShip(w, 'me'); S.addBot(w); S.addBot(w); for (const a of w.worlds) for (const b of w.worlds) if (a !== b) close = Math.min(close, S.dist(a, b) - a.r - b.r - 14 - 2 * S.REACH); } ok(close > 0, `no two worlds are near enough to take your gems for the wrong one (smallest gap ${close.toFixed(0)} in 60 maps)`); }
// the countdown
for (const n of [5, 6]) { const o = late(n, 'heron', {bar: 80}); put(o.me, o.home, 400); run(o, 100); const was = o.w.lead.left; sit(o, o.f[0]); const got = o.w.lead ? o.w.lead.left - was : NaN; ok(got > 30, `a rival with ${n} worlds loses one: his countdown gets time back (${was.toFixed(0)} s, then ${o.w.lead?.left.toFixed(0)})`);
  let k = 1; for (const p of o.f.slice(1)) { if (!o.w.lead) break; o.me.bar = 80; sit(o, p); run(o, .1); k++; } ok(!o.w.lead && k === n - 3 && o.ev.some((e) => e.k === 'stopped' && e.by === 'me'), `and stops with the ${k}. world, and says so`); }
{ const o = late(5, 'heron', {bar: 80, t: 905}); put(o.me, o.home, 400); run(o, 100); const was = o.w.lead.left; sit(o, o.f[0]); ok(o.w.lead.left - was > 30, `after minute 14 it gets time back too (${was.toFixed(0)} s, then ${o.w.lead.left.toFixed(0)})`); let k = 1; for (const p of o.f.slice(1)) { if (o.w.lead?.id !== 'bot1') break; o.me.bar = 80; sit(o, p); run(o, .1); k++; } ok(o.w.lead?.id === 'me' && k === 3, `and with the ${k}. world the countdown is yours`); }
{ const o = late(6, 'heron', {bar: 80}); run(o, .5); sit(o, o.f[0]); ok(o.w.lead.left <= S.HOLD_RIVAL, 'never more than the whole four minutes'); }
{ const o = late(4, 'heron', {bar: 80}); put(o.me, o.home, 400); run(o, 250, {}, () => o.w.winner); ok(o.w.winner === 'bot1', 'the match can still be lost'); sit(o, o.f[0], 5); ok(o.f[0].owner === 'bot1', 'after the end nothing is sold'); o.w.keep = 1; o.w.winner = null; o.w.lead = o.w.alone = null; sit(o, o.f[0]); ok(o.f[0].owner === 'me', 'KEEP PLAYING: worlds can be taken again'); }
// building on a captured world
{ const o = late(0, 'cinder', {bank: 400, max: false}), {w, me, home} = o, p = w.worlds.find((q) => !q.home && S.giftOf(q) === 'mine'); p.owner = 'me'; p.pop = 1; p.gifted = 1; put(me, p, 30); const ids = () => S.shop(w, me).map((i) => i.id), it = (id) => S.shop(w, me).find((i) => i.id === id);
  ok(!!it('tower')?.why && !ids().includes('planet'), `no bay at home yet: ${it('tower')?.why}`); home.levels.bay = 1; ok(!ids().includes('bay') && !ids().includes('planet'), 'the bay and the growth of the planet are sold at home only');
  me.bar = 10; ok(S.purse(w, me) === 410, 'cargo and bank are one purse here too'); ok(S.buy(w, me, 'tower') && p.levels.battery === 1 && !home.levels.battery, 'a tower bought here stands here'); ok(S.buy(w, me, 'up:shield') && me.stat.shield === 1 && S.buy(w, me, 'bot'), 'ship upgrades and miner bots are sold here');
  ok(it('tower').why === 'needs a Town', `the second tower is locked by your home: ${it('tower').why}`); home.levels.stage = 2; ok(S.buy(w, me, 'tower') && p.levels.battery === 2, 'home is a Town: tower 2 stands');
  ok(S.buy(w, me, 'yard') && w.drones.some((d) => d.by === 'me' && d.home === p.id) && !w.drones.some((d) => d.home === home.id), 'a guard ship bought here guards this world');
  const foe = S.addShip(w, 'bot5'); foe.bot = true; w.drones = []; p.levels.yard = 0; put(me, home); let hurt = 0; for (let i = 0; i < sec(6); i++) { put(foe, p, p.r + 80); foe.safe = 0; const h0 = foe.hp + foe.shield; S.step(w, {bot5: {}}); hurt += Math.max(0, h0 - foe.hp - foe.shield); } ok(hurt > 10, `and the tower shoots at a rival who comes near (${hurt.toFixed(0)} damage in 6 s)`);
  put(me, home); ok(S.shop(w, me).some((i) => i.id === 'bay') && S.shop(w, me).find((i) => i.id === 'tower').level === 0, 'back home the shop is the home shop'); }
// a match saved before all this plays on
for (const n of [6, 12]) { const w = JSON.parse(readFileSync(new URL(`./runs/minute-${n}.json`, import.meta.url))), me = w.ships.find((s) => s.id === 'me'); for (const G of w.giants) G.parts = G.parts.map((o) => w.rocks.find((r) => r.id === o.id) || o); const p = w.worlds.find((q) => q.owner !== 'me' && !q.home); p.claim = {me: 3}; me.bank = 100; me.safe = 1e9; for (let i = 0; i < sec(20) && p.owner !== 'me'; i++) { put(me, p); S.step(w, {}); } ok(p.owner === 'me', `the match saved at minute ${n}, with 3 gems paid under the old rules: the rest takes it`); }
// the shared arena's rules (no w.rts) are the old ones
{ const w = S.newWorld(5), a = S.addShip(w, 'a'), p = w.worlds[0]; w.rocks = []; w.refill = 1e9; a.safe = 1e9; a.bank = 99; p.owner = 'z'; p.pop = 9; a.bar = 5; for (let i = 0; i < sec(6); i++) { put(a, p); S.step(w, {}); } ok(p.claim.a === 5 && a.bank === 99 && !p.fixed && S.need(w, a, p) === S.price(p), 'online: cargo only, the old price'); }
process.exit(bad ? 1 : 0);
