# The lodeworm's own voice, made from noise and sine waves (nothing recorded, nothing downloaded): python tools/worm-sounds.py <out folder> writes mono wavs
import sys, wave, numpy as np
R = 22050; out = sys.argv[1]; rng = np.random.default_rng(7)
def t(s): return np.arange(int(R * s)) / R
def noise(n): return rng.standard_normal(n)
def low(x, hz):
    f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / R); hz = np.asarray(hz, float); return np.fft.irfft(f / (1 + (w / hz) ** 4), len(x))
def band(x, a, b): return low(x, b) - low(x, a)
def env(n, a, d, hold=0): k = np.arange(n) / R; return np.minimum(1, k / a) * np.exp(-np.maximum(0, k - a - hold) / d)
def glide(f): return 2 * np.pi * np.cumsum(f) / R
def drive(x, k): return np.tanh(x * k)
def save(name, x, peak=.9):
    x = x - x.mean(); e = int(R * .012); x[-e:] *= np.linspace(1, 0, e); x = x / np.abs(x).max() * peak
    with wave.open(f'{out}/{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
def throat(s, f0, f1, rough, forms, up=.12):   # a roar: a buzzing low voice that breaks, through three moving mouth tones, with breath on top
    k = t(s); n = len(k); u = k / s; f = f0 + (f1 - f0) * u ** 1.4 + 7 * np.sin(2 * np.pi * 5.3 * k) * u; f = f * (1 + rough * low(noise(n), 30) / .05 * .02); p = glide(f)
    src = sum(np.sin(p * h + h) / h ** .8 for h in range(1, 14)) + .6 * np.sin(p * .5) * 3; src = src * (1 + .5 * np.sign(np.sin(p * .5))) + noise(n) * 1.1
    y = sum(g * band(src, c * .72, c * 1.35) for c, g in forms); return drive(y / np.abs(y).max(), 2.6) * np.minimum(1, k / up) * np.minimum(1, (s - k) / (s * .35))
for i in (1, 2):   # sand moving over something huge, one breath long, overlapped by the game
    n = int(R * 1.9); x = low(noise(n), 90) * 5 + band(noise(n), 300, 1700) * .35 * (1 + .8 * np.sin(2 * np.pi * (6 + i) * t(1.9)[:n])); save(f'worm_under-{i}', x * np.sin(np.pi * np.linspace(0, 1, n)) ** .8, .8)
save('worm_rise-1', np.concatenate([low(noise(int(R * .5)), 160) * np.linspace(0, 1, int(R * .5)) * 9, np.zeros(int(R * 1.5))])[:int(R * 2)] + np.concatenate([np.zeros(int(R * .32)), throat(1.68, 74, 48, 1, [(180, 1), (520, .8), (1300, .4)])]) * .9)
save('worm_rear-1', throat(1.15, 58, 104, 1, [(210, 1), (640, .9), (1500, .45)], .3)); save('worm_rear-2', throat(1.15, 52, 92, 1.4, [(190, 1), (560, .9), (1700, .4)], .3))
save('worm_ma-1', throat(2.3, 44, 30, 1.6, [(120, 1), (340, 1), (900, .5)], .2)); save('worm_grub-1', throat(.6, 210, 330, .8, [(700, 1), (1500, .8), (2700, .4)], .05)); save('worm_grub-2', throat(.5, 260, 190, .8, [(760, 1), (1700, .8), (2900, .4)], .05))
for i, f in ((1, 62), (2, 55)):
    k = t(1.3); n = len(k); save(f'worm_slam-{i}', drive(np.sin(glide(f * np.exp(-k * 3.2) + 26)) * env(n, .003, .34) * 1.6 + low(noise(n), 700) * 4 * env(n, .002, .09) + band(noise(n), 500, 3200) * .8 * env(n, .05, .4), 1.7))
k = t(.75); n = len(k); save('worm_spit-1', band(noise(n), 260, 900) * env(n, .02, .13) * 3 + np.sin(glide(150 + 420 * np.exp(-k * 9))) * env(n, .01, .16) + band(noise(n), 1500, 4200) * .5 * env(n, .12, .12))
k = t(.55); n = len(k); save('worm_splat-1', low(noise(n), 500) * 5 * env(n, .002, .05) + sum(np.sin(glide(330 + 160 * j + 260 * np.sin(2 * np.pi * (9 + j) * k))) * env(n, .01 + .05 * j, .06) for j in range(3)) * .4)
for i in (1, 2): save(f'worm_hurt-{i}', throat(.55, 150 + 25 * i, 88, 1.8, [(380, 1), (900, 1), (2100, .5)], .02))
k = t(.7); n = len(k); c = np.zeros(n)
for j in range(9): a = int(R * (.008 + .045 * j * rng.random())); m = n - a; c[a:] += band(noise(m), 700 + 120 * j, 3600) * env(m, .001, .012 + .02 * rng.random()) * 2
save('worm_plate-1', c + low(noise(n), 220) * 5 * env(n, .002, .12))
x = throat(2.6, 92, 26, 2, [(170, 1), (430, .9), (1100, .5)], .05); n = len(x); save('worm_die-1', x + np.concatenate([np.zeros(int(R * 1.25)), low(noise(n - int(R * 1.25)), 240) * 6 * env(n - int(R * 1.25), .01, .5)]))
def bell(s, f, soft=1): k = t(s); return sum(g * np.sin(2 * np.pi * f * r * k + r) * np.exp(-k * d / soft) for r, g, d in ((.5, .5, 1.6), (1, 1, 2), (1.19, .6, 2.8), (1.5, .4, 3.4), (2, .7, 3.6), (2.67, .4, 6), (3.6, .3, 9), (5.1, .2, 14)))
save('bell-1', np.concatenate([bell(.42, 392), bell(1.9, 392)]), .8); save('bell-2', bell(1.6, 392), .8); x = bell(1.1, 300, .35) + 0; n = len(x); save('bell_break-1', x + band(noise(n), 900, 5000) * env(n, .002, .06) * 2)
