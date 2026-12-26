// The shared arena itself, without any network code: server.mjs (local) and server/worker.js (Cloudflare) both run it.
import {newWorld, addShip, addBot, place, step, DT, PROTO} from '../sim.js';

export const MAX_PLAYERS = 12;
const REMATCH = 15;
const ORDERS = ['spend', 'evolve', 'build', 'research'];

// only these controls, only in these shapes
export function clean(m) {
  const out = {};
  if (!m || typeof m !== 'object') return out;
  if (Number.isFinite(m.turn)) out.turn = Math.max(-1, Math.min(1, m.turn));
  if (Number.isFinite(m.aim)) out.aim = m.aim;
  for (const k of ['thrust', 'fire', 'laser', 'rally', 'place']) out[k] = m[k] ? 1 : 0;   // (place: set the carried harvester down; only a base-mode world has one to carry)
  for (const k of ORDERS) if (typeof m[k] === 'string' && m[k].length < 20) out[k] = m[k];
  return out;
}

// late: someone who arrives when the match is well along gets a fresh one beside it (the public arena; a private room is for friends, so there it is off)
export const LATE = 180, MAX_MATCHES = 4;
export function createArena({bots = 3, seed = Date.now() % 100000, late = false} = {}) {
  let count = 0, acc = 0, last = null;
  const players = new Set(); // {id, name, input, send, match}
  const matches = [];
  const enter = (m, p) => { p.match = m; m.players.add(p); const s = addShip(m.w, p.id); s.name = p.name; place(m.w, s); };
  const deal = (m) => {
    m.w = newWorld(seed++); for (let i = 0; i < bots; i++) addBot(m.w);
    const who = [...m.players]; m.players.clear(); for (const p of who) enter(m, p);
    m.over = 0; m.events = []; m.ticks = 0;
    return m;
  };
  const open = () => { const m = deal({players: new Set()}); matches.push(m); return m; };
  const drop = (m) => matches.splice(matches.indexOf(m), 1);
  const along = (m) => !m.w.winner && (m.w.t >= LATE || !!m.w.lead || !!m.w.alone); // a finished match deals again in seconds: that wait is short enough
  const pick = () => {
    if (!late) return matches[0];
    const m = matches.find((q) => q.players.size && !q.w.winner && !along(q)) || matches.find((q) => !along(q));
    if (m) return m;
    const empty = matches.find((q) => !q.players.size);
    if (empty) return deal(empty);
    return matches.length < MAX_MATCHES ? open() : matches[matches.length - 1];
  };
  open();
  return {
    world: () => matches[0].w,
    size: () => players.size,
    // send(text) delivers to this player; returns null when the arena is full
    join(send) {
      if (players.size >= MAX_PLAYERS) return null;
      const busy = matches.some((q) => q.players.size && along(q));
      const p = {id: 'p' + ++count, name: 'Captain ' + count, input: {}, send};
      const m = pick();
      players.add(p); enter(m, p);
      send(JSON.stringify(late && busy && !along(m) && m.players.size === 1 ? {id: p.id, fresh: true, v: PROTO} : {id: p.id, v: PROTO}));
      return {
        message(text) {
          try {
            const next = clean(JSON.parse(text));
            if (!p.used) for (const k of ORDERS) next[k] ??= p.input[k]; // a tap is not lost when two messages arrive between steps
            p.input = next; p.used = false;
          } catch { /* not ours */ }
        },
        leave() {
          if (!players.delete(p)) return;
          const {w} = p.match; p.match.players.delete(p);
          w.ships = w.ships.filter((s) => s.id !== p.id);
          w.worlds = w.worlds.filter((q) => q.home !== p.id); // their crashpad leaves with them: it is not a free world for the win
          for (const q of w.worlds) { if (q.owner === p.id) { q.owner = q.home = null; q.pop = 0; q.levels = {}; q.stock = 0; } delete q.claim[p.id]; }
          if (!p.match.players.size && matches.length > 1) drop(p.match);
        },
      };
    },
    // call about 60 times a second with the time in seconds; the world goes out 20 times a second
    tick(now) {
      acc = Math.min(.25, acc + (last === null ? 0 : now - last)); last = now;
      while (acc >= DT) {
        acc -= DT;
        for (const m of [...matches]) {
          const w = m.w, inputs = {}; for (const p of m.players) inputs[p.id] = p.input;
          step(w, inputs); m.events.push(...w.events);
          // orders act once; a held upgrade key stays in the input, and sim.js spends one point per press of it
          for (const p of m.players) { p.used = true; delete p.input.evolve; delete p.input.build; delete p.input.research; }
          if (w.winner) {
            if ((m.over += DT) > REMATCH) {
              const to = late && matches.find((q) => q !== m && !q.w.winner && !along(q)); // captains from a finished match join one that has just begun
              if (to) { for (const p of m.players) enter(to, p); drop(m); } else deal(m);
              continue;
            }
            w.next = Math.ceil(REMATCH - m.over); // the page counts it down
          }
          if (++m.ticks % 3 === 0 && m.players.size) {
            const slim = {...w, events: m.events, giants: w.giants.map(({parts, ...G}) => G)};   // a giant's parts are the same objects as its rocks: sent once, not twice
            const msg = JSON.stringify({w: slim}, (k, v) => k === 'link' || k === 'shell' ? undefined : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v); m.events = [];   // the necks only matter to the server; numbers to 2 decimals
            for (const p of m.players) p.send(msg);
          }
        }
      }
    },
  };
}
