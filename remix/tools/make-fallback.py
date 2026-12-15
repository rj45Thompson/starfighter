# Builds the MP3 copy of every sound/*.ogg (for browsers with no Ogg Opus: Safari before 18.4). Needs PyAV (pip install av, in a scratch folder).
# usage: PYTHONPATH=<scratch> python tools/make-fallback.py     Effects: mono 40 kbps; the music bed: stereo 56 kbps. Same stem, .mp3.
import sys, pathlib, av
d = pathlib.Path(__file__).resolve().parent.parent / 'sound'
for src in sorted(d.glob('*.ogg')):
    out = src.with_suffix('.mp3'); music = src.name.startswith('music')
    i = av.open(str(src)); layout = 'stereo' if i.streams.audio[0].channels > 1 else 'mono'
    o = av.open(str(out), 'w', format='mp3'); st = o.add_stream('libmp3lame', rate=48000); st.layout = layout; st.bit_rate = 56000 if music and layout == 'stereo' else 40000
    rs = av.AudioResampler(format='s16p', layout=layout, rate=48000)
    def put(frames):
        for fr in frames:
            for p in st.encode(fr): o.mux(p)
    for fr in i.decode(audio=0): put(rs.resample(fr))
    put(rs.resample(None)); [o.mux(p) for p in st.encode(None)]; o.close(); i.close()
    print(out.name, out.stat().st_size)
