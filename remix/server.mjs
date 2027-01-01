// Broke Astro Miner Simulator shared arena: the same sim.js as solo play, run here; players send controls and receive the world.
// Local by default (127.0.0.1). `node server.mjs` then open http://127.0.0.1:8787/?online=1 in two windows.
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createArena, MAX_PLAYERS} from './server/arena.js';
import {FILES as PICTURES, SCALE} from './art.js';

const FILES = {'/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/sim.js': ['sim.js', 'text/javascript'], '/dark.css': ['dark.css', 'text/css'], '/sound.js': ['sound.js', 'text/javascript'], '/art.js': ['art.js', 'text/javascript']};
for (const f of readdirSync(new URL('./sound/', import.meta.url))) FILES['/sound/' + f] = ['sound/' + f, f.endsWith('.mp3') ? 'audio/mpeg' : 'audio/ogg'];
FILES['/CREDITS'] = ['CREDITS', 'text/plain'];
for (const f of ['themes.js', 'worms.js', 'desert3d.js', 'desertplay.js']) FILES['/' + f] = [f, 'text/javascript'];   // the worlds
for (const d of ['', 'carve/']) for (const f of readdirSync(new URL('./' + d, import.meta.url))) if (f.endsWith('.js')) FILES['/' + d + f] ??= [d + f, 'text/javascript'];   // every script of the page (a list by hand went out of date: no online page check could start)
FILES['/view3d.js'] = ['view3d.js', 'text/javascript']; // camera B and what it loads
for (const d of ['3d/', '3d/lib/', 'fonts/', 'art/plates/', 'ui/']) for (const f of readdirSync(new URL('./' + d, import.meta.url))) { const type = {js: 'text/javascript', glb: 'model/gltf-binary', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml'}[f.split('.').pop()]; if (type) FILES['/' + d + f] = [d + f, type]; }
for (const set of Object.keys(SCALE)) for (const name of PICTURES) FILES[`/art/${set}/${name}.webp`] = [`art/${set}/${name}.webp`, 'image/webp'];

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
  const arena = createArena({bots, seed, late: true});
  const server = createServer((req, res) => {
    const f = FILES[req.url.split('?')[0]];
    if (!f) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, {'content-type': f[1].startsWith('text/') ? f[1] + '; charset=utf-8' : f[1], 'cache-control': 'no-store'}); res.end(readFileSync(new URL(f[0], import.meta.url)));
  });
  const sockets = new Set();
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (req.url !== '/play' || !key || arena.size() >= MAX_PLAYERS) return socket.destroy();
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const player = arena.join((text) => { if (socket.writableLength < 1 << 20) socket.write(frame(text)); }); // a slow line skips pictures
    sockets.add(socket);
    reader(socket, player.message);
    const leave = () => { sockets.delete(socket); player.leave(); };
    socket.on('close', leave); socket.on('error', leave);
  });
  const timer = setInterval(() => arena.tick(performance.now() / 1000), 1000 / 60);
  return new Promise((res) => server.listen(port, host, () => res({
    port: server.address().port,
    world: arena.world, // for the checks
    close: () => new Promise((done) => { clearInterval(timer); for (const s of sockets) s.destroy(); server.close(done); server.closeAllConnections(); }),
  })));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const srv = await serve({port: +process.env.PORT || 8787, host: process.env.HOST || '127.0.0.1'});
  console.log(`Broke Astro Miner Simulator shared arena: http://127.0.0.1:${srv.port}/?online=1`);
}
