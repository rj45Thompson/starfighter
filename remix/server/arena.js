// The shared arena itself, without any network code: server.mjs (local) and server/worker.js (Cloudflare) both run it.
import {newWorld, addShip, addBot, place, step, DT} from '../sim.js';

export const MAX_PLAYERS = 12;
const REMATCH = 15;
const ORDERS = ['spend', 'evolve', 'build', 'research'];

// only these controls, only in these shapes
export function clean(m) {
  const out = {};
  if (!m || typeof m !== 'object') return out;
  if (Number.isFinite(m.turn)) out.turn = Math.max(-1, Math.min(1, m.turn));
  if (Number.isFinite(m.aim)) out.aim = m.aim;
  for (const k of ['thrust', 'fire', 'laser', 'rally']) out[k] = m[k] ? 1 : 0;
  for (const k of ORDERS) if (typeof m[k] === 'string' && m[k].length < 20) out[k] = m[k];
  return out;
}

export function createArena({bots = 3, seed = Date.now() % 100000} = {}) {
  let w, count = 0, events = [], over = 0, acc = 0, ticks = 0, last = null;
  const players = new Set(); // {id, name, input, send}
  const enter = (p) => { const s = addShip(w, p.id); s.name = p.name; place(w, s); };
  const deal = () => { w = newWorld(seed++); for (let i = 0; i < bots; i++) addBot(w); for (const p of players) enter(p); over = 0; };
  deal();
  return {
    world: () => w,
    size: () => players.size,
    // send(text) delivers to this player; returns null when the arena is full
    join(send) {
      if (players.size >= MAX_PLAYERS) return null;
      const p = {id: 'p' + ++count, name: 'Captain ' + count, input: {}, send};
      players.add(p); enter(p);
      send(JSON.stringify({id: p.id}));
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
          w.ships = w.ships.filter((s) => s.id !== p.id);
          w.worlds = w.worlds.filter((q) => q.home !== p.id); // their crashpad leaves with them: it is not a free world for the win
          for (const q of w.worlds) { if (q.owner === p.id) { q.owner = q.home = null; q.pop = 0; q.levels = {}; q.stock = 0; } delete q.claim[p.id]; }
        },
      };
    },
    // call about 60 times a second with the time in seconds; the world goes out 20 times a second
    tick(now) {
      acc = Math.min(.25, acc + (last === null ? 0 : now - last)); last = now;
      while (acc >= DT) {
        acc -= DT;
        const inputs = {}; for (const p of players) inputs[p.id] = p.input;
        step(w, inputs); events.push(...w.events);
        // orders act once; a held upgrade key stays in the input, and sim.js spends one point per press of it
        for (const p of players) { p.used = true; delete p.input.evolve; delete p.input.build; delete p.input.research; }
        if (w.winner) { if ((over += DT) > REMATCH) deal(); else w.next = Math.ceil(REMATCH - over); } // the page counts it down
        if (++ticks % 3 === 0 && players.size) {
          const msg = JSON.stringify({w: {...w, events}}); events = [];
          for (const p of players) p.send(msg);
        }
      }
    },
  };
}
