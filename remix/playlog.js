// The play log (RJ 12-30: "make sure logging is on so you can read my games and check for bugs"). Always on. It only WATCHES the world: it changes nothing in it and rolls no dice.
// The last 5 games are kept in this browser (localStorage: astroLogs is the list, astroLog.<id> one game each). Nothing is ever sent by itself: SEND MY GAME LOG (pause menu, end screen)
// hands the text to the phone's share sheet or the clipboard. tools/readlog.mjs turns the text into a one page story.
// One line is "m:ss KIND words". A line that starts with WARNING is what a player calls a bug:
//   NOT-TAKEN paid at a world and did not get it      CANT-PAY  over someone's world with gems somewhere and nothing was paid    PAID-IN-FULL  all paid, still not yours
//   STUCK     thrusting for 3 s and not getting on    STOPPED   the stick is pushed and the game does not run                    NAN           a number is broken
//   HITCH     frames over 100 ms                      ERROR     a page error                                                     UNTOUCHED     a minute under fire without a scratch
//   DEAD-BUTTON  a press that changed nothing         FROZEN    a rival that does not move for 20 s                              OUTSIDE       a ship outside the world
//   ARROW     an arrow at the edge that points at nothing
// The inputs are noted twice a second (IN line). That is for reading, not for a replay: an exact replay needs every step's stick value, and sin/cos differ in the last digit between browsers.
export const KEEP = 5, MOST_LINES = 1500, SNAP = 10;
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, R = Math.round;
export function createPlayLog({S, store = {}}) {
  let lines = [], id = '', T = 0, dropped = 0, dirty = false, live = false, st = null, ms = 0, savedAt = 0, frames = 0, frameMs = 0, warned = {}; const early = [];   // errors from before the match starts
  const read = (k) => { try { return store[k]; } catch { return undefined; } };
  const put = (s) => {
    if (!live) return; lines.push(`${clock(T)} ${s}`); dirty = true;
    if (lines.length > MOST_LINES) { const k = lines.findIndex((l, i) => i > 0 && !/ (WARNING|WORLD|PAY|BUY|WRECK|END) /.test(l)); lines.splice(k > 0 ? k : 1, 1); dropped++; }
  };
  const warn = (kind, s, gap = 0) => { if (gap && ms - (warned[kind] ?? -1e9) < gap * 1000) return; warned[kind] = ms; put(`WARNING ${kind} ${s}`); };
  const mine = () => lines.join('\n') + (dropped ? `\n(${dropped} older lines dropped)` : '');
  const ids = () => { try { const a = JSON.parse(read('astroLogs') || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
  const drop = (k) => { try { delete store['astroLog.' + k]; } catch { /* blocked */ } };
  const save = () => {
    if (!dirty || !live) return; dirty = false; savedAt = ms;
    for (let n = 0; n < KEEP; n++) try { store['astroLog.' + id] = mine(); return; } catch { const l = ids(), old = l.find((k) => k !== id); if (!old) return; drop(old); try { store.astroLogs = JSON.stringify(l.filter((k) => k !== old)); } catch { return; } }   // the browser's room is full: the oldest game goes
  };
  // who is who in words
  const name = (w, me, k) => k == null ? 'nobody' : k === me.id ? 'YOU' : k === 'scrap' ? 'the drone' : k === 'repo' ? 'repo men' : (w.ships.find((s) => s.id === k)?.name || String(k)).replace(/^BOT /, '');
  const place = (w, me, o) => { let b = null, d = 1e9; for (const p of w.worlds) { const k = S.dist(p, o) - p.r; if (k < d) { d = k; b = p; } } return b ? `${d < S.REACH ? 'over' : R(d) + ' from'} ${b.name} (${name(w, me, b.owner)})` : 'nowhere'; };
  const count = (w, me) => w.ships.map((s) => `${name(w, me, s.id)} ${w.worlds.filter((p) => p.owner === s.id).length}`).join(', ');
  const need = (w, s, p) => { try { return S.need(w, s, p); } catch { return '?'; } };
  const ship = (s) => `${S.CLASSES[s.cls]?.name || s.cls} ${S.STATS.map((k) => s.stat[k]).join('')}`;
  const size = (s) => { try { return S.stats(s); } catch { return {hullMax: 1, shieldMax: 1, cost: 0}; } };
  const flushHits = () => { for (const [by, h] of Object.entries(st.hits)) put(`HIT ${by} x${h.n} -${R(h.d)}, hull ${R(st.hp)}/${R(st.hullMax)} shield ${R(st.shield)}`); st.hits = {}; };
  const endRun = (w, me, key, taken) => {
    const r = st.runs.get(key), p = w.worlds.find((q) => q.id === r.p), s = w.ships.find((q) => q.id === r.s); st.runs.delete(key); if (!p || !s) return;
    const n = taken ? r.all : `${r.now}/${need(w, s, p)}`, you = s.id === me.id, why = taken ? 'TAKEN' : r.wreck ? 'stopped: wrecked' : !r.bar ? `stopped: no gems aboard${you ? `, bank ${R(s.bank || 0)}` : ''}` : S.dist(p, s) > p.r + S.REACH ? `stopped: flew off with ${r.bar} aboard` : `stopped: still there with ${r.bar} aboard`;
    put(`PAY ${name(w, me, s.id)} -> ${p.name} (${taken ? 'was ' : ''}${name(w, me, r.owner)}): +${r.n} gems, ${n} paid (need was ${r.need0}), ${why}`);
    if (you && !taken) warn('NOT-TAKEN', `${p.name}: ${n} paid, still ${name(w, me, p.owner)}, ${why}`);
  };
  const log = {
    get lines() { return lines; }, get live() { return live; }, put, warn, save,
    /** a game starts: head is one line about the page and the device */
    begin(head, w, me) {
      if (live) return; live = true; T = w.t; lines = []; dropped = 0; id = `${Date.now().toString(36)}${Math.floor((w.seed || 0) % 1296).toString(36)}`;
      const l = ids(); while (l.length >= KEEP) drop(l.shift()); l.push(id); try { store.astroLogs = JSON.stringify(l); } catch { /* blocked: this page's own log still works */ }
      st = {hits: {}, hitAt: 0, runs: new Map(), claims: new Map(), owners: new Map(), over: null, shots: [], near: new WeakSet(), nearN: 0, lossAt: w.t, hp: me.hp, shield: me.shield, bar: me.bar, hullMax: 1, low: {}, bank: 0, bankAt: 0, snapAt: w.t, inAt: w.t, ins: '', cls: new Map(), deaths: new Map(), kills: 0, spot: new Map(), stuck: null, count: [null, null], took: 0, least: 1, wrecks: 0, mined: me.earned || 0, stepAt: 0, own: {shots: 0, beams: 0}, mission: '', press: null};
      for (const p of w.worlds) st.owners.set(p.id, p.owner); for (const s of w.ships) { st.cls.set(s.id, s.cls); st.deaths.set(s.id, s.deaths || 0); } st.kills = me.kills || 0;
      put(`GAME ${head}`); put(`START ${place(w, me, me)}, ${w.ships.length} captains, ${w.worlds.length} worlds`); for (const s of early.splice(0)) put(`WARNING ERROR before the start: ${String(s).slice(0, 300)}`); dirty = true; save();
    },
    /** after every step of the world, before its events are thrown away */
    step(w, me, input = {}, note = null) {
      if (!live || !me) return; if (w.t - T > 2) st.spot.clear(); T = w.t;   // (a test that jumps in time has nobody standing still)
      st.stepAt = ms;
      const m = size(me), up = me.hp > 0; st.hullMax = m.hullMax;
      // broken numbers, ships outside
      for (const s of w.ships) { if (![s.x, s.y, s.vx, s.vy, s.a, s.hp, s.shield, s.energy, s.bar].every(Number.isFinite)) warn('NAN', `${name(w, me, s.id)} x ${s.x} y ${s.y} v ${s.vx},${s.vy} a ${s.a} hp ${s.hp} sh ${s.shield} en ${s.energy} aboard ${s.bar}`, 10); else if (s.x < 0 || s.y < 0 || s.x > S.W || s.y > S.H) warn('OUTSIDE', `${name(w, me, s.id)} at ${R(s.x)},${R(s.y)}`, 10); }
      if (me.bank != null && !Number.isFinite(me.bank)) warn('NAN', `bank ${me.bank}`, 10);
      // events that say it in words already
      for (const e of w.events) {
        if (e.by !== me.id) continue;
        if (e.k === 'hurt') st.hurt = 1; else if (e.k === 'shot') st.own.shots++;
        else if (e.k === 'pay') { const p = w.worlds.find((q) => q.x === e.x && q.y === e.y); if (p?.owner === me.id) { st.bank++; st.bankAt = w.t; st.bankP = p.name; } }
        else if (['raid', 'rent', 'due', 'paid'].includes(e.k)) put(`RENT ${e.text}`);
        else if (['lost', 'gift', 'built', 'hunt', 'left', 'respite', 'stopped'].includes(e.k)) put(`NEWS ${e.text || e.k}`);
        else if (['scrapwarn', 'scrappop', 'learned', 'hdown', 'halarm', 'hplace', 'armor', 'point'].includes(e.k)) put(`NEWS ${e.k}`);
      }
      if (me.beam) st.own.beams++;
      if (st.bank && w.t - st.bankAt > 1.2) { put(`BANKED ${st.bank} at ${st.bankP}, bank ${R(me.bank || 0)}, aboard ${me.bar}`); st.bank = 0; }
      // damage, and by whom: a shot that ended on the ship in this very step has life 0 (online only the name is known)
      const lost = st.hp + st.shield - me.hp - me.shield;
      if (st.hurt && lost > .01) {
        const b = st.shots.filter((q) => q.life === 0 && q.by !== me.id && S.dist(q, me) < 70).sort((q, r) => S.dist(q, me) - S.dist(r, me))[0];
        const by = b ? b.by === 'scrap' ? 'the drone' : `${name(w, me, b.by)} ${!b.auto ? 'gun' : Math.abs(Math.hypot(b.vx, b.vy) - 420) < 5 ? 'TOWER' : 'guard ship'}` : !w.rts && me.lastBy ? name(w, me, me.lastBy) : w.t - me.struck < .3 ? me.striker : 'a rock';
        const h = st.hits[by] ||= {n: 0, d: 0}; h.n++; h.d += lost; st.hitAt = w.t; st.hitFrom ??= w.t; st.took += lost; st.lossAt = w.t; st.nearN = 0; st.least = Math.min(st.least, me.hp / m.hullMax);
      }
      st.hurt = 0; st.hp = me.hp; st.shield = me.shield;
      for (const [k, on, off] of [['shield gone', me.shield <= 0, me.shield > m.shieldMax * .5], ['hull under 30 %', me.hp < m.hullMax * .3, me.hp > m.hullMax * .5]]) { if (on && up && !st.low[k]) { st.low[k] = 1; put(`LOW ${k}: hull ${R(me.hp)}/${R(m.hullMax)}, ${place(w, me, me)}`); } else if (off) st.low[k] = 0; }
      if (st.hitFrom != null && (w.t - st.hitAt > 2 || w.t - st.hitFrom > 8 || !up)) { flushHits(); st.hitFrom = null; }
      for (const b of w.shots) if (b.by !== me.id && !b.atGuard && !st.near.has(b) && up && S.dist(b, me) < 60) { st.near.add(b); st.nearN++; }
      if (w.t - st.lossAt > 60) { if (st.nearN >= 15) warn('UNTOUCHED', `${st.nearN} shots came close in ${R(w.t - st.lossAt)} s and none hurt${me.safe > 0 ? ', protection is on' : ''}`); st.lossAt = w.t; st.nearN = 0; }
      st.shots = w.shots;
      // wrecks, kills, new ships
      for (const s of w.ships) {
        const d = s.deaths || 0, was = st.deaths.get(s.id);
        if (was !== undefined && d > was) { put(`WRECK ${name(w, me, s.id)} by ${w.t - s.struck < .3 ? s.striker : s.lastBy ? name(w, me, s.lastBy) : 'a rock'}${s.id === me.id ? `, ${st.bar} gems aboard lost` : ''}, ${place(w, me, s)}`); if (s.id === me.id) st.wrecks++; for (const r of st.runs.values()) if (r.s === s.id) r.wreck = 1; }
        st.deaths.set(s.id, d); if (st.cls.get(s.id) !== s.cls) { if (st.cls.has(s.id)) put(`SHIP ${name(w, me, s.id)} flies a ${ship(s)}`); st.cls.set(s.id, s.cls); }
        if (s.bot && s.hp > 0 && !s.out) { const o = st.spot.get(s.id); if (!o || S.dist(o, s) > 20) st.spot.set(s.id, {x: s.x, y: s.y, t: w.t}); else if (w.t - o.t > 20) { warn('FROZEN', `${name(w, me, s.id)} has not moved for 20 s, ${place(w, me, s)}, aboard ${s.bar}`); o.t = w.t + 40; } } else st.spot.delete(s.id);
      }
      // worlds: who pays what, and who gets them
      for (const p of w.worlds) {
        const was = st.owners.get(p.id), old = st.claims.get(p.id) || {}, moved = was !== undefined && was !== p.owner; st.owners.set(p.id, p.owner);
        for (const k in p.claim) if (p.claim[k] > (old[k] || 0)) { const s = w.ships.find((q) => q.id === k), key = p.id + '|' + k, r = st.runs.get(key) || {p: p.id, s: k, n: 0, owner: p.owner, need0: s ? need(w, s, p) : '?'}; r.n += p.claim[k] - (old[k] || 0); r.now = r.all = p.claim[k]; r.t = w.t; r.bar = s?.bar || 0; st.runs.set(key, r); if (k === me.id && st.over) st.over.paid = 1; }
        if (moved) {
          if (p.owner) { const key = p.id + '|' + p.owner, r = st.runs.get(key) || {p: p.id, s: p.owner, n: 0, all: old[p.owner] || 0, owner: was, need0: '?'}; r.n++; r.all++; r.owner = was; st.runs.set(key, r); endRun(w, me, key, true); if (st.over && p.owner === me.id) st.over.paid = 1; }
          put(`WORLD ${p.name}: ${name(w, me, was)} -> ${name(w, me, p.owner)}. Worlds now: ${count(w, me)}`);
        }
        if (old[me.id] && !p.claim[me.id] && !moved) put(`NEWS your payment at ${p.name} has run out`);
        if (p.claim[me.id] >= need(w, me, p) && p.owner !== me.id) warn('PAID-IN-FULL', `${p.name}: ${p.claim[me.id]}/${need(w, me, p)} paid, still ${name(w, me, p.owner)}`, 20);
        st.claims.set(p.id, {...p.claim});
      }
      for (const [key, r] of st.runs) if (w.t - r.t > 1.2) endRun(w, me, key, false);
      const p = up ? w.worlds.find((q) => q.owner !== me.id && S.dist(q, me) < q.r + S.REACH) : null;
      if (st.over && st.over.p !== p) { const o = st.over, sec = w.t - o.t; st.over = null; if (!o.paid && sec > 1.3 && o.p.owner !== me.id) { const s = `${o.p.name} (${name(w, me, o.p.owner)}) for ${sec.toFixed(1)} s, it costs ${need(w, me, o.p)}, nothing paid: aboard ${me.bar}, bank ${R(me.bank || 0)}`; if (me.bar || me.bank > 0) warn('CANT-PAY', 'over ' + s); else put('OVER ' + s); } }
      if (p && !st.over) st.over = {p, t: w.t, paid: 0};
      st.bar = me.bar;
      // countdowns, the end
      [w.lead, w.alone].forEach((c, n) => { const k = c?.id || null; if (k !== st.count[n]) { put(k ? `COUNTDOWN ${name(w, me, k)} ${n ? 'is the only one with a world' : 'holds most worlds'}: ${R(c.left)} s` : `COUNTDOWN of ${name(w, me, st.count[n])} is over`); st.count[n] = k; } });
      // stuck: the engine is on and the ship gets nowhere
      if (input.thrust && up) { if (!st.stuck || S.dist(st.stuck, me) > 14) st.stuck = {x: me.x, y: me.y, t: w.t}; else if (w.t - st.stuck.t > 3) { const o = w.rocks.reduce((b, q) => { const d = S.dist(q, me) - q.r; return d < b ? d : b; }, 1e9); warn('STUCK', `thrusting 3 s at ${R(me.x)},${R(me.y)} speed ${R(Math.hypot(me.vx, me.vy))}, ${place(w, me, me)}, nearest rock ${R(o)}, a ${me.a.toFixed(2)}`); st.stuck.t = w.t + 10; } } else st.stuck = null;
      if (note && note.mission !== st.mission && note.mission) put(`MISSION ${st.mission = note.mission}`);
      // inputs twice a second: 0-7 the way the ship is told to face (0 right, 2 down), l r a turn, . nothing; ^ thrust, f fire, m mine
      if (w.t >= st.inAt) { st.inAt = w.t + .5; st.ins += (input.aim != null ? (R(input.aim / .7854) + 8) % 8 : input.turn > .1 ? 'r' : input.turn < -.1 ? 'l' : '.') + (input.thrust ? '^' : '') + (input.fire ? 'f' : '') + (input.laser ? 'm' : '') + ' '; }
      if (w.t >= st.snapAt) {
        st.snapAt = w.t + SNAP; const foes = w.ships.filter((s) => s !== me && s.hp > 0 && S.dist(s, me) < 700).map((s) => `${name(w, me, s.id)} ${R(S.dist(s, me))}`), men = w.drones.filter((d) => d.repo && d.hp > 0).length;
        put(`SNAP ${R(me.x)},${R(me.y)} ${place(w, me, me)} | hull ${R(me.hp)}/${R(m.hullMax)} shield ${R(me.shield)}/${R(m.shieldMax)} energy ${R(me.energy)}${me.safe > 0 ? ` safe ${R(me.safe)}` : ''} | aboard ${me.bar} bank ${R(me.bank || 0)} mined ${R((me.earned || 0) - st.mined)} | ${ship(me)} | worlds ${count(w, me)} | near ${foes.join(', ') || 'nobody'}${men ? `, ${men} repo men` : ''} | fps ${frameMs ? R(1000 * frames / frameMs) : '-'}`);
        if (st.ins) put(`IN ${st.ins.trim()}`); st.ins = ''; frames = frameMs = 0;
      }
      if (w.winner && !st.done) log.end(w, me, `${name(w, me, w.winner)} ${w.winner === me.id ? 'WIN' : 'wins'} (${w.why})`); else if (me.out && !st.done) log.end(w, me, 'YOU ARE OUT'); else if (!w.winner && !me.out) st.done = 0;
    },
    end(w, me, how) { st.done = 1; if (Object.keys(st.hits).length) flushHits(); put(`END ${how}, worlds ${count(w, me)}, damage taken ${R(st.took)}, lowest hull ${R(st.least * 100)} %, wrecked ${st.wrecks} times, wrecked others ${(me.kills || 0) - st.kills} times, mined ${R((me.earned || 0) - st.mined)}, bank ${R(me.bank || 0)}, ${ship(me)}`); save(); },
    /** every drawn frame: real milliseconds, and what the page is doing. c: {runs: the match should be moving, pushed, edges, w, h, sig} */
    frame(d, c = {}) {
      ms += d; if (!live) return;
      if (c.runs) { frames++; frameMs += d; if (d > 100) { st.slow = (st.slow || 0) + 1; st.slowMost = Math.max(st.slowMost || 0, d); st.slowAt ??= ms; } }
      if (st.slow && ms - st.slowAt > 5000) { warn('HITCH', `${st.slow} frame${st.slow > 1 ? 's' : ''} over 100 ms, the longest ${R(st.slowMost)} ms`); st.slow = 0; st.slowMost = 0; st.slowAt = null; }
      if (c.runs && c.pushed && ms - st.stepAt > 3000) warn('STOPPED', 'the stick is pushed and the match does not run', 20);
      for (const e of c.runs && c.edges || []) if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || e.x < -20 || e.y < -20 || e.x > c.w + 20 || e.y > c.h + 20) warn('ARROW', `${e.kind} ${e.name || ''} drawn at ${R(e.x)},${R(e.y)} of ${c.w}x${c.h}`, 20);
      const q = st.press; if (q && ms - q.t > 700) { st.press = null; if (c.sig && c.sig + '|' + st.own.shots + '|' + st.own.beams === q.sig && q.watch) { q.why ? put(`PRESS ${q.name} did nothing: ${q.why}`) : warn('DEAD-BUTTON', q.name); } }
      if (dirty && ms - savedAt > 5000) save();
    },
    /** a finger on a button. watch: a press of it must change something; why: a known reason why it cannot now */
    press(name, sig, watch, why = '', where = '') { if (!live) return; put(`PRESS ${name}${where ? ', ' + where : ''}`); st.press = {name, t: ms, watch, why, sig: sig + '|' + st.own.shots + '|' + st.own.beams}; },
    bought(id, ok, why, cost, purse, at) { if (!live) return; st.press = null; put(`BUY ${id} ${ok ? `for ${cost}, left ${R(purse)}` : `REFUSED: ${why}, have ${R(purse)}`}, ${at}`); },
    error(s) { if (!live) { if (early.length < 5) early.push(s); return; } warn('ERROR', String(s).replace(/\s+/g, ' ').slice(0, 300), 1); },
    where: (w, me) => place(w, me, me),
    /** all games kept, the newest last */
    text() { save(); const l = ids().filter((k) => k !== id || !live).map((k) => read('astroLog.' + k)).filter(Boolean); if (live) l.push(mine()); return `ASTRO MINER GAME LOG, ${l.length} game${l.length === 1 ? '' : 's'}\n\n${l.join('\n\n')}\n`; },
  };
  return log;
}
/** the phone's share sheet with a text file, else the clipboard. Says what happened: shared, copied, closed (the player closed the sheet) or failed */
export async function sendLog(text, {nav = globalThis.navigator, doc = globalThis.document, sheet = true} = {}) {
  try { const f = new File([text], 'astro-miner-log.txt', {type: 'text/plain'}); if (sheet && nav.share && nav.canShare?.({files: [f]})) { await nav.share({files: [f], title: 'Astro Miner game log'}); return 'shared'; } } catch (e) { if (e?.name === 'AbortError') return 'closed'; }
  try { await nav.clipboard.writeText(text); return 'copied'; } catch { /* not allowed inside a frame: the old way */ }
  const a = doc.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0'; doc.body.appendChild(a); a.select(); let ok = false; try { ok = doc.execCommand('copy'); } catch { /* no way left */ } a.remove(); return ok ? 'copied' : 'failed';
}
