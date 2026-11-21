"""Ultimate incantations: one short spoken line per fighter, rendered with the Kokoro-82M TTS model
(tools/kokoro-lines.mjs, Apache-2.0) and dressed with per-character effects so it reads as a spell.
Ronin/Kaito/Kade synthetic calls were rejected and are excluded from active generation.
Usage: KOKORO_DIR=<folder where `npm i kokoro-js@1.2.1` was run> python3 tools/incantations.py

Writes public/audio/performed/<id>_ultimate.mp3 and merges them into index.json / sources.json, leaving every
other file alone (pick/win/lose barks come from tools/voice-barks.py). Fighters never grunt or yell in combat.
"""
import json, os, pathlib, subprocess, tempfile, wave
from fractions import Fraction
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

SR = 44100
root = pathlib.Path(__file__).resolve().parents[1]
out = root / 'public/audio/performed'

# parts: (text, when) — when >= 0 is an absolute onset in seconds, when < 0 a gap after the previous part.
# semis re-pitches the whole line by resampling (voice and body size together; the length scales too).
# Kade's "Ascend!" is timed onto his scream shockwave, released 1.6 s into Falcon Ascension.
LINES = {
  'ronin':   dict(parts=[('Sing, crimson blade.', 0)], voice='am_fenrir', speed=.85, semis=-1.5, fx='dark'),
  'kaito':   dict(parts=[('Storm...', 0), ('Split the heavens!', -.12)], voice='am_puck', speed=.95, semis=1, fx='storm'),
  'bastion': dict(parts=[('Earth, rise and obey.', 0)], voice='bm_george', speed=1.05, semis=-3, fx='stone'),
  'kade':    dict(parts=[('Falcon...', 0), ('Ascend!', 1.35)], voice='am_michael', speed=1, semis=0, fx='falcon'),
  'sora':    dict(parts=[('Tide, bind them.', 0)], voice='af_heart', speed=.9, semis=0, fx='water'),
}
TARGET_DB = -13   # K-weighted loudness of the voiced part, same place in the mix as before
MAX_LEN = 2.8     # seconds including the reverb tail (ultimates run ~1.9-2 s)

db = lambda d: 10 ** (d / 20)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def trim(x, pre=.01, post=.04):
    """Kokoro pads every line with ~0.25 s of silence; keep only the speech."""
    hop, win = int(SR * .005), int(SR * .01)
    r = np.array([np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(0, max(1, len(x) - win), hop)])
    on = np.nonzero(r > r.max() * db(-45))[0]
    return x[max(0, on[0] * hop - int(SR * pre)):min(len(x), on[-1] * hop + win + int(SR * post))]


def ratio(r):
    f = Fraction(r).limit_denominator(60)
    return f.numerator, f.denominator


def repitch(x, semis):
    return resample_poly(x, *ratio(2 ** (-semis / 12))) if semis else x


def time_stretch(x, rate, n=2048, hop=256):
    """Phase vocoder (length / rate), used only for the quiet shadow and shimmer layers."""
    w = np.hanning(n); xp = np.pad(x, (n // 2, n // 2))
    S = np.array([np.fft.rfft(w * xp[i:i + n]) for i in range(0, len(xp) - n + 1, hop)]).T
    steps = np.arange(0, S.shape[1] - 1, rate)
    adv = np.linspace(0, np.pi * hop, S.shape[0]); phase = np.angle(S[:, 0]).copy()
    S = np.pad(S, ((0, 0), (0, 2)))
    frames = np.zeros((S.shape[0], len(steps)), complex)
    for t, st in enumerate(steps):
        c = S[:, int(st):int(st) + 2]; a = st % 1
        frames[:, t] = ((1 - a) * np.abs(c[:, 0]) + a * np.abs(c[:, 1])) * np.exp(1j * phase)
        d = np.angle(c[:, 1]) - np.angle(c[:, 0]) - adv
        phase += adv + d - 2 * np.pi * np.round(d / (2 * np.pi))
    y = np.zeros(hop * (len(steps) - 1) + n); norm = np.zeros_like(y)
    for i, f in enumerate(np.fft.irfft(frames.T, n)):
        y[i * hop:i * hop + n] += w * f; norm[i * hop:i * hop + n] += w ** 2
    return (y / np.maximum(norm, 1e-3))[n // 2:n // 2 + int(round(len(x) / rate))]


def shift(x, semis):
    """Pitch shift that keeps the timing, so the layer stays locked to the words."""
    rate = 2 ** (-semis / 12)
    y = resample_poly(time_stretch(x, rate), *ratio(rate))
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]


def hp(x, f): return sosfilt(butter(2, f / (SR / 2), 'highpass', output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f / (SR / 2), 'lowpass', output='sos'), x)


def peaking(f, gain_db, q):
    a = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * a, -2 * np.cos(w), 1 - al * a]; d = [1 + al / a, -2 * np.cos(w), 1 - al / a]
    return np.array(b) / d[0], np.array(d) / d[0]


def eq(x, f, gain_db, q=1.0):
    b, a = peaking(f, gain_db, q)
    return lfilter(b, a, x)


def pad_to(x, n): return np.pad(x, (0, max(0, n - len(x))))


def mix(*xs):
    n = max(len(x) for x in xs)
    return sum(pad_to(x, n) for x in xs)


def reverb(dry, rt60, damp, wet_db, send=None, predelay=.02, seed=7):
    """Synthetic hall: a few early reflections, then decaying noise whose highs die first."""
    rng = np.random.default_rng(seed)
    n = int(SR * rt60); t = np.arange(n) / SR
    tail = lp(rng.standard_normal(n), damp) * np.exp(-6.91 * t / rt60) + .3 * rng.standard_normal(n) * np.exp(-6.91 * t / (rt60 * .3))
    ir = np.zeros(int(SR * predelay) + n)
    for d, g in [(.007, .5), (.013, .4), (.019, .3), (.031, .22), (.043, .15)]: ir[int(d * SR)] += g
    ir[int(SR * predelay):] += tail * .08
    wet = hp(fftconvolve(dry if send is None else send, ir), 180)
    wet *= np.sqrt(np.mean(dry ** 2) / (np.mean(wet[:len(dry)] ** 2) + 1e-12))
    return mix(dry, db(wet_db) * wet)


def echo(x, delay, fb, first_db, damp, taps):
    y = x.copy(); tap = x.copy()
    for k in range(1, taps + 1):
        tap = lp(tap, damp)
        y = mix(y, np.pad(db(first_db) * fb ** (k - 1) * tap, (int(delay * SR * k), 0)))
    return y


def chorus(x, base_ms, depth_ms, rate_hz, amount):
    n = np.arange(len(x)); idx = n - (base_ms + depth_ms * np.sin(2 * np.pi * rate_hz * n / SR)) * SR / 1000
    i0 = np.clip(np.floor(idx).astype(int), 0, len(x) - 2); fr = idx - np.floor(idx)
    return x + amount * np.where(idx >= 0, x[i0] * (1 - fr) + x[i0 + 1] * fr, 0)


def helmet(x):
    d1, d2 = int(SR * .0031), int(SR * .0053)
    y = x.copy(); y[d1:] += .16 * x[:-d1]; y[d2:] += .1 * x[:-d2]
    return eq(eq(y, 1150, 2.5, 1.3), 300, 1.5)


def saturate(x, drive):
    p = np.max(np.abs(x)) + 1e-9
    return np.tanh(drive * x / p) / np.tanh(drive) * p


FX = {
  # Ronin: a low shadow under the voice, one slap-back and a dark hall
  'dark': lambda x: reverb(echo(x + db(-16) * lp(shift(x, -12), 1500), .15, .3, -15, 2500, 3), 2.2, 2500, -9),
  # Kaito: an airy flanger sweep, a quick echo and a bright room
  'storm': lambda x: reverb(echo(chorus(x, 1.5, 1.2, .35, .3), .11, .25, -16, 5000, 3), 1.4, 6000, -10),
  # Bastion: inside the helm, a sub-octave and a long stone hall
  'stone': lambda x: reverb((lambda h: h + db(-12) * lp(shift(h, -12), 1200))(helmet(x)), 2.8, 1800, -8),
  # Kade: a little grit and a ringing echo for the shockwave
  'falcon': lambda x: reverb(echo(saturate(x, 1.8), .17, .38, -10, 3500, 4), 1.2, 4000, -12),
  # Sora: a watery chorus with an octave shimmer feeding a soft hall
  'water': lambda x: (lambda c: reverb(c, 2.0, 5000, -9, send=c + db(-14) * hp(shift(c, 12), 1500)))(chorus(x, 18, 3, .7, .35)),
}


def k_weighted_db(x):
    b, a = peaking(1681, 4.0, .71)
    y = lfilter(b, a, hp(x, 38))
    hop, win = int(SR * .01), int(SR * .02)
    r = np.array([np.sqrt(np.mean(y[i:i + win] ** 2)) for i in range(0, max(1, len(y) - win), hop)])
    r = r[r > r.max() * db(-30)]
    return 20 * np.log10(np.sqrt(np.mean(r ** 2)) + 1e-12)


def limit(x, ceiling_db=-1.5):
    need = np.minimum(1, db(ceiling_db) / np.maximum(np.abs(x), 1e-9)); look = int(SR * .002)
    smooth = uniform_filter1d(minimum_filter1d(need, 2 * look + 1), look)
    g = np.empty_like(x); rel = np.exp(-1 / (SR * .06)); cur = 1.0
    for i, t in enumerate(smooth):
        cur = t if t < cur else t + (cur - t) * rel
        g[i] = cur
    return x * g


def write_mp3(x, dest):
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-ac', '1', '-c:a', 'libmp3lame', '-q:a', '2', str(dest)], check=True)


def render_all(tmp):
    jobs = [dict(text=text, voice=line['voice'], speed=line['speed'], out=str(tmp / f'{char}_{i}.wav'))
            for char, line in LINES.items() if char not in {'ronin', 'kaito', 'kade'} for i, (text, _) in enumerate(line['parts'])]
    (tmp / 'jobs.json').write_text(json.dumps(jobs))
    subprocess.run(['node', str(root / 'tools/kokoro-lines.mjs'), str(tmp / 'jobs.json')], check=True)


def build(char, line, tmp):
    x = np.zeros(0)
    for i, (_, when) in enumerate(line['parts']):
        part = trim(load(tmp / f'{char}_{i}.wav'))
        at = int(SR * when) if when >= 0 else len(x) + int(SR * -when)
        x = mix(x, np.pad(part, (at, 0)))
    x = eq(hp(repitch(x, line['semis']), 90), 3000, 2, .8)   # presence so the words carry over the music
    x = FX[line['fx']](x)
    if len(x) > MAX_LEN * SR:
        n = int(SR * .4); x = x[:int(MAX_LEN * SR)]; x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    n = int(SR * .003); x[:n] *= np.linspace(0, 1, n)
    n = int(SR * .05); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return limit(x * db(TARGET_DB - k_weighted_db(x)))


if not os.environ.get('KOKORO_DIR'): raise SystemExit('Set KOKORO_DIR (see the docstring).')
index = json.loads((out / 'index.json').read_text()); sources = json.loads((out / 'sources.json').read_text())
with tempfile.TemporaryDirectory() as d:
    tmp = pathlib.Path(d); render_all(tmp)
    for char, line in LINES.items():
        if char in {'ronin', 'kaito', 'kade'}: continue
        name = f'{char}_ultimate'
        write_mp3(build(char, line, tmp), out / f'{name}.mp3')
        index[name] = f'/audio/performed/{name}.mp3'
        sources[name] = f'Kokoro-82M TTS (Apache-2.0), voice {line["voice"]}: ' + ' '.join(t for t, _ in line['parts']) + f' [fx {line["fx"]}]'
(out / 'index.json').write_text(json.dumps(index, indent=2) + '\n'); (out / 'sources.json').write_text(json.dumps(sources, indent=2) + '\n')
print('Wrote', ', '.join(f'{c}_ultimate' for c in LINES))
