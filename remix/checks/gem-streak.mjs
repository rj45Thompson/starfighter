// node checks/gem-streak.mjs : gems picked up one after another chime higher and higher, and a pause starts the scale again
import {player, SOUNDS} from '../sound.js';
const rates = []; let now = 10;
const node = () => ({gain: {setValueAtTime() {}, linearRampToValueAtTime() {}}, threshold: {setValueAtTime() {}}, ratio: {setValueAtTime() {}}, connect() {}, start() {}, playbackRate: {setValueAtTime(v) { rates.push(v); }}});
globalThis.AudioContext = class { get currentTime() { return now; } state = 'running'; resume() {} createGain() { return node(); } createDynamicsCompressor() { return node(); } createBufferSource() { return node(); } decodeAudioData(b, ok) { ok({}); } };
globalThis.fetch = async () => ({arrayBuffer: async () => new ArrayBuffer(1)});
globalThis.Audio = class { canPlayType() { return 'probably'; } };
SOUNDS.gem.jitter = 0;
const p = player(); p.wake();
await new Promise((r) => setTimeout(r, 300));
for (let i = 0; i < 8; i++) { p.play('gem'); now += .3; }
const run = rates.splice(0); now += 3; p.play('gem');
let bad = 0; const ok = (c, what) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + what); };
ok(run.length === 8 && run.every((v, i) => !i || v > run[i - 1]), 'eight gems in a row each chime higher: ' + run.map((v) => v.toFixed(2)).join(' '));
ok(rates[0] === 1, 'after a pause the chime is back where it started');
process.exit(bad ? 1 : 0);
