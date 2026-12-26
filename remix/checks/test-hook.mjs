// the grader's test hook: only with ?test=1 in a solo match, and only through pointer events (never through game.inputs)
import {readFileSync, existsSync} from 'node:fs';
import {newWorld, addShip, step, delta, wrap} from '../sim.js'; import * as S from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), f = new URL('../testhook.js', import.meta.url), uses = page.split('\n').filter((l) => l.includes('testhook'));
ok(existsSync(f), 'testhook.js is there'); ok(uses.length === 1 && /^if \(q\.get\('test'\) === '1' && !q\.has\('online'\)\) import\('\.\/testhook\.js'\)/.test(uses[0].trim()), 'the page loads it on one line, behind ?test=1 and not online'); ok(!/__astro/.test(page), 'the page itself never sets __astro');
if (!existsSync(f)) process.exit(1);
const src = readFileSync(f, 'utf8'); ok(!/\binputs\b/.test(src), 'it never touches game.inputs');
const {install} = await import(f.href), sent = [], el = (id) => ({id, offsetWidth: 50, textContent: id, dataset: {}, contains: (o) => o?.id === id, getBoundingClientRect: () => ({left: 10, top: 10, width: 50, height: 50}), dispatchEvent: (e) => sent.push([id, e.type, e.pointerType, e.clientX, e.clientY])});
const els = Object.fromEntries(['c', 'fire', 'laser', 'build'].map((i) => [i, el(i)])); let top = els.laser, frames = [];
class PE { constructor(type, o) { Object.assign(this, o, {type}); } }
const doc = {getElementById: (i) => els[i] || null, querySelector: (q) => els[q.slice(1)] || null, querySelectorAll: () => [], elementFromPoint: () => top, body: {classList: {contains: () => true}}}, win = {PointerEvent: PE, MouseEvent: PE, innerWidth: 390, innerHeight: 844, requestAnimationFrame: (fn) => frames.push(fn), getComputedStyle: () => ({visibility: 'visible'})};
const w = newWorld(4), me = addShip(w, 'me'); me.bot = false; step(w, {}); const game = {w, me, hq: {open: false}}, A = install({game, S, doc, win, canvas: els.c});
ok(A.hold('mine', true) && sent.at(-1).slice(0, 3).join() === 'laser,pointerdown,touch', 'hold(mine) is a finger down on the MINE button'); ok(A.hold('mine', false) && sent.some((e) => e[0] === 'laser' && e[1] === 'pointerup'), 'letting go is a finger up');
top = els.fire; ok(A.hold('mine', true) === false, 'a covered button cannot be pressed'); ok(A.hold('nothing', true) === false, 'nor one that does not exist');
sent.length = 0; const t = A.aimNearest('rock'), [dx, dy] = [t.dx, t.dy], off = Math.atan2(Math.sin(Math.atan2(dy, dx) - me.a), Math.cos(Math.atan2(dy, dx) - me.a)), mv = sent.filter((e) => e[1] === 'pointermove').at(-1), dn = sent.find((e) => e[1] === 'pointerdown');
ok(dn?.[0] === 'c' && dn[3] < 195 && mv && Math.sign(mv[3] - dn[3]) === Math.sign(off), 'aimNearest(rock) puts a thumb on the left side and leans toward the rock');
A.aimNearest(null); frames.shift()?.(); ok(sent.at(-1)[1] === 'pointerup', 'aimNearest(null) lets the stick go');
const b0 = me.bank || 0; ok(A.give(30) === b0 + 30 && A.give(-5) === b0 + 30, 'give(30) banks 30 gems, a negative number nothing'); const s = A.state(); ok(s.bank === b0 + 30 && Array.isArray(s.bots) && JSON.stringify(s).length > 200, 'state() is plain data');
{ w.rts = true; me.bank = 13; const T = A.tiles(), by = (id) => T.find((t) => t.id === id); ok(by('bay')?.affordable === true && by('bay').price === 12 && by('bay').name === 'Engineering Bay', 'tiles() lists the bay with its price, affordable with 13 gems');
  ok(by('tower')?.affordable === false && /Bay/.test(by('tower').why), 'the tower is not, and says why'); me.bank = 3; ok(!A.tiles().some((t) => t.affordable), 'with 3 gems nothing is'); console.log('     ids: ' + T.map((t) => t.id).join(' ')); }
process.exit(bad ? 1 : 0);
