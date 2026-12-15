// Ember Reach sounds: every one is built from an oscillator or noise here; nothing is loaded.
// recipe: [wave, start Hz, end Hz, seconds, loudness, notes (each a step up by this ratio)]
export const SOUNDS = {
  shot: ['square', 620, 240, .07, .08],
  break: ['noise', 900, 120, .22, .22],
  gem: ['sine', 880, 1320, .08, .12],
  point: ['triangle', 520, 520, .09, .16, [1, 1.25, 1.5]],
  hurt: ['sawtooth', 180, 70, .16, .18],
  wreck: ['noise', 1400, 40, .8, .35],
  pop: ['noise', 1800, 200, .25, .18],
  claim: ['triangle', 330, 330, .16, .2, [1, 1.5, 2]],
  built: ['sine', 440, 660, .2, .12, [1, 1.335]],
  learned: ['sine', 660, 660, .14, .14, [1, 1.189, 1.498, 2]],
  lost: ['sawtooth', 300, 150, .25, .2, [1, .84, .67]],
  win: ['triangle', 262, 262, .28, .25, [1, 1.26, 1.498, 2, 2.52]],
  pay: ['sine', 540, 720, .06, .1],
  threat: ['square', 466, 466, .12, .14, [1, .75, 1, .75]],
  countdown: ['sawtooth', 110, 110, .3, .22, [1, 1, 1.414]],
  theirclaim: ['square', 220, 208, .18, .12, [1, .794]],
  defeat: ['sawtooth', 196, 180, .34, .22, [1, .944, .794, .667]],
};
export function player() {
  let ac = null, noise = null, bus = null; const last = {};
  const out = {muted: false,
    wake() { if (!ac) { ac = new AudioContext(); const master = ac.createGain(), lim = ac.createDynamicsCompressor(); master.gain.setValueAtTime(.6, 0); lim.threshold.setValueAtTime(-10, 0); lim.ratio.setValueAtTime(12, 0); master.connect(lim); lim.connect(ac.destination); bus = master; // one master level and a limiter: many sounds at once do not clip
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume(); },
    play(k, near = 1) {
      const r = SOUNDS[k];
      if (!r || !ac || out.muted || near <= 0 || ac.currentTime - (last[k] || 0) < .05) return;
      last[k] = ac.currentTime;
      const [wave, from, to, len, loud, notes = [1]] = r;
      notes.forEach((step, n) => {
        const t = ac.currentTime + n * len * .8, gain = ac.createGain();
        gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(loud * near, t + .004); gain.gain.exponentialRampToValueAtTime(.001, t + len); gain.connect(bus);
        let src, freq;
        if (wave === 'noise') { src = ac.createBufferSource(); src.buffer = noise; const f = ac.createBiquadFilter(); f.type = 'lowpass'; freq = f.frequency; src.connect(f); f.connect(gain); }
        else { src = ac.createOscillator(); src.type = wave; freq = src.frequency; src.connect(gain); }
        freq.setValueAtTime(from * step, t); freq.exponentialRampToValueAtTime(to * step, t + len);
        src.start(t); src.stop(t + len);
      });
    }};
  return out;
}
