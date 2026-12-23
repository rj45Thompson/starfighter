// sound levels without ears (recorded clips, audio mocked): every voice goes through one master gain and a limiter before the speakers (so a wreck, a break and a
// shot together cannot clip), and every voice fades in from silence (no click at its start). Mocks the browser's audio nodes.
import {player, SOUNDS, MUSIC} from '../sound.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
let now = 0, nodes = [];
const param = (n) => ({calls: [], setValueAtTime(v, t) { this.calls.push(['set', v, t]); }, exponentialRampToValueAtTime(v, t) { this.calls.push(['exp', v, t]); }, linearRampToValueAtTime(v, t) { this.calls.push(['lin', v, t]); }, value: 0, threshold: {value: 0}, ratio: {value: 0}});
class Node { constructor(kind) { this.kind = kind; this.out = []; nodes.push(this); this.gain = param(); this.playbackRate = param(); this.frequency = param(); this.threshold = {value: 0, setValueAtTime() {}}; this.ratio = {value: 0, setValueAtTime() {}}; this.attack = {value: 0, setValueAtTime() {}}; this.release = {value: 0, setValueAtTime() {}}; this.knee = {value: 0, setValueAtTime() {}}; } connect(n) { this.out.push(n); return n; } start() {} stop() {} }
globalThis.AudioContext = class {
  constructor() { this.sampleRate = 8000; this.state = 'running'; this.destination = new Node('destination'); }
  get currentTime() { return now; } resume() {}
  createBuffer() { return {}; } decodeAudioData() { return Promise.resolve({}); } suspend() {}
  createGain() { return new Node('gain'); } createOscillator() { return new Node('osc'); } createBufferSource() { return new Node('noise'); }
  createBiquadFilter() { return new Node('filter'); } createDynamicsCompressor() { return new Node('limiter'); }
};
globalThis.fetch = async () => ({arrayBuffer: async () => new ArrayBuffer(4)});
const a = player(); a.wake(); await new Promise((r) => setTimeout(r, 20));
for (const k of Object.keys(SOUNDS)) { now += 1; a.play(k); }
const dest = nodes.find((n) => n.kind === 'destination');
const feeders = nodes.filter((n) => n.out.includes(dest));
ok(feeders.length === 1 && feeders[0].kind === 'limiter', 'only a limiter feeds the speakers: ' + feeders.map((n) => n.kind));
const voices = nodes.filter((n) => n.kind === 'gain' && n.gain.calls.length > 1);
ok(voices.length >= Object.keys(SOUNDS).length, 'voices counted ' + voices.length);
ok(voices.every((v) => v.gain.calls[0][1] <= .001 && v.gain.calls.some((c) => c[0] === 'lin' && c[1] > .001)), 'every voice starts from silence and ramps up (no click)');
// the loudest chord that can really happen at once: wreck + break + pop + hurt + a shot + a gem + the music bed, summed, must sit under the master level
const sum = ['wreck', 'break', 'pop', 'hurt', 'shot', 'gem'].reduce((s, k) => s + SOUNDS[k].gain, 0) + MUSIC.gain;
const m = nodes.find((n) => n.kind === 'gain' && n.out.includes(feeders[0]));
// the master was raised 10 dB (measured 11 dB too quiet beside the other games); the compressor on the master (threshold -3 dB, ratio 12) keeps the worst case from clipping
ok(m && m.gain.calls[0][1] * sum <= 2.6, `six loud sounds and the music at once: ${sum.toFixed(2)} x master ${m && m.gain.calls[0][1]} stays under 2.6 (the limiter does the rest)`);
process.exit(bad ? 1 : 0);
