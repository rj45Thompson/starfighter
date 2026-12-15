// each world shows its price before you pay; the how-to says payments add up
import {readFileSync} from 'node:fs';
import {newWorld, addShip, worldNote, price} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(3); addShip(w, 'a'); const p = w.worlds[0];
ok(typeof worldNote === 'function' && worldNote(p, 'a') === `${price(p)} gems to claim`, 'a free world: ' + (worldNote && worldNote(p, 'a')));
p.claim.a = 7; ok(worldNote(p, 'a') === `7/${price(p)} gems paid`, 'once you have paid in: ' + worldNote(p, 'a'));
p.claim = {}; p.owner = 'b'; p.pop = 3; ok(worldNote(p, 'a') === `${price(p)} gems to take`, 'a held world: ' + worldNote(p, 'a'));
p.owner = 'a'; ok(worldNote(p, 'a') === '', 'nothing on your own');
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(/payments add up/.test(page), 'the how-to says payments add up over trips');
ok(/worldNote\(/.test(page), 'the page writes this under every world');
process.exit(bad ? 1 : 0);
