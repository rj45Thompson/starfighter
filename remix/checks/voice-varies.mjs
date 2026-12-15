// review (a stranger who dislikes AI-made games): a wreck every minute or so showed the same one line each time, and "Rude." was the punchline of two different cards; wreck notes now rotate, and the win card has its own line
import {readFileSync} from 'node:fs';
import {newWorld, addShip, addBot, deathNote} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const w = newWorld(4), a = addShip(w, 'me'), b = addBot(w); b.name = 'BOT Vesk';
const seq = (by) => { const out = []; for (let d = 0; d < 6; d++) { a.deaths = d; a.lastBy = by; out.push(deathNote(w, a)); } return out; };
const rock = seq(null), cap = seq(b.id);
ok(new Set(rock).size >= 3, `a rock wreck has 3+ different lines over six wrecks (${new Set(rock).size})`);
ok(new Set(cap).size >= 3 && cap.every((l) => l.includes('BOT Vesk')), `a captain wreck has 3+ lines and always names the captain (${new Set(cap).size})`);
ok([...rock, ...cap].every((l) => l.split(/\s+/).length <= 14), 'each line stays short');
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(!/held for two minutes\. Rude/.test(page), 'the win card does not reuse the wreck punchline');
process.exit(bad ? 1 : 0);
