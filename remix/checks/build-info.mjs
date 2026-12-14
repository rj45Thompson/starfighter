// a world card says what each project does and what it costs
import {readFileSync} from 'node:fs';
import {newWorld, addShip, cardText, nextBuild, cost, BUILDS} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3); addShip(w, 'a'); const p = w.worlds[0]; p.owner = 'a'; p.pop = 2;
if (typeof cardText !== 'function') ok(false, 'there is no card text');
else for (const k of Object.keys(BUILDS)) {
  p.build = k; const t = cardText(p), n = nextBuild(p).split(':')[1];
  ok(t.now.includes(BUILDS[k].name) && t.now.includes(BUILDS[k].about) && t.now.includes(String(cost(p, k))) && t.next.includes(BUILDS[n].name) && t.next.includes(BUILDS[n].about) && t.next.includes(String(cost(p, n))), `${t.now} / ${t.next}`);
}
ok(/cardText\(/.test(readFileSync(new URL('../index.html', import.meta.url), 'utf8')), 'the card shows it');
process.exit(bad ? 1 : 0);
