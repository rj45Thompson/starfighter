// browsers with no Ogg Opus (Safari before 18.4) still hear everything: every .ogg has an .mp3 copy within the same budget, the server hands it out as audio/mpeg,
// the player asks for the format canPlayType says it can play, falls back when a decode fails, copes with the old callback decodeAudioData, and a failed
// decode / fetch / missing AudioContext never throws, rejects unhandled, or stops the other clips. Mocks the browser's audio.
import {readFileSync, existsSync, statSync, readdirSync} from 'node:fs';
import {serve} from '../server.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const here = (p) => new URL('../' + p, import.meta.url);
const oggs = readdirSync(here('sound')).filter((f) => f.endsWith('.ogg')), mp3s = readdirSync(here('sound')).filter((f) => f.endsWith('.mp3'));
const lacking = oggs.filter((f) => !mp3s.includes(f.replace(/\.ogg$/, '.mp3')));
ok(oggs.length > 20 && !lacking.length, `every clip has an mp3 copy ${lacking.join(' ')}`);
const sz = (l) => l.reduce((n, f) => n + statSync(here('sound/' + f)).size, 0);
ok(sz(mp3s) <= 420e3 && sz(oggs) <= 420e3, `each format fits the budget on its own (ogg ${(sz(oggs) / 1e3).toFixed(0)} KB, mp3 ${(sz(mp3s) / 1e3).toFixed(0)} KB, limit 420 KB)`);
const head = (f) => { const b = readFileSync(here('sound/' + f)); return (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || b.slice(0, 3).toString() === 'ID3'; };
ok(mp3s.length && mp3s.every(head), 'every mp3 starts with an mp3 header');
const credits = readFileSync(here('CREDITS'), 'utf8');
ok(/\.mp3|MP3/.test(credits), 'CREDITS says the mp3 copies are re-encodings of the same clips');
const srv = await serve({port: 0, bots: 0, seed: 5}); const r = await fetch(`http://127.0.0.1:${srv.port}/sound/bombBlast-1.mp3`);
ok(r.status === 200 && /audio\/mpeg/.test(r.headers.get('content-type') || ''), `mp3 is served as audio/mpeg (${r.status} ${r.headers.get('content-type')})`); await srv.close();
const {player, SOUNDS, MUSIC} = await import('../sound.js');
const unhandled = []; process.on('unhandledRejection', (e) => unhandled.push(e));
let asked, started, now;
const P = () => ({value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }});
class N { constructor() { this.gain = P(); this.playbackRate = P(); this.threshold = P(); this.ratio = P(); } connect(n) { return n; } start() { started++; } }
const world = ({can = 'probably', decodeOk = (u) => true, style = 'promise', fetchOk = () => true, ctx = true} = {}) => {
  asked = []; started = 0; now = 0; let cur = '';
  globalThis.Audio = class { canPlayType() { return can; } };
  globalThis.fetch = async (u) => { asked.push(u); if (!fetchOk(u)) throw new Error('offline'); cur = u; return {ok: true, arrayBuffer: async () => ({u})}; };
  const mk = class { constructor() { this.destination = new N(); this.state = 'running'; } get currentTime() { return now; } resume() { return Promise.reject(new Error('no')); } suspend() {} createGain() { return new N(); } createBufferSource() { return new N(); } createDynamicsCompressor() { return new N(); }
    decodeAudioData(b, res, rej) { const u = b.u, good = decodeOk(u);
      if (style === 'callback') { good ? res({duration: 1, u}) : rej(new Error('x')); return undefined; }
      if (style === 'throw') throw new Error('EncodingError');
      return good ? Promise.resolve({duration: 1, u}) : Promise.reject(new Error('EncodingError')); } };
  globalThis.AudioContext = ctx ? mk : class { constructor() { throw new Error('no audio'); } };
  globalThis.webkitAudioContext = undefined;
};
const settle = () => new Promise((r) => setTimeout(r, 30));
const {PACK} = await import('../sound.js');   // the synthesised pack is mp3 only, apart from the recorded clips
const clipFiles = new Set([MUSIC.file]); for (const s of Object.values(SOUNDS)) for (const f of s.files) if (!PACK.has(f)) clipFiles.add(f);
const rec = (l) => l.filter((u) => ![...PACK].some((p) => u.endsWith(p)));
// 1 a browser that cannot play Ogg Opus asks for the mp3 copies only
world({can: ''}); let a = player(); a.wake(); await settle(); a.play('shot'); now = 1;
ok(rec(asked).length === clipFiles.size && rec(asked).every((u) => u.endsWith('.mp3')), `no Ogg Opus: only mp3 copies are fetched (${rec(asked).length} of ${clipFiles.size})`);
ok(started >= 1, 'the mp3 music starts');
// 2 a browser that says yes asks for ogg first, mp3 never
world(); a = player(); a.wake(); await settle();
ok(rec(asked).length === clipFiles.size && rec(asked).every((u) => u.endsWith('.ogg')), 'Ogg Opus supported: only the ogg files are fetched');
// 3 it said yes but the decode fails: the mp3 copy is tried and plays
world({decodeOk: (u) => u.endsWith('.mp3')}); a = player(); a.wake(); await settle(); const s0 = started; now = 1; a.play('wreck');
ok(rec(asked).filter((u) => u.endsWith('.mp3')).length === clipFiles.size && started > s0, 'ogg decode fails: the mp3 copy is fetched, decoded and played');
// 4 old Safari decodeAudioData (callbacks, no promise)
world({style: 'callback', can: ''}); a = player(); a.wake(); await settle(); const s1 = started; now = 1; a.play('wreck');
ok(started > s1, 'the old callback-style decodeAudioData works');
// 5 nothing decodes, throws synchronously, fetch dies, there is no AudioContext: nothing throws, nothing is left unhandled, play stays quiet
for (const [name, opt] of [['every decode fails', {decodeOk: () => false}], ['decodeAudioData throws', {style: 'throw'}], ['the network fails', {fetchOk: () => false}], ['no AudioContext', {ctx: false}], ['old callbacks fail', {style: 'callback', decodeOk: () => false}]]) {
  world(opt); let threw = ''; try { a = player(); a.wake(); await settle(); a.wake(); a.play('wreck'); now = 5; a.play('shot'); a.muted = true; a.muted = false; } catch (e) { threw = String(e); }
  await settle(); ok(!threw && started === 0, `${name}: nothing throws and nothing plays (${threw})`);
}
ok(!unhandled.length, `no unhandled rejection ${unhandled.length ? unhandled[0] : ''}`);
// 6 one clip failing does not stop the rest
world({decodeOk: (u) => !/bigBombBlast|bombBlast-1/.test(u)}); a = player(); a.wake(); await settle(); const s2 = started; now = 1; a.play('shot'); a.play('pop');
ok(started > s2, 'one clip that will not decode leaves the others playing');
process.exitCode = bad ? 1 : 0;
