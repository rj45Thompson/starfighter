// every gem spins smoothly: its frame only steps on with time, whenever in the second it was born
import {GEM_LIFE, DT} from '../sim.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
globalThis.Image = class { set src(u) { this.width = 24 * 12; this.height = 24; queueMicrotask(() => this.onload()); } };
let frame = 0;
const context = () => new Proxy({}, {get: (o, k) => k in o ? o[k] : k === 'drawImage' ? (...a) => { if (a.length === 9) frame = a[1] / a[3]; } : k === 'createRadialGradient' ? () => ({addColorStop() {}}) : () => {}, set: (o, k, v) => (o[k] = v, true)});
globalThis.document = {createElement: () => { const g = context(); return {width: 0, height: 0, getContext: () => g}; }};
const art = await import('../art.js'); await art.load('pc');
const g = context(), jumpy = [];
for (let born = 0; born < 600; born++) {
  let t = 0, life = GEM_LIFE; for (let i = 0; i < born; i++) t += DT;
  const phases = new Set();
  for (let i = 0; i < 600; i++) { t += DT; life -= DT; art.drawGem(g, {x: 0, y: 0, life}, t); phases.add((frame - Math.floor(t * 9) % art.GEM_FRAMES + art.GEM_FRAMES) % art.GEM_FRAMES); }
  if (phases.size > 1) jumpy.push(born);
}
ok(!jumpy.length, `600 birth times, ${jumpy.length} make a gem that jumps ${jumpy.slice(0, 5).join(' ')}`);
process.exit(bad ? 1 : 0);
