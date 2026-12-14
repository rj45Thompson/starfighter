// the shared arena's server hands out the art files the page asks for, and still nothing else
import {serve} from '../server.mjs';
import {FILES, SCALE} from '../art.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const srv = await serve({port: 0, bots: 0, seed: 5}), base = `http://127.0.0.1:${srv.port}`;
const got = async (p) => { const r = await fetch(base + p); return [r.status, r.headers.get('content-type') || '', (await r.arrayBuffer()).byteLength]; };
const js = await got('/art.js');
ok(js[0] === 200 && js[1].startsWith('text/javascript'), '/art.js is served as javascript');
const miss = [];
for (const tag of Object.keys(SCALE)) for (const f of FILES) { const [s, type, n] = await got(`/art/${tag}/${f}.webp`); if (s !== 200 || type !== 'image/webp' || !n) miss.push(`${tag}/${f}`); }
ok(!miss.length, `all ${FILES.length * 2} pictures are served as image/webp ${miss.slice(0, 3).join(' ')}`);
for (const p of ['/art/pc/nope.webp', '/art/../server.mjs', '/art/pc/..%2f..%2fserver.mjs', '/ART.md', '/__proto__', '/constructor']) ok((await got(p))[0] === 404, `${p} is refused`);
await srv.close(); process.exitCode = bad ? 1 : 0;
