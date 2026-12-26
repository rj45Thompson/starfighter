// the words on the screen are the words on the buttons: MINE is the beam button, FIRE the gun; no other name for either, and the first hint and the first mission name the same button
import {readFileSync} from 'node:fs';
const t = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const label = (id) => new RegExp(`<button id="${id}">([^<]+)</button>`).exec(t)?.[1];
ok(label('fire') === 'FIRE' && label('laser') === 'MINE', `the buttons say ${label('fire')} and ${label('laser')}`);
const code = t.slice(t.indexOf('<script type="module">')).split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, ''));
const wrong = code.flatMap((l) => l.match(/['"`>][^'"`<>]*\bLASER\b[^'"`<>]*/g) || []);
ok(!wrong.length, `no text calls the MINE button LASER (${wrong.map((x) => x.slice(1, 60)).join(' | ') || 'none'})`);
const mission = /k: 'rock'.*?touch \? '([^']+)'/.exec(t)?.[1], hint = /touch \? '(Left thumb flies[^']*)' : cams/.exec(t)?.[1], lesson = /say: \(\) => touch \? '([^']+)'/.exec(t)?.[1];
for (const [n, x] of Object.entries({mission, hint, lesson})) ok(/\bMINE\b/.test(x) && !/\bFIRE\b/.test(x), `the first ${n} names MINE only: "${x}"`);
process.exit(bad ? 1 : 0);
