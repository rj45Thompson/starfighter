// solo captains pay 1.6x for a world: the warning must count to what they really have to pay
import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const w = S.newWorld(3); w.gentle = true;
const me = S.addShip(w, 'me'), bot = S.addBot(w), p = S.homeOf(w, me);
const need = S.need(w, bot, p);
p.claim[bot.id] = need - 2;
const a = S.alerts(w, 'me').join(' ');
ok(need > S.price(p), `the captain needs ${need}, the listed price is ${S.price(p)}`);
ok(a.includes(`${need - 2}/${need}`), `the warning counts to ${need}: "${a}"`);
w.gentle = false; p.claim[bot.id] = 5;
ok(S.alerts(w, 'me').join(' ').includes(`5/${S.price(p)}`), 'outside solo it is the listed price');
process.exit(bad ? 1 : 0);
