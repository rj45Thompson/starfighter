// Broke Astro Miner Simulator sounds: recorded clips in sound/ (CC0, credits in CREDITS), none generated. Each event has one or more clips; one is
// picked at random (never the same twice in a row) and played at a slightly random pitch so nothing repeats identically.
// gain: loudness before the master level; jitter: how far the pitch may move, as a fraction (0.1 = 10 %).
export const SOUNDS = {
  shot: {files: ['shotTick-1.ogg', 'shotTick-2.ogg'], gain: .12, jitter: .12},
  break: {files: ['wallBroken-1.ogg', 'wallBroken-2.ogg'], gain: .2, jitter: .1},
  carve: {files: ['hitWall.ogg'], gain: .13, jitter: .2},
  gem: {files: ['itemBought.ogg'], gain: .15, jitter: .12},
  point: {files: ['menuPick.ogg'], gain: .2, jitter: .06},
  hurt: {files: ['hitShip.ogg', 'hitWall.ogg'], gain: .2, jitter: .1},
  wreck: {files: ['bigBombBlast.ogg', 'bombBlast-1.ogg'], gain: .35, jitter: .08},
  pop: {files: ['bombBlast-2.ogg', 'bombBlast-3.ogg'], gain: .15, jitter: .1},
  claim: {files: ['ceaseFire.ogg'], gain: .25, jitter: .04},
  built: {files: ['wallsPlaced-1.ogg', 'wallsPlaced-2.ogg'], gain: .2, jitter: .06},
  learned: {files: ['ringClosed.ogg'], gain: .2, jitter: .03},
  lost: {files: ['stunned.ogg'], gain: .25, jitter: .05},
  win: {files: ['winJingle.ogg'], gain: .3, jitter: 0.01},
  pay: {files: ['trapPlaced.ogg'], gain: .15, jitter: .1},
  threat: {files: ['cannonShip.ogg'], gain: .2, jitter: .06},
  countdown: {files: ['countThump.ogg'], gain: .25, jitter: .04},
  theirclaim: {files: ['metalPlaced.ogg'], gain: .15, jitter: .08},
  defeat: {files: ['gameOver.ogg'], gain: .3, jitter: 0.01},
};
// the match's music bed: a clean 16 s loop, kept far under the effects
export const MUSIC = {file: 'musicBattle.ogg', gain: .12, loop: true};
export function player(base = 'sound/') {
  let ac = null, bus = null, mg = null, muted = false, streak = 0, gemAt = -9; const clips = {}, last = {}, pick = {};
  const level = () => { if (mg) mg.gain.setValueAtTime(muted ? 0 : MUSIC.gain, ac.currentTime); };
  const startMusic = () => {
    if (!clips[MUSIC.file] || out.music) return;
    mg = ac.createGain(); mg.connect(bus);
    const s = ac.createBufferSource(); s.buffer = clips[MUSIC.file]; s.loop = MUSIC.loop; s.connect(mg); s.start(); out.music = s; level();
  };
  // the format this browser plays: Ogg Opus where it can (Safari before 18.4 cannot), the .mp3 copy of the same clip otherwise; if the first
  // does not fetch or decode, the other is tried; a clip that cannot be had is just silent (never an error, never a block for the others)
  const exts = () => { try { return new Audio().canPlayType('audio/ogg; codecs="opus"') ? ['.ogg', '.mp3'] : ['.mp3', '.ogg']; } catch (e) { return ['.ogg', '.mp3']; } };
  const decode = (b) => new Promise((res, rej) => { try { const p = ac.decodeAudioData(b, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } }); // old Safari: callbacks, no promise
  const load = (f) => exts().reduce((p, e) => p.then((buf) => buf || fetch(base + f.replace(/\.ogg$/, e)).then((r) => { if (r.ok === false) throw new Error('missing'); return r.arrayBuffer(); }).then(decode).catch(() => null)), Promise.resolve(null))
    .then((buf) => { if (buf) { clips[f] = buf; if (f === MUSIC.file) startMusic(); } }).catch(() => {});
  const out = {music: null,
    get muted() { return muted; },
    set muted(v) { muted = !!v; level(); },
    wake() {
      if (!ac) {
        try { ac = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); } catch (e) { ac = null; return; } // no audio at all: the game plays on in silence
        const master = ac.createGain(), lim = ac.createDynamicsCompressor();
        master.gain.setValueAtTime(.6, 0); lim.threshold.setValueAtTime(-10, 0); lim.ratio.setValueAtTime(12, 0); master.connect(lim); lim.connect(ac.destination); bus = master; // one master level and a limiter: many sounds at once do not clip
        const names = new Set([MUSIC.file]); for (const s of Object.values(SOUNDS)) for (const f of s.files) names.add(f);
        names.forEach(load);
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { try { (document.hidden ? ac.suspend() : ac.resume())?.catch?.(() => {}); } catch (e) {} });
      }
      try { if (ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); } } catch (e) {}
    },
    play(k, near = 1) { try { out.go(k, near); } catch (e) {} },
    go(k, near) {
      const r = SOUNDS[k];
      if (!r || !ac || muted || near <= 0 || ac.currentTime - (last[k] || 0) < .05) return;
      const ready = r.files.filter((f) => clips[f]); if (!ready.length) return;
      last[k] = ac.currentTime;
      let climb = 1; // gems picked up one after another climb the scale, up to half an octave
      if (k === 'gem') { streak = ac.currentTime - gemAt < 1.2 ? Math.min(12, streak + 1) : 0; gemAt = ac.currentTime; climb = Math.pow(2, streak / 24); }
      let f = ready[Math.floor(Math.random() * ready.length)]; if (ready.length > 1 && f === pick[k]) f = ready[(ready.indexOf(f) + 1) % ready.length]; pick[k] = f;
      const t = ac.currentTime, gain = ac.createGain(), src = ac.createBufferSource();
      gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(r.gain * near, t + .004); gain.connect(bus);
      src.buffer = clips[f]; src.playbackRate.setValueAtTime(climb * (1 + (2 * Math.random() - 1) * r.jitter), t); src.connect(gain); src.start(t);
    }};
  return out;
}
