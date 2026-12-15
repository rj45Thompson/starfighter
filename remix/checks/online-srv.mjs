// a shared arena for the page checks: prints its port, then takes orders on stdin ("world" gives p1 a world, "end" ends the match)
import {createInterface} from 'node:readline';
import {serve} from '../server.mjs';
const srv = await serve({port: 0, bots: 1, seed: 11});
console.log(srv.port);
createInterface({input: process.stdin}).on('line', (line) => {
  const w = srv.world();
  if (line === 'world') { for (const s of w.ships) s.safe = 1e9; Object.assign(w.worlds[0], {owner: 'p1', pop: 3, levels: {}, build: 'foundry'}); }
  if (line === 'end') w.winner = 'bot1';
  console.log('ok');
}).on('close', () => srv.close());
