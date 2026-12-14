// a refit does not feel like a downgrade: turning and thrust drop by a tenth at most, and the button says upgrades start over
import {readFileSync} from 'node:fs';
import {addShip, newWorld, stats, cap, CLASSES, STATS} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const ship = (cls, max) => { const s = addShip(newWorld(1), 'a'); s.cls = cls; if (max) for (const k of STATS) s.stat[k] = cap(s); return stats(s); };
for (const [id, k] of Object.entries(CLASSES)) for (const n of k.next) {
  const a = ship(id, true), b = ship(n, false), turn = b.turnRate / a.turnRate, push = b.accel / a.accel;
  ok(turn >= .9 && push >= .9, `maxed ${k.name} to new ${CLASSES[n].name}: turning ${Math.round(turn * 100)}%, thrust ${Math.round(push * 100)}%`);
}
ok(Math.max(...Object.keys(CLASSES).map((c) => ship(c, true).turnRate)) <= 6.6, 'and no ship spins faster than before');
ok(/upgrades start over/.test(readFileSync(new URL('../index.html', import.meta.url), 'utf8')), 'the refit button says the upgrades start over');
process.exit(bad ? 1 : 0);
