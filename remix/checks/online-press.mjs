// online, one press of an upgrade key spends one point, however many messages it lasts
import {serve} from '../server.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await serve({port: 0, bots: 0, seed: 5});
const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/play`);
await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; }); await wait(200);
const s = srv.world().ships[0]; s.points = 3;
const press = async (times) => { for (let i = 0; i < times; i++) { ws.send(JSON.stringify({spend: 'shield'})); await wait(50); } for (let i = 0; i < 4; i++) { ws.send('{}'); await wait(50); } };
await press(6);
ok(s.points === 2 && s.stat.shield === 1, `a 300 ms press: ${s.points} points left, shield ${s.stat.shield}`);
await press(1);
ok(s.points === 1 && s.stat.shield === 2, `a second press: ${s.points} left, shield ${s.stat.shield}`);
ws.send(JSON.stringify({spend: 'turn'})); ws.send('{}'); await wait(200);
ok(s.points === 0 && s.stat.turn === 1, `a tap is not lost when messages bunch up: turn ${s.stat.turn}`);
ws.close(); await srv.close();
process.exit(bad ? 1 : 0);
