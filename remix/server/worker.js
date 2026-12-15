// Broke Astro Miner Simulator shared arena on Cloudflare: one Durable Object per arena runs sim.js; /play is the public arena,
// /play?room=CODE a private one. Same messages as server.mjs.
import {createArena} from './arena.js';

const ORIGINS = [/^https:\/\/rj45thompson\.github\.io$/, /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/];
const MAX_MESSAGE = 512, RATE = 60, BURST = 120; // the page sends its controls 20 times a second
const IDLE = 60e3; // a page that says nothing for a minute is dropped, so an arena does not run for nobody

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/health') return new Response('ok');
    const room = u.searchParams.get('room') || 'arena';
    if (u.pathname !== '/play' || !/^([A-Z0-9]{3,8}|arena)$/.test(room)) return new Response('Broke Astro Miner Simulator arena server', {status: 404});
    if (!ORIGINS.some((r) => r.test(req.headers.get('Origin') || ''))) return new Response('forbidden origin', {status: 403});
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', {status: 426});
    return env.ARENAS.get(env.ARENAS.idFromName(room)).fetch(req);
  },
};

export class Arena {
  constructor() { this.arena = null; this.timer = null; this.socks = new Set(); }

  async fetch(req) {
    this.arena ||= createArena({late: !new URL(req.url).searchParams.has('room')}); // the public arena starts late arrivals in a fresh match; a private room does not
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    const player = this.arena.join((text) => { try { ws.send(text); } catch {} });
    if (!player) { ws.close(1013, 'arena full'); return new Response(null, {status: 101, webSocket: client}); }
    const sock = {ws, tokens: BURST, at: Date.now()};
    const gone = () => {
      if (!this.socks.delete(sock)) return;
      player.leave();
      if (!this.socks.size) { clearInterval(this.timer); this.timer = this.arena = null; } // the next captain gets a new match
    };
    sock.drop = (why) => { try { ws.close(1008, why); } catch {} gone(); };
    this.socks.add(sock);
    ws.addEventListener('close', gone);
    ws.addEventListener('error', gone);
    ws.addEventListener('message', (e) => {
      const now = Date.now();
      sock.tokens = Math.min(BURST, sock.tokens + (now - sock.at) * RATE / 1000);
      sock.at = now;
      if (--sock.tokens < 0 || typeof e.data !== 'string' || e.data.length > MAX_MESSAGE) return sock.drop('too much');
      player.message(e.data);
    });
    this.timer ||= setInterval(() => {
      const t = Date.now();
      for (const s of this.socks) if (t - s.at > IDLE) s.drop('idle');
      this.arena?.tick(t / 1000);
    }, 1000 / 60);
    return new Response(null, {status: 101, webSocket: client});
  }
}
