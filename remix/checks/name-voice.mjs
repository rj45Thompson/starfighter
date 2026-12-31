// RJ: the game is "Broke Astro Miner Simulator", and every player-facing line is in one dry, funny, short, plain voice (broke miner, rent, debt, sad little rock)
import {readFileSync} from 'node:fs';
import {CLASSES, TECH, BUILDS, newWorld, addShip, addBot, hurt, deathNote, alerts, worldNote, step, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), NAME = 'Broke Astro Miner Simulator';
const page = read('index.html');
ok(page.includes(`<title>${NAME}</title>`) && page.includes(`<h1 class="title">${NAME}</h1>`) && page.includes('<div id="tag">BROKE ASTRO MINER</div>'), 'the page title, start-screen heading and corner tag carry the new name');
ok(read('CREDITS').startsWith(NAME) && read('ART.md').startsWith('# ' + NAME), 'the credits and the art notes carry it too');
const old = ['index.html', 'sim.js', 'sound.js', 'art.js', 'server.mjs', 'server/worker.js', 'server/arena.js', 'CREDITS', 'ART.md'].filter((f) => /Ember Reach|EMBER REACH/.test(read(f)));
ok(!old.length, `no file still shows the old name ${old}`);
// the old flat lines are gone
const flat = ['Ship destroyed', 'The Reach is yours', 'takes the Reach', 'Arena still running', 'Joining the arena', 'You are out<', 'Harrow', 'Pellin', 'Dunmere', 'Lodestone', 'Cinder'];
const src = page + read('sim.js'); const left = flat.filter((t) => src.includes(t));
ok(!left.length, `no flat old line or name is left ${left}`);
// the names and messages the game can produce, gathered by playing the rules
const lines = [];
lines.push(...Object.values(CLASSES).map((k) => k.name), ...Object.values(TECH).map((t) => t.name), ...Object.values(BUILDS).map((b) => b.name));
const w = newWorld(4), a = addShip(w, 'me'), b = addBot(w); b.name = 'BOT Vesk'; w.worlds.forEach((p) => lines.push(p.name)); w.rocks = []; w.refill = 1e9; a.safe = 0;
hurt(w, a, 1e6, b.id); step(w, {}); lines.push(deathNote(w, a));
const c = addShip(w, 'x'); c.safe = 0; c.lastBy = null; hurt(w, c, 1e6, null); step(w, {}); lines.push(deathNote(w, c));
a.founded = true; w.worlds.forEach((p) => { p.owner = null; p.home = null; }); a.hp = 1; lines.push(...alerts(w, 'me'), worldNote(w.worlds[0], 'me'));
for (const l of lines) if (/[A-Za-z]/.test(l)) {
  const long = l.split(/(?<=[.!?:])\s+/).filter((s) => s.split(/\s+/).length > 14);
  if (long.length) ok(false, `a sentence is too long to read at a glance: ${long[0]}`);
}
ok(lines.length > 20 && new Set(Object.values(CLASSES).map((k) => k.name)).size === 12, `${lines.length} names and messages checked: short sentences, twelve distinct ship names`);
const dry = /(rude|rock is fine|rustbucket|sunk cost|overdraft|duct-tape|small mercies|broke|rent)/i;
ok(lines.filter((l) => dry.test(l)).length >= 6 && dry.test(page), 'the voice is there: rent, debt, rust and rude rocks, not tool-tip prose');
process.exit(bad ? 1 : 0);
