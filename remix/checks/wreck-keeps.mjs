// a wreck does not wipe the whole build (one level of each raised upgrade survives), and the game says who did it
import {newWorld, addShip, step, hurt, deathNote, STATS, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const die = (by, setup) => {
  const w = newWorld(3), s = addShip(w, 'a'), t = addShip(w, 't'); t.name = 'BOT Test'; w.rocks = []; w.refill = 1e9; s.safe = 0; setup?.(s);
  hurt(w, s, 1e6, by); step(w, {a: {}}); const note = deathNote ? deathNote(w, s) : '';
  for (let i = 0; i < 4 / DT; i++) step(w, {a: {}}); return {s, note};
};
{
  const {s, note} = die('t', (s) => { s.cls = 'heron'; Object.assign(s.stat, {shield: 4, energy: 3, speed: 2, turn: 1, damage: 0, fire: 4}); });
  ok(s.cls === 'cinder' && s.hp > 0, 'you are back as the smallest ship');
  ok(STATS.map((k) => s.stat[k]).join() === '1,1,1,0,0,1', `one level of each upgrade that had two survives: ${STATS.map((k) => k + ' ' + s.stat[k]).join(', ')}`);
  ok(/BOT Test/.test(note), `the captain who did it is named: ${note}`);
}
ok(/rock/i.test(die(null).note), `a rock is owned up to: ${die(null).note}`);
process.exit(bad ? 1 : 0);
