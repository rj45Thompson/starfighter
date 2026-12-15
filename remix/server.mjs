// Ember Reach shared arena: the same sim.js as solo play, run here; players send controls and receive the world.
// Local by default (127.0.0.1). `node server.mjs` then open http://127.0.0.1:8787/?online=1 in two windows.
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {newWorld, addShip, addBot, place, step, DT} from './sim.js';
import {FILES as PICTURES, SCALE} from './art.js';

const FILES = {'/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/sim.js': ['sim.js', 'text/javascript'], '/sound.js': ['sound.js', 'text/javascript'], '/art.js': ['art.js', 'text/javascript']};
for (const set of Object.keys(SCALE)) for (const name of PICTURES) FILES[`/art/${set}/${name}.webp`] = [`art/${set}/${name}.webp`, 'image/webp'];
const MAX_PLAYERS = 12, REMATCH = 15;
const ORDERS = ['spend', 'evolve', 'build', 'research'];

// only these controls, only in these shapes
function clean(m) {
  const out = {};
  if (!m || typeof m !== 'object') return out;
  if (Number.isFinite(m.turn)) out.turn = Math.max(-1, Math.min(1, m.turn));
  if (Number.isFinite(m.aim)) out.aim = m.aim;
  for (const k of ['thrust', 'fire', 'rally']) out[k] = m[k] ? 1 : 0;
  for (const k of ['spend', 'evolve', 'build', 'research']) if (typeof m[k] === 'string' && m[k].length < 20) out[k] = m[k];
  return out;
}
// the little of RFC 6455 a text game needs
function frame(text) {
  const data = Buffer.from(text), n = data.length;
  const head = n < 126 ? Buffer.from([129, n]) : n < 65536 ? Buffer.from([129, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([129, 127, 0, 0, 0, 0]), Buffer.from([n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255])]);
  return Buffer.concat([head, data]);
}
function reader(socket, onText) {
  let buf = Buffer.alloc(0);
  socket.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 2) {
      const op = buf[0] & 15; let n = buf[1] & 127, at = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; }
      if (n === 127 || n > 4096 || !(buf[1] & 128)) return socket.destroy(); // controls are tiny and masked
      if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) body[i] ^= mask[i % 4];
      buf = buf.subarray(at + 4 + n);
      if (op === 8) return socket.end(Buffer.from([136, 0]));
      if (op === 1) onText(body.toString());
    }
  });
}

export function serve({port = 8787, host = '127.0.0.1', bots = 3, seed = Date.now() % 100000} = {}) {
  let w, count = 0, events = [], over = 0;
  const players = new Map(); // socket -> {id, name, input}
  const enter = (p) => { const s = addShip(w, p.id); s.name = p.name; place(w, s); };
  const deal = () => { w = newWorld(seed++); for (let i = 0; i < bots; i++) addBot(w); for (const p of players.values()) enter(p); over = 0; };
  deal();
  const server = createServer((req, res) => {
    const f = FILES[req.url.split('?')[0]];
    if (!f) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, {'content-type': f[1].startsWith('text/') ? f[1] + '; charset=utf-8' : f[1], 'cache-control': 'no-store'}); res.end(readFileSync(new URL(f[0], import.meta.url)));
  });
  const sockets = new Set();
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (req.url !== '/play' || !key || players.size >= MAX_PLAYERS) return socket.destroy();
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const p = {id: 'p' + ++count, name: 'Captain ' + count, input: {}};
    players.set(socket, p); sockets.add(socket); enter(p);
    socket.write(frame(JSON.stringify({id: p.id})));
    reader(socket, (text) => {
      try {
        const next = clean(JSON.parse(text));
        if (!p.used) for (const k of ORDERS) next[k] ??= p.input[k]; // a tap is not lost when two messages arrive between steps
        p.input = next; p.used = false;
      } catch { /* not ours */ }
    });
    const leave = () => {
      if (!players.delete(socket)) return;
      sockets.delete(socket);
      w.ships = w.ships.filter((s) => s.id !== p.id);
      for (const q of w.worlds) { if (q.owner === p.id) { q.owner = null; q.pop = 0; q.levels = {}; q.stock = 0; } delete q.claim[p.id]; }
    };
    socket.on('close', leave); socket.on('error', leave);
  });
  let last = performance.now(), acc = 0, ticks = 0;
  const timer = setInterval(() => {
    const now = performance.now(); acc = Math.min(.25, acc + (now - last) / 1000); last = now;
    while (acc >= DT) {
      acc -= DT;
      const inputs = {}; for (const p of players.values()) inputs[p.id] = p.input;
      step(w, inputs); events.push(...w.events);
      // orders act once; a held upgrade key stays in the input, and sim.js spends one point per press of it
      for (const p of players.values()) { p.used = true; delete p.input.evolve; delete p.input.build; delete p.input.research; }
      if (w.winner && (over += DT) > REMATCH) deal();
      if (++ticks % 3 === 0 && players.size) {
        const msg = frame(JSON.stringify({w: {...w, events}})); events = [];
        for (const s of sockets) if (s.writableLength < 1 << 20) s.write(msg); // a slow line skips pictures
      }
    }
  }, 1000 / 60);
  return new Promise((res) => server.listen(port, host, () => res({
    port: server.address().port,
    world: () => w, // for the checks
    close: () => new Promise((done) => { clearInterval(timer); for (const s of sockets) s.destroy(); server.close(done); server.closeAllConnections(); }),
  })));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const srv = await serve({port: +process.env.PORT || 8787, host: process.env.HOST || '127.0.0.1'});
  console.log(`Ember Reach shared arena: http://127.0.0.1:${srv.port}/?online=1`);
}
