// the shop at home pays from the hand first, then from the bank, and shows one number; and the saved matches for the grader are real ones that play on
import {readFileSync} from 'node:fs'; import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
{ const w = S.newWorld(5); w.gentle = w.rts = true; const me = S.addShip(w, 'me'), p = S.homeOf(w, me), by = (id) => S.shop(w, me).find((i) => i.id === id); me.x = p.x; me.y = p.y; p.levels.bay = 1; me.bank = 3; me.bar = 4;
  ok(S.purse(w, me) === 7 && !by('up:shield').why, '3 in the bank and 4 aboard, at home: a shield for 6 can be bought');
  ok(S.buy(w, me, 'up:shield') && me.bar === 0 && me.bank === 1 && me.stat.shield === 1, `the 4 aboard are spent first, then 2 of the bank (left: ${me.bar} aboard, ${me.bank} banked)`);
  ok(by('up:shield').why === '9 more gems', `the next one costs 10: ${by('up:shield').why}`); me.bank = 0; me.bar = 12; me.x = S.wrap(p.x + 500, S.W); ok(S.purse(w, me) === 0 && !!by('up:energy').why, 'away from home the gems aboard do not count'); }
for (const n of [6, 12]) { const w = JSON.parse(readFileSync(new URL(`./runs/minute-${n}.json`, import.meta.url))), me = w.ships.find((s) => s.id === 'me'), p = S.homeOf(w, me); for (const G of w.giants) G.parts = G.parts.map((o) => w.rocks.find((r) => r.id === o.id) || o);
  ok(p && p.levels.bay && p.levels.battery && !p.levels.yard && Object.values(me.stat).filter(Boolean).length >= 3 && Math.round(w.t / 60) === n, `minute ${n}: bay and tower stand, no shipyard yet, upgrades ${JSON.stringify(me.stat)}, ${me.bank} gems`);
  ok(me.bank >= 28, 'a shipyard can be paid'); const x = {x: me.x, y: me.y}; me.x = p.x; me.y = p.y; ok(S.buy(w, me, 'yard') && w.drones.some((d) => d.by === 'me'), 'bought: a guard ship flies'); Object.assign(me, x);
  let err = null; try { for (let i = 0; i < 60 * 60; i++) S.step(w, {}); } catch (e) { err = e; } ok(!err && !w.winner && me.hp > 0 && !me.out, `and the match plays on for a minute (${err || 'no error'})`); }
process.exit(bad ? 1 : 0);
