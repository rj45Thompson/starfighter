// Broke Astro Miner Simulator sounds: recorded clips in sound/ (CC0, credits in CREDITS), none generated. Each event has one or more clips; one is
// picked at random (never the same twice in a row) and played at a slightly random pitch so nothing repeats identically.
// gain: loudness before the master level; jitter: how far the pitch may move, as a fraction (0.1 = 10 %).
export const SOUNDS = {
  shot: {files: ['cannon-1.mp3', 'cannon-2.mp3', 'cannon-3.mp3', 'cannon-4.mp3', 'cannon-5.mp3'], gain: .25, jitter: .04},   // the audio session's bank cuts (audio/astroshots)
  foeshot: {files: ['enemy_shot-1.mp3', 'enemy_shot-2.mp3', 'enemy_shot-3.mp3'], gain: .3, jitter: .04},
  crack: {files: ['giant_crack-1.mp3', 'giant_crack-2.mp3', 'giant_crack-3.mp3'], gain: .5, jitter: .04},
  gbreak: {files: ['giant_break-1.mp3', 'giant_break-2.mp3', 'giant_break-3.mp3'], gain: .8, jitter: .03},
  horn: {files: ['alert_horn-1.mp3'], gain: .7, jitter: .01},
  arrowswitch: {files: ['arrow_switch-1.mp3', 'arrow_switch-2.mp3'], gain: .4, jitter: .02},
  pop1: {files: ['block_pop-1.mp3'], gain: .45, jitter: .03}, pop2: {files: ['block_pop-2.mp3'], gain: .45, jitter: .03}, pop3: {files: ['block_pop-3.mp3'], gain: .45, jitter: .03}, pop4: {files: ['block_pop-4.mp3'], gain: .45, jitter: .03}, pop5: {files: ['block_pop-5.mp3'], gain: .45, jitter: .03},
  hopout: {files: ['hop_out-1.mp3', 'hop_out-2.mp3', 'hop_out-3.mp3'], gain: .3, jitter: .05},
  hop: {files: ['chirp-1.mp3', 'chirp-2.mp3', 'chirp-3.mp3', 'chirp-4.mp3', 'chirp-5.mp3'], gain: .3, jitter: .08},
  botgot: {files: ['got_gem-1.mp3', 'got_gem-2.mp3', 'got_gem-3.mp3'], gain: .3, jitter: .04},
  hack: {files: ['pick_hit-1.mp3', 'pick_hit-2.mp3', 'pick_hit-3.mp3', 'pick_hit-4.mp3'], gain: .22, jitter: .06},
  handover: {files: ['hand_over-1.mp3', 'hand_over-2.mp3'], gain: .3, jitter: .04},
  boing: {files: ['boing-1.mp3', 'boing-2.mp3'], gain: .35, jitter: .06},
  hdown: {files: ['harvester_down-1.mp3'], gain: .5, jitter: .02},
  halarm: {files: ['harvester_alarm-1.mp3'], gain: .45, jitter: .01},
  beamon: {files: ['beam_start-1.mp3'], gain: .35, jitter: .02},
  beamoff: {files: ['beam_end-1.mp3'], gain: .35, jitter: .02},
  break: {files: ['wallBroken-1.ogg', 'wallBroken-2.ogg'], gain: .2, jitter: .1},
  carve: {files: ['hit_rock-1.mp3', 'hit_rock-2.mp3', 'hit_rock-3.mp3'], gain: .3, jitter: .1},
  gem: {files: ['itemBought.ogg'], gain: .15, jitter: .12},   // (gem1-3 below take over while the pack is loaded)
  gem1: {files: ['gem1-1.mp3', 'gem1-2.mp3', 'gem1-3.mp3'], gain: .2, jitter: .03},
  gem2: {files: ['gem2-1.mp3', 'gem2-2.mp3', 'gem2-3.mp3'], gain: .2, jitter: .03},
  gem3: {files: ['gem3-1.mp3', 'gem3-2.mp3', 'gem3-3.mp3'], gain: .21, jitter: .03},
  full: {files: ['full-1.mp3', 'full-2.mp3'], gain: .2, jitter: .02},
  home: {files: ['home-1.mp3', 'home-2.mp3'], gain: .4, jitter: .02},
  splinter: {files: ['splinter-1.mp3', 'splinter-2.mp3', 'splinter-3.mp3'], gain: .38, jitter: .05},
  point: {files: ['menuPick.ogg'], gain: .2, jitter: .06},
  hurt: {files: ['hit_shield-1.mp3', 'hit_shield-2.mp3', 'hit_shield-3.mp3'], gain: .2, jitter: .06},
  wreck: {files: ['boom_large-1.mp3', 'boom_large-2.mp3'], gain: .25, jitter: .05},
  pop: {files: ['boom_small-1.mp3', 'boom_small-2.mp3', 'boom_small-3.mp3'], gain: .18, jitter: .06},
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
const FALL = {splinter: 'break', home: 'pay', full: 'point'};
export const HUM = {file: 'beam_loop-1.mp3', gain: .35};   // the laser's drone, looped while the beam is on
// the audio session's synthesised pack (mp3 only, no ogg twin): checks treat it apart from the recorded clips
export const PACK = new Set([...['hopout', 'hop', 'botgot', 'hack', 'handover', 'boing', 'hdown', 'halarm', 'crack', 'gbreak', 'horn', 'arrowswitch', 'pop1', 'pop2', 'pop3', 'pop4', 'pop5'].flatMap((k) => SOUNDS[k].files), ...['shot', 'foeshot', 'beamon', 'beamoff', 'carve', 'hurt', 'wreck', 'pop'].flatMap((k) => SOUNDS[k].files), ...['gem1', 'gem2', 'gem3', 'full', 'home', 'splinter'].flatMap((k) => SOUNDS[k].files), HUM.file]);
export const MUSIC = {file: 'musicBattle.ogg', gain: .12, loop: true};
export function player(base = 'sound/') {
  let ac = null, bus = null, mg = null, muted = false, streak = 0, gemAt = -9, humSrc = null, popN = 0, popAt = -9; const clips = {}, last = {}, pick = {};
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
        master.gain.setValueAtTime(1.9, 0); lim.threshold.setValueAtTime(-3, 0); lim.ratio.setValueAtTime(12, 0); master.connect(lim); lim.connect(ac.destination); bus = master; // one master level and a limiter: many sounds at once do not clip
        const names = new Set([MUSIC.file, HUM.file]); for (const s of Object.values(SOUNDS)) for (const f of s.files) names.add(f);
        const wait = [...names], some = () => { for (const f of wait.splice(0, 6)) load(f); if (wait.length) setTimeout(some, 40); }; some();   // a few at a time: all of them at once held the first picture of the game back
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { try { (document.hidden ? ac.suspend() : ac.resume())?.catch?.(() => {}); } catch (e) {} });
      }
      try { if (ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); } } catch (e) {}
    },
    play(k, near = 1) { try { out.go(k, near); } catch (e) {} },
    go(k, near) {
      try { const o = (globalThis.__snd ||= {}); o[k] = (o[k] || 0) + 1; } catch (e) {}   // debug: how often each cue was asked for
      if (!ac || muted || near <= 0) return;
      let climb = 1, key = k; // gems picked up one after another climb the scale, and the take grows from small to big
      if (k === 'gem') {
        streak = ac.currentTime - gemAt < 1.2 ? Math.min(12, streak + 1) : 0; gemAt = ac.currentTime; climb = 1 + .06 * Math.min(streak, 8);
        if (clips['gem1-1.mp3']) key = streak < 3 ? 'gem1' : streak < 6 ? 'gem2' : 'gem3'; else climb = Math.pow(2, streak / 24);
      }
      if (k === 'carve') { popN = ac.currentTime - popAt < .5 ? Math.min(4, popN + 1) : 0; popAt = ac.currentTime; key = 'pop' + (popN + 1); }   // the first block under the beam is the low pop, the cut climbs to the high one
      let r = SOUNDS[key];
      if (r && !r.files.some((f) => clips[f]) && FALL[key]) r = SOUNDS[FALL[key]];   // pack not there (yet): the older clip
      if (!r || ac.currentTime - (last[k] || 0) < .05) return;
      const ready = r.files.filter((f) => clips[f]); if (!ready.length) return;
      last[k] = ac.currentTime;
      let f = ready[Math.floor(Math.random() * ready.length)]; if (ready.length > 1 && f === pick[key]) f = ready[(ready.indexOf(f) + 1) % ready.length]; pick[key] = f;
      const t = ac.currentTime, gain = ac.createGain(), src = ac.createBufferSource();
      gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(r.gain * near, t + .004); gain.connect(bus);
      src.buffer = clips[f]; src.playbackRate.setValueAtTime(climb * (1 + (2 * Math.random() - 1) * r.jitter), t); src.connect(gain); src.start(t);
    },
    // the laser's drone: on while the beam is held, off when it is let go
    hum(on) {
      try {
        if (!ac || !clips[HUM.file]) return;
        if (on && !humSrc && !muted) { out.go('beamon', 1);  const g = ac.createGain(); g.gain.setValueAtTime(.0001, ac.currentTime); g.gain.linearRampToValueAtTime(HUM.gain, ac.currentTime + .08); g.connect(bus); const s = ac.createBufferSource(); s.buffer = clips[HUM.file]; s.loop = true; s.connect(g); s.start(); humSrc = {s, g}; }
        else if ((!on || muted) && humSrc) { out.go('beamoff', 1);  const {s, g} = humSrc; humSrc = null; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(g.gain.value, ac.currentTime); g.gain.linearRampToValueAtTime(.0001, ac.currentTime + .1); s.stop(ac.currentTime + .15); }
      } catch (e) {}
    }};
  return out;
}
