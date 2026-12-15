# Cuts one staged CC0 clip into sound/ as Ogg Opus the way the Tidewall build did: leading/trailing silence cut, body levelled to -16 dBFS RMS, peak under -1 dBFS, mono 48 kbps.
# usage: PYTHONPATH=<scratch> python tools/make-clip.py <source.ogg> <name.ogg> [max seconds]
import sys, pathlib, av, numpy as np
src, name = sys.argv[1], sys.argv[2]; cap = float(sys.argv[3]) if len(sys.argv) > 3 else 9
c = av.open(src); sr = c.streams.audio[0].rate; fr = [f.to_ndarray().astype(np.float32) for f in c.decode(audio=0)]
x = np.concatenate([f.reshape(-1, f.shape[-1]) if f.ndim > 1 else f[None] for f in fr], axis=1).mean(0)
if np.abs(x).max() > 2: x /= 32768.
idx = np.where(np.abs(x) > 10 ** (-50 / 20) * max(np.abs(x).max(), 1e-9))[0]; x = x[idx[0]:min(idx[-1] + 1, idx[0] + int(cap * sr))]
body = x[np.abs(x) > 10 ** (-40 / 20) * np.abs(x).max()]; g = min(10 ** (-16 / 20) / np.sqrt((body ** 2).mean()), 10 ** (-1 / 20) / np.abs(x).max()); x = x * g
n = int(.01 * sr); x[-n:] *= np.linspace(1, 0, n)  # a 10 ms fade-out: no click at the end
o = av.open(str(pathlib.Path(__file__).resolve().parent.parent / 'sound' / name), 'w', format='ogg'); st = o.add_stream('libopus', rate=48000); st.layout = 'mono'; st.bit_rate = 48000
rs = av.AudioResampler(format='s16', layout='mono', rate=48000)
f = av.AudioFrame.from_ndarray((np.clip(x, -1, 1) * 32767).astype(np.int16)[None], format='s16', layout='mono'); f.sample_rate = sr
for r in rs.resample(f) + rs.resample(None):
    for p in st.encode(r): o.mux(p)
for p in st.encode(None): o.mux(p)
o.close(); print(name, round(len(x) / sr, 2), 's', round(float(20 * np.log10(g)), 1), 'dB gain')
