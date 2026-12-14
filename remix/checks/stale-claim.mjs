// an abandoned claim stops warning after a while and then drains away; a live one stays
import {newWorld, addShip, step, alerts, wanted, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const scene = () => {
  const w = newWorld(3), me = addShip(w, 'a'), t = addShip(w, 't'), p = w.worlds[0]; w.rocks = []; w.refill = 1e9; p.owner = 'a'; p.pop = 3; t.safe = 1e9; me.safe = 1e9;
  t.x = p.x; t.y = p.y; t.bar = 8; for (let i = 0; i < 2 / DT; i++) step(w, {}); return {w, t, p};
};
const run = (w, s) => { for (let i = 0; i < s / DT; i++) step(w, {}); };
const away = (w, t, p) => { t.x = p.x + 900; t.y = p.y; t.vx = t.vy = 0; };
{
  const {w, t, p} = scene(); ok(p.claim.t === 8 && alerts(w, 'a').length === 1, `8 gems paid: warned (${alerts(w, 'a')[0]})`);
  away(w, t, p); run(w, 15); ok(alerts(w, 'a').length === 1 && p.claim.t === 8, '15 s later it still stands: a trip for more gems is not abandoning');
  run(w, 45); ok(!alerts(w, 'a').length && !wanted(w, 'a').length, 'a minute without paying: no warning, no arrow');
  ok(p.claim.t === 8, 'the gems paid still count for a while');
  run(w, 90); ok(!p.claim.t, `after two and a half minutes the claim is gone (${p.claim.t || 0})`);
}
{
  const {w, t, p} = scene(); w.ships = w.ships.filter((s) => s !== t); run(w, DT); ok(!p.claim.t && !alerts(w, 'a').length, 'a claimant who left takes the claim along');
}
{
  const {w, t, p} = scene(); t.out = true; t.hp = 0; run(w, DT); ok(!p.claim.t, 'so does one knocked out of the match');
}
process.exit(bad ? 1 : 0);
