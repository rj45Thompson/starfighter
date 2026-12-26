// the page against a world message from an OLD server (no giants / miners / harvesters / drones fields, 2400 wide): the page-side helpers must not throw, and the page source must never use those fields unguarded
import {readFileSync} from 'node:fs';
import {deposits, delta, wrap} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const {w} = JSON.parse(readFileSync(new URL('./fixtures/old-world.json', import.meta.url)));
ok(!('giants' in w) && !('miners' in w) && !('harvs' in w) && !('scraps' in w), 'the recorded message is from the old server: none of the new fields');
let list = null, err = null; try { list = deposits(w); } catch (e) { err = e; }
ok(!err && Array.isArray(list), `deposits() on it does not throw (${err ? err.message : list.length + ' deposits, biggest ' + (list[0]?.name || 'none')})`);
let err2 = null; try { for (const o of w.rocks) delta(0, 0, o.x, o.y); for (const list2 of [w.ships, w.rocks, w.gems, w.shots, w.drones, w.miners || [], w.scraps || []]) for (const o of list2) wrap(o.x + (o.vx || 0) * .05, 2840); } catch (e) { err2 = e; }
ok(!err2, 'the page\'s coasting loop runs over it');
const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8') + readFileSync(new URL('../view3d.js', import.meta.url), 'utf8');
const un = [...src.matchAll(/for \(const \w+ of (w\.(?:harvs|miners|scraps|giants))\)/g)].map((m) => m[1]);
const un2 = [...src.matchAll(/\b(w\.(?:harvs|miners|scraps|giants))\.(?:map|filter|some|find|length|reduce)\b/g)].map((m) => m[0]).filter((s) => !/giants\.length/.test(s));
ok(!un.length, `no loop over a new world field without a guard ${un.join(' ')}`);
const raw = []; for (const line of src.split('\n')) for (const f of ['harvs', 'miners', 'scraps']) { const use = new RegExp('\\bw\\.' + f + '\\.(map|filter|some|find|length|reduce)\\b|of w\\.' + f + '\\)'); if (use.test(line) && !new RegExp('w\\.' + f + ' (\\|\\||&&)').test(line) && !new RegExp('\\(w\\.' + f + '\\|\\|').test(line)) raw.push(line.trim().slice(0, 70)); }
ok(!raw.length, `no use of miners/harvs/scraps without a fallback ${raw.slice(0, 3).join(' | ')}`);
process.exit(bad ? 1 : 0);
