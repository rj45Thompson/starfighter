// over 40 matches of five computer captains: a quarter of captains reach mark 3, fewer than one match in five ends on the clock
// `playtest`: the play test's seeds instead (1-24 with a captain in the player's seat, and 200-219); only the clock share counts.
// The matches run side by side. PACING_SIM=<path> tries another copy of the rules; PACING_SEED=<n> starts at another seed.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import os from 'node:os';
const N = 40, first = +process.env.PACING_SEED || 201;
const sim = process.env.PACING_SIM ? pathToFileURL(process.env.PACING_SIM).href : new URL('../sim.js', import.meta.url).href;
if (!isMainThread) {
  const {newWorld, addShip, addBot, step, CLASSES} = await import(workerData.sim);
  parentPort.on('message', (job) => {
    if (!job) return parentPort.close();
    const [seed, stand] = job, w = newWorld(seed); if (stand) { const s = addShip(w, 'me'); s.bot = true; s.name = 'BOT Me'; } while (w.ships.length < 5) addBot(w); const seen = new Set();
    while (!w.winner) { step(w, {}); for (const s of w.ships) if (CLASSES[s.cls].tier === 3) seen.add(s.id); }
    parentPort.postMessage({three: seen.size, why: w.why, min: w.t / 60});
  });
} else {
  const test = process.argv[2] === 'playtest', jobs = test ? [...Array.from({length: 24}, (_, i) => [i + 1, true]), ...Array.from({length: 20}, (_, i) => [200 + i, false])] : Array.from({length: N}, (_, i) => [first + i, false]);
  const out = [], n = jobs.length; let next = 0;
  await Promise.all(Array.from({length: Math.min(n, os.cpus().length - 2 || 1)}, () => new Promise((res, rej) => {
    const t = new Worker(new URL(import.meta.url), {workerData: {sim}}), give = () => t.postMessage(next < n ? jobs[next++] : 0);
    t.on('message', (m) => { out.push(m); give(); }); t.on('error', rej); t.on('exit', res); give();
  })));
  let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
  const three = out.reduce((n, m) => n + m.three, 0), why = {};
  for (const m of out) why[m.why] = (why[m.why] || 0) + 1;
  const clock = why.time || 0, lengths = out.map((m) => m.min).sort((a, b) => a - b);
  if (!test) ok(three >= N * 5 / 4, `mark 3 reached by ${(100 * three / N / 5).toFixed(0)}% of captains`);
  ok(clock < n / 5, `${clock} of ${n} matches end on the clock ${JSON.stringify(why)}`);
  if (!test) ok(lengths[n / 2] >= 5, `the middle match lasts ${lengths[N / 2].toFixed(1)} minutes`);
  process.exit(bad ? 1 : 0);
}
