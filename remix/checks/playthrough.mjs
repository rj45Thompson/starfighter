// RJ: "too hard, not beatable ... I can't even get to the point where I buy a planet". A scripted new player (slow, shaky, peaceful; not the perfect bot) plays whole matches:
// solo (gentler pace), and joining a shared arena that is 200 s in. The milestones have to come in reasonable time, and a win has to be possible.
import {play} from '../tools/playthrough.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
let st = 7; const rng = () => (st = (st * 1664525 + 1013904223) >>> 0) / 4294967296; Math.random = rng;
const med = (a) => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : Infinity;
const solo = [1, 2, 3, 4, 5, 6].map((k) => play('solo', k, rng));
console.log('solo', solo.map((r) => `${r.planet ?? '-'}/${r.won ? 'WIN' : r.why}`).join(' '));
ok(solo.filter((r) => r.planet).length >= 5, `solo: the player buys a second planet in ${solo.filter((r) => r.planet).length} of 6 matches`);
ok(med(solo.map((r) => r.planet ?? 1e9)) <= 150, `solo: the middle first planet comes at ${Math.round(med(solo.map((r) => r.planet ?? 1e9)))} s (limit 150)`);
// since a rival's hold takes 4 minutes (a person reads the banner and takes a world back; this script does not), a won match is at least 1 of 6 for the scripted newcomer; it was 2 of 6 with a 2-minute hold
ok(solo.filter((r) => r.won).length >= 1, `solo: the player wins ${solo.filter((r) => r.won).length} of 6 matches (at least 1)`);
const build = [1, 2, 3, 4].map((k) => play('solo', k, rng, true));
ok(build.every((r) => r.upgrade <= 60), `solo: the first upgrade comes by ${Math.max(...build.map((r) => Math.round(r.upgrade)))} s in every match (limit 60)`);
const all = [2, 3, 4, 5, 6, 7, 8, 9].map((k) => play('join', k, rng)).filter((r) => r.joined != null), join = all.filter((r) => r.fieldTop >= 2);
console.log('join', join.map((r) => `field${r.fieldTop} you${r.tier0} dead${Math.round(r.firstDeath ?? -1)}`).join(' | '));
ok(join.length >= 3 && join.some((r) => r.fieldTop >= 3), `join: there are matches really ahead of the newcomer (${join.length} with a tier-2+ field: ${join.map((r) => r.fieldTop).join('')})`);
ok(all.every((r) => r.home) && join.every((r) => r.tier0 >= r.fieldTop - 1), 'join: every newcomer has a home, and against a stronger field a mark at most one below the best');
ok(all.every((r) => (r.firstDeath ?? 1e9) > 20) && med(all.map((r) => r.firstDeath ?? 1e9)) >= 50, `join: nobody is wrecked in their first 20 s and the middle first wreck is at 50 s or later (first wrecks at ${all.map((r) => Math.round(r.firstDeath ?? -1)).join(', ')})`);
const bj = [2, 3, 4, 5].map((k) => play('join', k, rng, true)).filter((r) => r.joined != null);
ok(bj.length >= 3 && med(bj.map((r) => r.upgrade ?? 1e9)) <= 60, `join: a newcomer who mines first has an upgrade at the middle of ${Math.round(med(bj.map((r) => r.upgrade ?? 1e9)))} s (limit 60)`);
process.exit(bad ? 1 : 0);
