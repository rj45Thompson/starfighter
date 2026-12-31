// A player's game log (SEND MY GAME LOG) as a one page story: what happened, a minute by minute table, the warnings.
// usage: node tools/readlog.mjs log.txt [game number, or all]     (without a number: the last game, and one line for each of the others)
import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const sec = (s) => { const [m, x] = s.split(':'); return +m * 60 + +x; };
export function parse(text) {
  const games = []; for (const raw of text.split(/\r?\n/)) { const m = /^(\d+:\d\d) (?:WARNING ([\w-]+)|([A-Z]+)) ?(.*)$/.exec(raw.trim()); if (!m) continue; const l = {at: m[1], t: sec(m[1]), k: m[3] || 'WARNING', w: m[2], s: m[4]}; if (l.k === 'GAME') games.push([]); games.at(-1)?.push(l); }
  return games;
}
const wrapText = (s, n = 118) => s.replace(new RegExp(`(.{1,${n}})( +|$)`, 'g'), '  $1\n').trimEnd();
export function tell(g, n) {
  const of = (...k) => g.filter((l) => k.includes(l.k)), last = g.at(-1), snaps = of('SNAP'), end = of('END').at(-1), out = [], say = (s) => out.push(wrapText(s)), list = (a, f, most = 12) => a.slice(0, most).map(f).join('; ') + (a.length > most ? `; and ${a.length - most} more` : '');
  out.push(`GAME ${n}  ${g[0].s}`, `length ${last.at}, ${end ? 'ended: ' + end.s : 'no end: the player left, reloaded, or it was still running'}`, '', 'STORY');
  const taken = of('WORLD'), mine = of('PAY').filter((l) => /^YOU/.test(l.s)), got = taken.filter((l) => /-> YOU/.test(l.s)), gone = taken.filter((l) => /: YOU ->/.test(l.s)), theirs = taken.filter((l) => !/YOU( ->|\.)/.test(l.s)), w1 = (l) => `${l.s.split('. Worlds')[0]} (${l.at})`;
  say(`You took ${got.length} world${got.length === 1 ? '' : 's'}${got.length ? ': ' + list(got, w1) : ''}. You lost ${gone.length}${gone.length ? ': ' + list(gone, w1) : ''}. The others took ${theirs.length}${theirs.length ? ': ' + list(theirs, w1, 8) : ''}.`);
  const miss = mine.filter((l) => !/TAKEN/.test(l.s)); if (miss.length) say(`Payments that did not get the world (${miss.length}): ${list(miss, (l) => `${l.s.replace('YOU -> ', '')} (${l.at})`, 8)}.`);
  const buys = of('BUY'), yes = buys.filter((l) => !/REFUSED/.test(l.s)), no = buys.filter((l) => /REFUSED/.test(l.s)); say(`Bought ${yes.length}: ${list(yes, (l) => `${l.s.split(' for ')[0]} (${l.at})`, 30) || 'nothing'}.`); if (no.length) say(`Refused ${no.length}: ${list(no, (l) => `${l.s.split(', have')[0]} (${l.at})`)}.`);
  const hits = {}; for (const l of of('HIT')) { const m = /^(.*) x(\d+) -(\d+)/.exec(l.s); if (m) { const h = hits[m[1]] ||= [0, 0]; h[0] += +m[2]; h[1] += +m[3]; } } say(`Damage taken: ${Object.entries(hits).sort((a, b) => b[1][1] - a[1][1]).map(([k, h]) => `${k} ${h[1]} in ${h[0]} hits`).join(', ') || 'none'}.`);
  const wr = of('WRECK'); say(`Wrecks: ${list(wr, (l) => `${l.s.split(',')[0]} (${l.at})`, 14) || 'none'}.`);
  const banked = of('BANKED'); say(`Brought home ${banked.reduce((a, l) => a + +l.s.split(' ')[0], 0)} gems in ${banked.length} trips. Rent: ${list(of('RENT').filter((l) => !/^Rent in/.test(l.s)), (l) => `${l.s} (${l.at})`, 6) || 'none'}.`); if (of('COUNTDOWN').length) say(`Countdowns: ${list(of('COUNTDOWN'), (l) => `${l.s} (${l.at})`)}.`);
  out.push('', 'MINUTE  HULL (low)  SHIELD(low)  ABOARD  BANK  MINED  FPS(low)  SHIP                      WORLDS                      WHERE');
  const by = new Map(); for (const l of snaps) { const k = Math.floor(l.t / 60), m = /^\S+ (.*?) \| hull (-?\d+)\/(\d+) shield (-?\d+)\/(\d+).*?\| aboard (\S+) bank (\S+) mined (\S+) \| (.*?) \| worlds (.*?) \| near .*\| fps (\S+)/.exec(l.s); if (m) by.set(k, [...(by.get(k) || []), m]); }
  const step = by.size > 24 ? 2 : 1; for (const [k, a] of by) { if (k % step) continue; const m = a.at(-1), low = (i) => Math.min(...a.map((q) => +q[i]).filter(Number.isFinite)); out.push([String(k).padStart(6), `${low(2)}/${m[3]}`.padStart(11), `${low(4)}/${m[5]}`.padStart(12), m[6].padStart(7), m[7].padStart(5), m[8].padStart(6), String(low(11)).padStart(9), ' ' + m[9].padEnd(25), m[10].padEnd(27), m[1]].join(' ')); }
  const warns = {}; for (const l of g) if (l.w) (warns[l.w] ||= []).push(l); out.push('', `WARNINGS ${Object.values(warns).flat().length}`);
  for (const [k, a] of Object.entries(warns).sort((x, y) => y[1].length - x[1].length)) { out.push(`  ${k} x${a.length}`); for (const l of a.slice(0, 5)) out.push(`    ${l.at}  ${l.s}`); if (a.length > 5) out.push(`    also at ${a.slice(5, 20).map((l) => l.at).join(' ')}`); }
  return out.join('\n');
}
export function story(text, which) { const g = parse(text); if (!g.length) return 'No game in this log.'; const n = which === 'all' ? 0 : +which || g.length, short = g.map((x, k) => `  ${k + 1}  ${x[0].s.split(' | ')[0]}  ${x.at(-1).at}  ${x.filter((l) => l.w).length} warnings  ${(x.find((l) => l.k === 'END')?.s || 'no end').split(',')[0]}`);
  return (g.length > 1 ? `${g.length} GAMES\n${short.join('\n')}\n\n` : '') + g.map((x, k) => [x, k + 1]).filter(([, k]) => !n || k === n).map(([x, k]) => tell(x, k)).join('\n\n\n'); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { if (!process.argv[2]) { console.log('usage: node tools/readlog.mjs log.txt [game number | all]'); process.exit(1); } console.log(story(fs.readFileSync(process.argv[2], 'utf8'), process.argv[3])); }
