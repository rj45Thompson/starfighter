// RJ: "take over other planets, there didn't seem to be any use for it". A captured world pays into your bank by itself and carries one gift, written on it before you take it.
import {newWorld, addShip, step, shop, GIFTS, GIFT_KEYS, INCOME, giftOf, incomeOf, worldNote, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const mk = () => { const w = newWorld(5); w.rts = true; const me = addShip(w, 'me'); me.bot = false; me.safe = 1e9; w.rocks = []; w.refill = 1e9; return {w, me}; };
const own = (w, me, i) => { const p = w.worlds.filter((q) => !q.home)[i]; p.owner = me.id; p.pop = 1; p.gifted = 0; return p; };
{ const {w, me} = mk(); const names = w.worlds.filter((p) => !p.home).map((p) => giftOf(p)); ok(new Set(names).size === 4 && names.every((g) => GIFT_KEYS.includes(g)), `every kind of gift is on offer: ${[...new Set(names)].join(', ')}`);
  ok(w.worlds.filter((p) => !p.home).every((p) => /rich mine|gun world|dock world|school world/.test(worldNote(p, me.id, true))), 'each unowned world says its gift before you take it: ' + worldNote(w.worlds.find((p) => !p.home), me.id, true)); }
for (const g of GIFT_KEYS) {
  const {w, me} = mk(); const p = w.worlds.filter((q) => !q.home).find((q) => giftOf(q) === g); p.owner = me.id; p.pop = 1; p.gifted = 0; me.bank = 0;
  const before = me.bank; let ev = 0; for (let t = 0; t < 60 / DT; t++) { step(w, {}); if (w.events.some((e) => e.k === 'income')) ev++; }
  const got = (me.bank || 0) - before, want = INCOME * 60 * (g === 'mine' ? 2 : 1);
  ok(Math.abs(got - want) <= 2, `${g}: a minute of ${GIFTS[g].name} pays ${got} gems (expected ${want})`);
  if (g === 'gun') ok((p.levels.battery || 0) >= 1, 'a tower stands on the gun world from the first second');
  if (g === 'dock') ok((p.levels.yard || 0) >= 1 && w.drones.some((d) => d.home === p.id), 'the dock world sends a guard ship');
  if (g === 'school') { const base = shop(w, me).find((i) => i.id === 'up:shield'); me.bank = 99; w.worlds.find((q) => q.home).levels.bay = 1; const cheap = shop(w, me).find((i) => i.id === 'up:shield').cost; p.owner = null; const full = shop(w, me).find((i) => i.id === 'up:shield').cost; ok(cheap < full && cheap === Math.ceil(full * .75), `the school world makes ship upgrades 25% cheaper (${full} to ${cheap})`); }
  ok(ev > 0, 'an income event goes out (the page floats +n over the world)');
}
{ const {w, me} = mk(); own(w, me, 0); own(w, me, 1); own(w, me, 2); ok(incomeOf(w, me.id) > 2.5 * INCOME, `three worlds pay ${(incomeOf(w, me.id) * 60).toFixed(0)} a minute together`); }
process.exit(bad ? 1 : 0);
