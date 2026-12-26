// sound is recorded, not generated: no oscillator or noise recipe is left in sound.js, every sim event kind has a clip that exists,
// the clips and the one music bed fit a phone's budget, every file is credited (author, licence, source), the shared server hands
// them out, nothing sounds before the first tap, and the music follows the sound toggle. Mocks the browser's audio.
import {readFileSync, existsSync, statSync, readdirSync} from 'node:fs';
import {serve} from '../server.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const here = (p) => new URL('../' + p, import.meta.url);
const src = readFileSync(here('sound.js'), 'utf8');
ok(!/createOscillator|Math\.random\(\) \* 2 - 1|'sawtooth'|'square'|'triangle'|exponentialRampToValueAtTime\(to/.test(src), 'sound.js builds no oscillator or noise');
// every event kind the sim can say (plus the two the page derives) has a sound
const kinds = new Set([...readFileSync(here('sim.js'), 'utf8').matchAll(/say\(w, '(\w+)'/g)].map((m) => m[1]).concat(['theirclaim', 'defeat', 'lost', 'wreck', 'pop', 'break', 'gem', 'point', 'hurt', 'claim', 'win', 'threat', 'countdown', 'pay', 'learned']));
kinds.delete('yard'); kinds.delete('spark'); kinds.delete('armor'); kinds.delete('hplace'); kinds.delete('hscoop'); for (const q of ['scrapwarn', 'scrapshot', 'scrappop', 'scraphit']) kinds.delete(q);   // (mapped to clips that exist: arrow switch, rival shot, pop, rock hit)   // (sparks and the armour hint are seen and read, the beam's own sound carries them)
let mod; try { mod = await import('../sound.js'); } catch (e) { mod = {}; }
const {SOUNDS = {}, MUSIC = null, player, PACK = new Set(), HUM = null} = mod;
const missing = [...kinds].filter((k) => !SOUNDS[k] || !(SOUNDS[k].files || []).length);
ok(!missing.length && Object.keys(SOUNDS).length >= 17, `every event has a clip ${missing.join(' ')}`);
const files = new Set(); for (const s of Object.values(SOUNDS)) for (const f of s.files || []) files.add(f);
if (MUSIC) files.add(MUSIC.file);
if (HUM) files.add(HUM.file);   // the laser's drone
const gone = [...files].filter((f) => !existsSync(here('sound/' + f)));
ok(files.size > 10 && !gone.length, `${files.size} clip files exist ${gone.join(' ')}`);
const size = (f) => statSync(here('sound/' + f)).size;
const sfx = new Set(); for (const s of Object.values(SOUNDS)) for (const f of s.files || []) sfx.add(f);
const total = [...files].filter((f) => !PACK.has(f)).reduce((n, f) => n + (existsSync(here('sound/' + f)) ? size(f) : 0), 0);
const packKB = [...PACK].reduce((n, f) => n + (existsSync(here('sound/' + f)) ? size(f) : 0), 0);
ok(packKB <= 420e3, `the synthesised pack ${(packKB / 1e3).toFixed(0)} KB, budget 420 KB (the audio session's bank: shots, beam, hits, booms, giants)`);
ok(total <= 420e3, `all clips ${(total / 1e3).toFixed(0)} KB, budget 420 KB`);
ok([...sfx].every((f) => !existsSync(here('sound/' + f)) || size(f) <= 45e3), 'no effect over 45 KB');
const stray = existsSync(here('sound')) ? readdirSync(here('sound')).filter((f) => !files.has(f) && !(f.endsWith('.mp3') && files.has(f.replace(/\.mp3$/, '.ogg')))) : [];
ok(!stray.length, `no unused file in sound/ ${stray.join(' ')}`);
ok(Object.values(SOUNDS).every((s) => s.jitter > 0 && s.gain > 0), 'every sound has a pitch jitter');
ok(Object.values(SOUNDS).filter((s) => (s.files || []).length > 1).length >= 5, 'five or more events have two or more clips');
ok(MUSIC && MUSIC.loop === true && MUSIC.gain > 0 && MUSIC.gain <= .2 && /\.ogg$/.test(MUSIC.file), 'one looping music bed, low in the mix');
// credits: the file, author, licence, source
const credits = existsSync(here('CREDITS')) ? readFileSync(here('CREDITS'), 'utf8') : '';
const lines = credits.split('\n');
const unc = [...files].filter((f) => !PACK.has(f) && !lines.some((l) => l.includes(f) && /CC0/.test(l) && /https:\/\//.test(l)));
const uncPack = [...PACK].filter((f) => !lines.some((l) => l.includes(f.replace(/-\d\.mp3$/, '-*.mp3').replace(/\d-\*/, '*-*')) || l.includes(f)) && !credits.includes('synthesised by the audio session'));
ok(!uncPack.length, `the synthesised pack is credited as such ${uncPack.join(' ')}`);
ok(credits && !unc.length, `every file has a credit line (file, author, CC0, source) ${unc.join(' ')}`);
const page = readFileSync(here('index.html'), 'utf8'), start = page.slice(page.indexOf('<div id="start">'), page.indexOf('<div id="start">') + 1500);
ok(/Sound and music/.test(start) && /href="CREDITS"/.test(start), 'the start screen has a credits line linking to CREDITS');
// served
const srv = await serve({port: 0, bots: 0, seed: 5}), base = `http://127.0.0.1:${srv.port}`;
const got = async (p) => { const r = await fetch(base + p); return [r.status, r.headers.get('content-type') || '']; };
const notServed = []; for (const f of files) { const [s, t] = await got('/sound/' + f); if (s !== 200 || !(PACK.has(f) ? /mpeg/ : /ogg/).test(t)) notServed.push(f); }
ok(!notServed.length, `clips are served as audio/ogg ${notServed.slice(0, 3).join(' ')}`);
ok((await got('/CREDITS'))[0] === 200, '/CREDITS is served');
ok((await got('/sound/../server.mjs'))[0] === 404 && (await got('/sound/nope.ogg'))[0] === 404, 'nothing else under /sound is served');
await srv.close();
// behaviour with mocked audio
let ctxs = 0, now = 0, started = [], nodes = [];
const P = () => ({value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {}});
class N { constructor(kind) { this.kind = kind; this.gain = P(); this.playbackRate = P(); this.threshold = P(); this.ratio = P(); this.attack = P(); this.release = P(); this.knee = P(); this.out = []; nodes.push(this); } connect(n) { this.out.push(n); return n; } start() { started.push(this); } stop() {} disconnect() {} }
globalThis.AudioContext = class { constructor() { ctxs++; this.destination = new N('destination'); this.state = 'running'; this.sampleRate = 8000; } get currentTime() { return now; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } createGain() { return new N('gain'); } createBufferSource() { return new N('source'); } createDynamicsCompressor() { return new N('limiter'); } createBuffer() { return {}; } decodeAudioData() { return Promise.resolve({duration: 1}); } };
globalThis.fetch = async () => ({ok: true, arrayBuffer: async () => new ArrayBuffer(8)});
if (player) {
  const a = player(); ok(ctxs === 0, 'no audio context before the first tap');
  a.play('shot'); ok(ctxs === 0 && !started.length, 'a sound asked for before the first tap is dropped');
  a.wake(); await new Promise((r) => setTimeout(r, 20));
  ok(ctxs === 1, 'the first tap makes the audio context');
  const music = started.filter((n) => n.loop);
  ok(music.length === 1, 'the music bed starts at the first tap and loops');
  const mg = nodes.find((n) => n.out.includes(music[0])) || music[0].out[0];
  const unmuted = mg.gain.value; ok(unmuted > 0 && unmuted <= .2, `music level ${unmuted}`);
  a.muted = true; ok(mg.gain.value === 0, 'sound off silences the music');
  now = 1; const before = started.length; a.play('wreck'); ok(started.length === before, 'sound off plays no effect');
  a.muted = false; ok(mg.gain.value === unmuted, 'sound on brings the music back');
  now = 2; a.play('wreck'); now = 3; a.play('shot');
  const hits = started.slice(before); ok(hits.length === 2 && hits.every((n) => n.playbackRate.value > .5 && n.playbackRate.value < 2), 'effects play, at a nearby pitch');
  const rates = new Set(); for (let i = 0; i < 12; i++) { now += 1; const n0 = started.length; a.play('shot'); rates.add(started[n0]?.playbackRate.value); }
  ok(rates.size > 6, `the same shot is never the same twice (${rates.size} different pitches in 12)`);
}
process.exitCode = bad ? 1 : 0;
