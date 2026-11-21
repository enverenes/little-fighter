#!/usr/bin/env python3
"""Procedural SFX + TTS voice lines for the game (numpy/scipy + ffmpeg + macOS `say`).

usage: audio-gen.py sfx [name ...]     -> public/audio/sfx/<name>[_i].mp3 (+ whirl_loop.wav)
       audio-gen.py voice [who ...]    -> public/audio/voice/*.mp3 + index.json (from tools/voice-lines.json)
       audio-gen.py all                -> both
       audio-gen.py check              -> decode everything and assert level / tail / power spectrum /
                                          small-speaker RMS / caps; A/B table vs $SCRATCH/sfx-old

Every sound is transient + body + tail: band-limited bursts, time-varying state-variable filters,
modal (damped sine pair) resonators, Karplus-Strong strings, grain clouds and a short noise-IR
"glue". Files are loudness-normalised per category (loudest 200 ms, HP-100 weighted RMS) plus a
per-cue SPK_TRIM, and end only after the tail has decayed, so the in-game LEVEL table in
src/audio.ts is the mix.

Spectral budget, enforced by check() on the POWER spectrum (a magnitude sum hides this): impact and
weight cues keep <= 35% of their power under 120 Hz and >= 40% in 300 Hz-4 kHz, because a MacBook
Air or a phone speaker radiates nothing below ~150 Hz -- the punch has to live in 120-300 Hz and the
crack in 1-4 kHz. Bright cues keep <= 70% above 4 kHz and >= 15% in 300-1200 Hz so none is bare
hiss. SPK_TRIM then orders each family by spk_rms, the RMS after a 200 Hz high-pass.
"""
import json, math, os, pathlib, re, subprocess, sys, wave, zlib
import numpy as np
from scipy import signal
from scipy.signal import fftconvolve

ROOT = pathlib.Path(__file__).resolve().parent.parent
SFX_DIR = ROOT / 'public' / 'audio' / 'sfx'
VOICE_DIR = ROOT / 'public' / 'audio' / 'voice'
SCRATCH = pathlib.Path(os.environ.get('SCRATCH', '/private/tmp/claude-501/-Users-envereneskeskin-Documents-Little-Fighter/f3b3dc29-b271-40ad-a24e-88a60d68de95/scratchpad'))
SR = 44100
VERBOSE = '-v' in sys.argv
rng = np.random.default_rng(7)

# Loudness targets (dBFS, loudest 200 ms HP-100 RMS) per category
TARGET = {'impact': -9, 'steel': -10, 'whoosh': -13, 'move': -12, 'ui': -14, 'step': -20, 'loop': -16, 'ko': -8, 'gong': -11}
# Per-cue trim (dB) on the category target. Criterion C: the small-speaker (HP-200 RMS)
# ordering *inside* a family has to hold, and category-wide normalisation cannot express it --
# a 0.24 s jab and a 0.96 s finisher normalised to the same 200 ms loudness end up with the jab
# 6 dB louder through a laptop speaker. Targets: hit_light -21.5, hit_heavy -18.5, hit_crit -16.5,
# finisher -15.0 dBFS spk_rms, with the weight cues 8.5-13 dB under hit_heavy.
SPK_TRIM = {
    'hit_light': -10.6, 'hit_heavy': -4.2, 'hit_crit': -2.1, 'finisher': 2.2, 'ko': 0.2, 'slam': 1.0,
    'block': -10.0, 'block_heavy': -6.5, 'counter': -5.5, 'guard_break': -5.5, 'armor': -5.9,
    'body_fall': -5.5, 'body_fall_armor': -5.4, 'bounce': -9.5, 'smash': -6.5,
    'launch': -5.5, 'skid': -6.9, 'sweep_low': -6.2, 'heavy_leap': -6.1, 'iai': -4.8, 'throw': -5.8,
    'land': -16.5, 'crouch': -17.5, 'step': -10.0, 'step_armor': -10.1, 'getup': -14.3,
}
def target_for(name, cat):
    """loudness target for one cue: the category target plus its criterion-C trim"""
    return TARGET[cat] + SPK_TRIM.get(re.sub(r'_\d+$', '', name), 0.0)
CEIL_DB = -2.8          # pre-encode soft-limit ceiling: LAME ABR-192k overshoots hard transients by <= 1.5 dB (VBR -q:a 1 by up to 4 dB); check wants <= -0.9 dBFS after decode
MP3_ARGS = ['-abr', '1', '-b:a', '192k']   # SFX: ABR 192k (VBR overshoot broke the decoded-peak ceiling; CBR/ABR 192k keeps it)
VOICE_MP3_ARGS = ['-q:a', '3']

# ------------------------------------------------------------------ toolkit
def n_of(sec): return max(1, int(round(SR * sec)))
def t(sec): return np.arange(n_of(sec)) / SR
def zeros(sec): return np.zeros(n_of(sec))
def db(v): return 20 * math.log10(max(float(v), 1e-12))
def amp(d): return 10 ** (d / 20)
def white(n): return rng.uniform(-1, 1, int(n))
def pk(x):
    m = float(np.max(np.abs(x))) if len(x) else 0.0
    return x / m if m > 1e-9 else x
def seed(name, i=0):
    global rng
    rng = np.random.default_rng(zlib.crc32(name.encode()) + 7919 * i)

def xenv(n, attack_ms=0.5, tau_ms=50.0):
    """exponential attack / exponential decay envelope of n samples (peak 1)"""
    tt = np.arange(n) / SR
    e = (1 - np.exp(-tt / (max(attack_ms, 0.03) / 1000))) * np.exp(-tt / (tau_ms / 1000))
    return e / (e.max() or 1)
def dec(tau_ms, attack_ms=0.5, sec=0.0):
    """envelope whose buffer is >= 7 tau (so the tail is gone before the buffer ends)"""
    n = n_of(max(sec, 7 * tau_ms / 1000)); return xenv(n, attack_ms, tau_ms)

def _sos(kind, f, order):
    f = np.clip(np.asarray(f, float), 10.0, SR * 0.47)
    return signal.butter(order, f / (SR / 2), btype=kind, output='sos')
def lp(x, f, order=4): return signal.sosfilt(_sos('low', f, order), x)
def hp(x, f, order=4): return signal.sosfilt(_sos('high', f, order), x)
def bp(x, lo, hi, order=4): return signal.sosfilt(_sos('band', [lo, min(hi, SR * 0.46)], order), x)
def reson(x, f, q):
    b, a = signal.iirpeak(min(f, SR * 0.45) / (SR / 2), q); return signal.lfilter(b, a, x)
def peq(x, f, q, gain_db):
    """RBJ peaking EQ"""
    A = 10 ** (gain_db / 40); w0 = 2 * math.pi * f / SR; al = math.sin(w0) / (2 * q)
    b = np.array([1 + al * A, -2 * math.cos(w0), 1 - al * A]); a = np.array([1 + al / A, -2 * math.cos(w0), 1 - al / A])
    return signal.lfilter(b / a[0], a / a[0], x)

def svf(x, fc_t, q_t, mode='bp'):
    """per-sample TPT (Zavalishin) state-variable filter; fc_t / q_t may be arrays for smooth sweeps.
    bp output is normalised (unity gain at fc) so different Q's sit at comparable levels."""
    x = np.asarray(x, float); n = len(x)
    fc = np.broadcast_to(np.asarray(fc_t, float), (n,)); q = np.broadcast_to(np.asarray(q_t, float), (n,))
    g = np.tan(np.pi * np.clip(fc, 10.0, SR * 0.45) / SR); k = 1.0 / np.maximum(q, 0.05)
    a1 = 1.0 / (1.0 + g * (g + k)); a2 = g * a1; a3 = g * a2
    xl = x.tolist(); a1l = a1.tolist(); a2l = a2.tolist(); a3l = a3.tolist(); kl = k.tolist()
    out = [0.0] * n; ic1 = 0.0; ic2 = 0.0
    if mode == 'bp':
        for i in range(n):
            v3 = xl[i] - ic2; v1 = a1l[i] * ic1 + a2l[i] * v3; v2 = ic2 + a2l[i] * ic1 + a3l[i] * v3
            ic1 = 2.0 * v1 - ic1; ic2 = 2.0 * v2 - ic2; out[i] = kl[i] * v1
    elif mode == 'lp':
        for i in range(n):
            v3 = xl[i] - ic2; v1 = a1l[i] * ic1 + a2l[i] * v3; v2 = ic2 + a2l[i] * ic1 + a3l[i] * v3
            ic1 = 2.0 * v1 - ic1; ic2 = 2.0 * v2 - ic2; out[i] = v2
    else:
        for i in range(n):
            v0 = xl[i]; v3 = v0 - ic2; v1 = a1l[i] * ic1 + a2l[i] * v3; v2 = ic2 + a2l[i] * ic1 + a3l[i] * v3
            ic1 = 2.0 * v1 - ic1; ic2 = 2.0 * v2 - ic2; out[i] = v0 - kl[i] * v1 - v2
    return np.array(out)

def curve(n, f0, f1, over_s, shape='exp'):
    """f0 -> f1 over `over_s` seconds (log-interpolated), then hold"""
    u = np.clip(np.arange(n) / SR / max(over_s, 1e-4), 0, 1)
    return f0 * (f1 / f0) ** u if shape == 'exp' else f0 + (f1 - f0) * u
def osc(freq_array):
    return np.sin(2 * np.pi * np.cumsum(freq_array) / SR)

def sine(f0, f1, tau_ms, sec=0.0, attack_ms=0.3, glide_ms=None):
    """decaying sine whose pitch glides f0 -> f1 with time constant glide_ms (defaults to tau)"""
    n = n_of(max(sec, 7 * tau_ms / 1000)); tt = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-tt / ((glide_ms or tau_ms) / 1000))
    return osc(f) * xenv(n, attack_ms, tau_ms)

def modal(freqs, amps, taus, sec, detune=0.003, rise_ms=None):
    """bank of damped, slightly detuned sine pairs (struck bar / plate / bell); taus in seconds"""
    tt = t(sec); out = np.zeros(len(tt))
    taus = np.broadcast_to(np.asarray(taus, float), (len(freqs),)); amps = np.broadcast_to(np.asarray(amps, float), (len(freqs),))
    for i, (f, a, tau) in enumerate(zip(freqs, amps, taus)):
        if f >= SR * 0.45: continue
        e = np.exp(-tt / tau)
        if rise_ms is not None: e = e * (1 - np.exp(-tt / (rise_ms / 1000)))
        for s in (-0.5, 0.5): out += 0.5 * a * np.sin(2 * np.pi * f * (1 + s * detune) * tt) * e
    return pk(out)
def taus_lin(n, a_ms, b_ms): return np.linspace(a_ms, b_ms, n) / 1000

def ks(freq, sec, damp=0.996, bright=0.5, exc=None):
    """Karplus-Strong: fractional delay line with a one-pole low-pass in the loop"""
    n = n_of(sec); N = SR / float(freq); i0 = int(N); fr = N - i0
    if exc is None:
        L = max(3, int(math.ceil(N)) + 1); exc = bp(white(L + 32), 300, 12000, 2)[16:16 + L]
    e = np.zeros(n); m = min(len(exc), n); e[:m] = exc[:m]; el = e.tolist()
    a = 1 - math.exp(-2 * math.pi * (1200.0 + 9000.0 * bright) / SR)
    y = [0.0] * n; s = 0.0
    for i in range(n):
        j = i - i0
        if j >= 1: d = y[j] * (1 - fr) + y[j - 1] * fr
        elif j == 0: d = y[0] * (1 - fr)
        else: d = 0.0
        s += a * (d - s); y[i] = el[i] + damp * s
    return pk(np.array(y))

def burst(ms, lo, hi, tau_ms=None, attack_ms=0.1):
    """band-limited exponentially decaying noise burst (replaces the old full-scale click)"""
    tau = tau_ms if tau_ms is not None else ms / 3.0
    n = n_of((ms + 7 * tau) / 1000 + 0.003)
    return pk(bp(white(n) * xenv(n, attack_ms, tau), lo, hi, 2))

def grains(n, dur_ms, lo, hi, spread_s, level_db=(-4, 0)):
    """n Hann-windowed band-limited noise grains scattered over spread_s seconds"""
    total = n_of(spread_s + dur_ms[1] / 1000 + 0.005); out = np.zeros(total)
    for _ in range(n):
        d = n_of(rng.uniform(*dur_ms) / 1000)
        g = bp(white(d + 40), lo, hi, 2)[20:20 + d] * np.hanning(d)
        p = int(rng.uniform(0, spread_s) * SR); m = min(d, total - p)
        if m > 0: out[p:p + m] += g[:m] * amp(rng.uniform(*level_db))
    return pk(out)

def glue(x, rt_ms, hp_hz=150, wet=0.15):
    """short 'room': convolve with an exponentially decaying, high-passed noise IR"""
    L = n_of(rt_ms / 1000); tt = np.arange(L) / SR
    ir = white(L) * np.exp(-tt / (rt_ms / 1000 / 4.0))
    m = max(8, L // 5); ir[-m:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, m)))
    ir = hp(ir, hp_hz, 2); ir = ir / (math.sqrt(float(np.sum(ir * ir))) + 1e-12)
    return mix(x, wet * fftconvolve(x, ir))

def sat(x, k): return np.tanh(k * x) / math.tanh(k)

def stretch(x, rates, over_s=None):
    """cumulative-index resample; rate r0 -> r1 (linear over over_s seconds of output, else the whole file)"""
    r0, r1 = rates; n_out = int(len(x) / min(r0, r1)) + 4
    if over_s is None: r = np.linspace(r0, r1, n_out)
    else: r = r0 + (r1 - r0) * np.clip(np.arange(n_out) / SR / over_s, 0, 1)
    idx = np.cumsum(r) - r[0]; idx = idx[idx < len(x) - 1]
    return np.interp(idx, np.arange(len(x)), x)

def mix(*layers):
    n = max(len(l) for l in layers); out = np.zeros(n)
    for l in layers: out[:len(l)] += l
    return out
def at(x, sec):
    return np.concatenate([np.zeros(n_of(sec)), x]) if sec > 0 else x
def body(lp_hz, tau_ms, attack_ms=1.0): return pk(lp(white(n_of(7 * tau_ms / 1000)) * dec(tau_ms, attack_ms), lp_hz))

def loud_db(x):
    """HP-100 weighted RMS of the loudest 200 ms window (or the whole cue if shorter; trailing digital silence is not part of the cue)"""
    x = np.asarray(x, float); nz = np.where(np.abs(x) > 1e-4)[0]
    if len(nz): x = x[:nz[-1] + 1]
    y = hp(x, 100, 2); w = min(len(y), n_of(0.2))
    c = np.concatenate([[0.0], np.cumsum(y * y)]); e = (c[w:] - c[:-w]) / w
    return 10 * math.log10(max(float(e.max()), 1e-12))
# Acceptance spectrum. Everything here is measured on the POWER spectrum: the old test summed
# magnitudes above 300 Hz, which a file whose whole body sat under 120 Hz could still pass --
# and a MacBook Air or a phone speaker radiates nothing down there.
BAND_EDGES = ((20, 120), (120, 300), (300, 1200), (1200, 4000), (4000, 20000))   # sub low mid hi air
WEIGHT_FAMILY = set('hit_light hit_heavy hit_crit finisher land crouch bounce body_fall body_fall_armor '
                    'armor guard_break block block_heavy counter slam ko smash launch step step_armor '
                    'skid sweep_low heavy_leap iai throw round_gong'.split())
BRIGHT_FAMILY = set('guard pickup getup ui_move ui_confirm ui_lock spin blink blink_out stance_draw '
                    'dash dive jump'.split())
SPK_SOS = signal.butter(4, 200 / (SR / 2), btype='high', output='sos')

def power_bands(x):
    """|rfft(x * hanning)|**2 as fractions of total power, over BAND_EDGES"""
    x = np.asarray(x, float)
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
    tot = float(X.sum()) or 1.0
    return [float(X[(f >= lo) & (f < hi)].sum()) / tot for lo, hi in BAND_EDGES]
def spk_rms(x):
    """RMS after a 4th-order 200 Hz Butterworth high-pass: what a small speaker actually radiates"""
    y = signal.sosfilt(SPK_SOS, np.asarray(x, float))
    return db(math.sqrt(float(np.mean(y * y)) + 1e-24))
def centroid(x):
    X = np.abs(np.fft.rfft(np.asarray(x, float))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
    return float((f * X).sum() / (X.sum() or 1.0))

def softlimit(x, ceil_db=CEIL_DB):
    c = amp(ceil_db); k = c * 0.6; a = np.abs(x); over = a > k; y = x.copy()
    y[over] = np.sign(x[over]) * (k + (c - k) * np.tanh((a[over] - k) / (c - k)))
    return y
def loudnorm(x, target_db, ceiling=CEIL_DB):
    for _ in range(6):
        x = softlimit(x * amp(target_db - loud_db(x)), ceiling)
        if abs(loud_db(x) - target_db) < 0.3: break
    return x

def trim(x):
    """cut the buffer once the tail has fallen below -50 dBFS (5 ms RMS) + 15 ms; no start fade: transients stay hard"""
    w = n_of(0.005); c = np.concatenate([[0.0], np.cumsum(x * x)]); e = np.sqrt((c[w:] - c[:-w]) / w)
    loud = np.where(e > amp(-50))[0]
    end = min(len(x), (int(loud[-1]) + w + n_of(0.015)) if len(loud) else len(x))
    x = x[:max(end, n_of(0.03))].copy()
    if abs(x[0]) > 1e-4: k = n_of(0.0004); x[:k] *= np.linspace(0, 1, k)
    return x
def fade_pad(x, fade_frac=0.10, pad_s=0.03):
    """raised cosine over the last `fade_frac` (>= 12 ms) only, then 30 ms of digital silence so no decoder alignment can expose the tail"""
    x = x.copy(); m = min(len(x), max(int(len(x) * fade_frac), n_of(0.012)))
    x[-m:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, m)))
    return np.concatenate([x, np.zeros(n_of(pad_s))])
def finish(x, fade_frac=0.10): return fade_pad(trim(x), fade_frac)

def write_wav(path, x):
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())

def encode_mp3(wavp, mp3, args, ceiling_db=-1.0):
    """WAV -> mono MP3; decode and verify the peak, scaling + re-encoding if the codec overshoots the ceiling"""
    x = None
    for _ in range(3):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wavp)] + args + ['-ac', '1', '-codec:a', 'libmp3lame', str(mp3)], check=True)
        peak = float(np.max(np.abs(decode(mp3))))
        if peak <= amp(ceiling_db): return peak
        if x is None: x = decode(wavp)
        x = x * (amp(ceiling_db - 0.3) / peak); write_wav(wavp, x)
    return peak

def write(name, x, cat, fmt='mp3', loop=False, fade_frac=0.10):
    x = hp(np.asarray(x, float), 20, 1)                       # DC-free first, so the limiter ceiling is final
    if not loop: x = fade_pad(trim(x), fade_frac, pad_s=0)    # trim + end fade before measuring, so short cues normalise on their real length
    x = loudnorm(x, target_for(name, cat))
    if not loop:
        # The soft limiter clips an asymmetric transient asymmetrically, which leaves a -50 dBFS DC
        # offset the input HP cannot see. Null it here, then re-land both ends on zero.
        m = min(len(x), max(int(len(x) * 0.02), n_of(0.005))); w = 0.5 * (1 + np.cos(np.linspace(0, np.pi, m)))
        for _ in range(3):                                    # the re-fade puts a little back; two passes settle it
            x = x - float(np.mean(x)); x[-m:] *= w
        x = np.concatenate([x, np.zeros(n_of(0.03))])         # 30 ms of digital silence: no decoder alignment can expose the tail
    wavp = SFX_DIR / f'{name}.wav'; write_wav(wavp, x); dpeak = ''
    if fmt == 'mp3':
        mp3 = wavp.with_suffix('.mp3'); p = encode_mp3(wavp, mp3, MP3_ARGS); wavp.unlink(); out = mp3
        dpeak = f'  mp3 peak {db(p):5.1f}'
    else: out = wavp
    if VERBOSE:
        sb, _lo, md, hi, ar = power_bands(x)
        extra = (f'  loud {loud_db(x):6.1f} dB  sub {sb * 100:3.0f}%  mid+hi {(md + hi) * 100:3.0f}%  air {ar * 100:3.0f}%'
                 f'  spk {spk_rms(x):6.1f}  peak {db(np.max(np.abs(x))):5.1f}{dpeak}')
    else: extra = ''
    print(f'  sfx/{out.name:32s} {len(x) / SR:5.2f}s{extra}')
    return out.name

class Var:
    """per-variant offsets: +-8% on filter frequencies (f), durations (d) and modal frequencies (m)"""
    def __init__(self, i, n):
        self.i = i; self.n = n; r = (lambda: rng.uniform(-0.08, 0.08)) if n > 1 else (lambda: 0.0)
        self.fo, self.do, self.mo = r(), r(), r()
    def f(self, x): return x * (1 + self.fo)
    def d(self, x): return x * (1 + self.do)
    def m(self, x): return x * (1 + self.mo)

# ------------------------------------------------------------------ layers
def crack(ms=3, lo=1500, hi=7000, tau_ms=None): return burst(ms, lo, hi, tau_ms)
def smack(fc0, fc1, over_ms=40, q=1.2, tau_ms=22, k=3.0):
    n = n_of(7 * tau_ms / 1000 + 0.01)
    x = svf(white(n) * xenv(n, 0.3, tau_ms), curve(n, fc0, fc1, over_ms / 1000), q, 'bp')
    return sat(pk(x), k)
def whoosh(dur, fc_lo, fc_hi, q, body_db=None, edge_db=-9, power=1.6, mid_db=-5):
    """noise -> swept SVF band-pass; v(t)=sin(pi t/dur)^1.6 drives both fc (log) and amplitude (v^1.5).
    mid_db adds a fixed 350-1100 Hz air-mass layer so a swing has a body instead of being bare hiss;
    body_db is the 120-400 Hz heft (it used to be LP-250, which dumped power into the inaudible sub)."""
    n = n_of(dur + 0.12); tt = np.arange(n) / SR; u = np.clip(tt / dur, 0, 1)
    v = np.sin(np.pi * u) ** power; fc = fc_lo * (fc_hi / fc_lo) ** v; a = v ** 1.5
    core = svf(white(n), fc, q, 'bp') * a
    edge = svf(white(n), np.minimum(fc * 2, 16000), q, 'bp') * a * amp(edge_db)
    x = pk(core + edge)
    if mid_db is not None: x = x + pk(bp(white(n), 350, 1100, 2) * a) * amp(mid_db)
    if body_db is not None: x = x + pk(bp(white(n), 120, 400, 2) * a) * amp(body_db)
    return pk(x)
def clinks(freqs, tau_ms, sec=None, detune=0.004):
    return modal(freqs, [1.0] * len(freqs), tau_ms / 1000, sec or (7 * tau_ms / 1000), detune)
def scuff(): return pk(lp(white(n_of(0.03)) * xenv(n_of(0.03), 1, 8), 900))
def thud_layer(f0, f1, tau_ms): return sine(f0, f1, tau_ms)
def thump(f0, f1, tau_ms, sec=0.0, attack_ms=0.3, hp_hz=90):
    """chest thump: a decaying sine parked in 120-300 Hz, the lowest band a laptop or phone
    speaker actually moves, and high-passed so no power is spent under hp_hz where it is silent"""
    return pk(hp(sine(f0, f1, tau_ms, sec, attack_ms), hp_hz, 2))
def sub_tail(f0, f1, tau_ms, sec=0.0):
    """the headphone-only octave: a garnish under the thump, never the main event"""
    return sine(f0, f1, tau_ms, sec)
def snap(lo=1400, hi=4200, tau_ms=9, ms=4):
    """the 1-4 kHz crack: the half of an impact that survives a small speaker"""
    return burst(ms, lo, hi, tau_ms)
def midbody(lo, hi, tau_ms, attack_ms=1.0):
    """band-limited body in the 300-1200 Hz 'smack' region (the mid twin of body())"""
    n = n_of(7 * tau_ms / 1000); return pk(bp(white(n), lo, hi, 2) * dec(tau_ms, attack_ms))
def deband(x, hp_hz=80):
    """clear the rumble below hp_hz off a finished impact (24 dB/oct): inaudible on the
    speakers this game is played on, and it is what pushed the whole family into the sub"""
    return hp(x, hp_hz, 4)

# ------------------------------------------------------------------ recipes: impacts
def r_hit_light(v):
    x = mix(0.7 * crack(3, 1500, 7000), 1.7 * smack(v.f(1000), v.f(520), 40, 1.2, v.d(26), 3),
            1.3 * snap(1500, 4500, 12), 0.46 * thump(v.f(260), v.f(178), 42), 0.09 * sub_tail(95, 70, 50))
    return deband(glue(x, 120, 200, 0.12))
def hit_heavy_core(v):
    return mix(0.8 * crack(3, 1200, 6000), 1.3 * smack(v.f(700), v.f(340), 40, 1.2, v.d(40), 4),
               1.5 * snap(1300, 4000, 16), 0.62 * thump(v.f(215), v.f(150), 88),
               0.13 * sub_tail(85, 62, 95), 0.75 * midbody(300, 1100, 100))
def r_hit_heavy(v): return deband(glue(hit_heavy_core(v), 200, 150, 0.15))
def crit_core(v):
    n = n_of(0.16); tt = np.arange(n) / SR
    fc = np.where(tt < 0.03, 2000 * (6000 / 2000) ** (tt / 0.03), 6000 * (1000 / 6000) ** np.clip((tt - 0.03) / 0.05, 0, 1))
    whip = pk(svf(white(n), fc, 3.0, 'bp') * xenv(n, 2, 40))
    return mix(hit_heavy_core(v), at(0.7 * crack(3, 1500, 7000), 0.012), 0.45 * whip)
def r_hit_crit(v):
    x = glue(crit_core(v), 350, 150, 0.20); return deband(stretch(x, (1.0, 0.85)))
def r_finisher(v):
    x = mix(hit_heavy_core(v), 0.40 * thump(195, 135, 195), 0.13 * sub_tail(70, 55, 205),
            0.6 * crack(5, 1000, 5000), at(0.6 * crack(5, 1000, 5000), 0.020),
            1.8 * snap(1200, 3800, 30), 1.3 * midbody(300, 1100, 150))
    return deband(glue(x, 300, 120, 0.18))

def fall_thud(v, scale=1.0):
    n = n_of(0.45)
    th = pk(reson(bp(white(n), 90, 600, 2) * xenv(n, 0.8, 72 * scale), 185, 2.0))
    return mix(0.90 * th, 0.13 * sub_tail(95, 62, 78 * scale),
               1.9 * pk(bp(white(n_of(0.25)), 350, 1400) * xenv(n_of(0.25), 0.3, 48)), 1.1 * snap(1300, 4000, 22))
def r_body_fall(v):
    x = mix(fall_thud(v), at(0.8 * fall_thud(v, 0.9), 0.070), amp(-12) * grains(12, (5, 7), 2500, 9000, 0.25))
    return deband(glue(x, 300, 150, 0.15))
def r_body_fall_armor(v):
    return mix(r_body_fall(v), at(amp(-12) * clinks([v.m(2400), v.m(3100), v.m(4400)], 30), 0.090))
def r_bounce(v):
    return deband(glue(mix(0.7 * fall_thud(v, 0.85), amp(-14) * grains(6, (5, 7), 2500, 9000, 0.15)), 200, 150, 0.12))
def r_land(v):
    n = n_of(0.15)
    return deband(mix(0.44 * thump(v.f(225), v.f(155), 44), 0.09 * sub_tail(90, 65, 50),
                      1.9 * pk(bp(white(n), 400, 1600) * xenv(n, 0.3, 30)), 1.2 * snap(1400, 4200, 14),
                      amp(-14) * grains(6, (4, 7), 2500, 8000, 0.12)))
def r_crouch(v):
    n = n_of(0.1)
    return 0.6 * deband(mix(0.42 * thump(v.f(215), v.f(155), 31), 0.08 * sub_tail(90, 65, 36),
                            1.9 * pk(bp(white(n), 400, 1600) * xenv(n, 0.3, 22)), 1.0 * snap(1500, 4500, 11),
                            amp(-14) * grains(3, (4, 7), 2500, 8000, 0.06)))
def r_slam(v):
    n = n_of(0.5)
    crunch = sat(pk(svf(white(n) * xenv(n, 0.5, 60), curve(n, 400, 180, 0.06), 1.5, 'bp')), 4)
    debris = pk(lp(grains(14, (8, 20), 200, 6000, 0.39, (-6, 0)), 1500))
    x = mix(0.8 * crack(4, 1000, 6000), 1.3 * crunch, 0.55 * thump(190, 125, 245), 0.14 * sub_tail(65, 45, 260),
            at(0.9 * debris, 0.06), at(amp(-16) * clinks([1300, 2100], 40), 0.03))
    return deband(glue(x, 500, 120, 0.20))
def r_armor(v):
    plate = modal([v.m(720) * r for r in (1, 1.5, 2.0, 2.9, 3.6)], [1, 0.8, 0.7, 0.5, 0.4], taus_lin(5, 70, 30), 0.5)
    n = n_of(0.16)
    sm = sat(pk(svf(white(n) * xenv(n, 0.3, 20), curve(n, 1500, 500, 0.02), 1.5, 'bp')), 3)
    x = mix(2.4 * plate, 0.34 * thump(v.f(205), v.f(150), 95), 0.08 * sub_tail(85, 62, 105),
            1.4 * sm, 0.7 * burst(3, 1000, 5000), 1.1 * snap(1400, 4200, 20))
    return deband(glue(x, 200, 200, 0.15))

# ------------------------------------------------------------------ recipes: steel
STEEL = (1, 1.58, 2.24, 2.76, 3.9, 5.4)
def r_block(v):
    modes = modal([v.m(1100) * r for r in STEEL], [1, 0.7, 0.6, 0.45, 0.3, 0.2], taus_lin(6, 45, 20), 0.35)
    n = n_of(0.12); sm = pk(svf(white(n) * xenv(n, 0.3, 15), 700, 1.5, 'bp'))
    x = mix(1.0 * modes, 0.8 * burst(3, 1000, 6000), 0.32 * thump(v.f(235), v.f(170), 26), 0.7 * sm)
    return deband(glue(x, 150, 250, 0.12))
def r_block_heavy(v):
    modes = modal([v.m(850) * r for r in STEEL], [1, 0.75, 0.6, 0.5, 0.35, 0.25], taus_lin(6, 60, 25), 0.45)
    n = n_of(0.14); sm = pk(svf(white(n) * xenv(n, 0.3, 18), 600, 1.5, 'bp'))
    x = mix(2.1 * modes, amp(-10) * ks(v.f(2200), 0.25, 0.996, 0.6), 0.28 * thump(v.f(200), v.f(145), 78),
            0.09 * sub_tail(85, 60, 95), 1.0 * burst(5, 600, 5000), 1.5 * sm, 1.2 * snap(1300, 4000, 20))
    return deband(glue(x, 250, 200, 0.15))
def r_counter(v):
    modes = modal([v.m(1350) * r for r in STEEL], [1, 0.7, 0.6, 0.45, 0.3, 0.2], taus_lin(6, 60, 25), 0.5)
    exc = burst(4, 2000, 9000); ring = ks(v.f(2600), 0.35, 0.996, 0.7, exc=exc * 0.35)
    n = n_of(0.14); bod = mix(0.30 * thump(v.f(245), v.f(175), 42), 0.6 * pk(bp(white(n), 300, 1500) * xenv(n, 0.3, 20)))
    x = mix(1.0 * modes, 0.35 * ring, 0.8 * burst(4, 800, 5000), 0.6 * burst(2, 2000, 9000), bod)
    return deband(sat(glue(x, 250, 200, 0.15), 1.5))
def r_guard(v):
    n = n_of(0.3)
    shk = pk(svf(white(n) * xenv(n, 2, 40), curve(n, v.f(1500), v.f(5000), 0.06), 4.0, 'bp'))
    glove = pk(bp(white(n), 320, 1050, 2) * xenv(n, 1.5, 45))   # padded-glove body: the cue was 85% pure air
    return mix(1.0 * shk, 1.1 * glove, amp(-12) * ks(v.f(3200), 0.08, 0.99, 0.6),
               0.5 * pk(lp(white(n_of(0.02)) * xenv(n_of(0.02), 0.5, 2), 1000)))
def r_guard_break(v):
    modes = modal([v.m(850) * r for r in STEEL], [1, 0.75, 0.6, 0.5, 0.35, 0.25], taus_lin(6, 60, 25), 0.45)
    shards = np.zeros(n_of(0.3))
    for _ in range(4):
        p = at(amp(-10) * ks(rng.uniform(3000, 7000), 0.09, 0.993, 0.7), rng.uniform(0, 0.09)); shards = mix(shards, p)
    x = mix(2.1 * modes, 1.2 * burst(5, 600, 5000), 1.1 * burst(6, 800, 6000), 1.3 * clinks([1900, 3300, 5100], 32),
            0.27 * thump(v.f(210), v.f(150), 70), 0.10 * sub_tail(85, 60, 82), 1.1 * snap(1300, 4200, 20), shards)
    return deband(glue(x, 220, 200, 0.15))
def r_stance_draw(v):
    n = n_of(0.45); tt = np.arange(n) / SR
    shing = pk(svf(white(n), curve(n, 1800, 6000, 0.22), 5.0, 'bp') * np.clip(tt / 0.22, 0, 1) ** 1.2 * np.exp(-np.maximum(tt - 0.22, 0) / 0.06))
    scab = pk(bp(white(n), 420, 1300, 2) * np.clip(tt / 0.22, 0, 1) ** 1.2 * np.exp(-np.maximum(tt - 0.22, 0) / 0.08))
    x = mix(1.0 * shing, 0.8 * scab, at(amp(-10) * ks(4400, 0.25, 0.996, 0.7), 0.18),
            at(0.5 * pk(lp(white(n_of(0.02)) * xenv(n_of(0.02), 0.3, 3), 1000)), 0.30))
    return glue(x, 250, 300, 0.15)
def r_iai(v):
    n = n_of(0.08); hiss = pk(bp(white(n), 3000, 6000) * xenv(n, 5, 25))
    n2 = n_of(0.12); sm = pk(svf(white(n2) * xenv(n2, 0.3, 18), curve(n2, 900, 450, 0.03), 1.2, 'bp'))
    x = mix(amp(-14) * hiss, at(mix(1.0 * whoosh(0.18, 700, 3200, 3.5, body_db=-8), amp(-8) * ks(4200, 0.3, 0.996, 0.7),
                                   amp(-7) * thump(200, 140, 55), 0.9 * sm, 0.5 * snap(1400, 4200, 10)), 0.06))
    return deband(glue(x, 300, 200, 0.15))

# ------------------------------------------------------------------ recipes: whooshes / movement
def r_swing_katana_light(v): return mix(whoosh(v.d(0.12), v.f(1200), v.f(4500), 4), amp(-16) * ks(5200, 0.06, 0.99, 0.7))
def r_swing_katana_heavy(v): return whoosh(v.d(0.18), v.f(700), v.f(3200), 3.5, body_db=-8)
def r_swing_saber_light(v): return whoosh(v.d(0.10), v.f(1000), v.f(3800), 3)
def r_swing_saber_heavy(v): return whoosh(v.d(0.16), v.f(600), v.f(2800), 3, body_db=-8)
def r_swing_greatsword_light(v):
    return mix(whoosh(v.d(0.24), v.f(180), v.f(1100), 2.5, body_db=-4), amp(-18) * ks(190, 0.2, 0.998, 0.3))
def r_swing_greatsword_heavy(v):
    d = v.d(0.32); x = whoosh(d, v.f(140), v.f(900), 2.5, body_db=-4) * 1.1
    n = n_of(0.12); rip = pk(hp(white(n), 2000) * np.hanning(n))
    return mix(x, at(amp(-12) * rip, d / 2 - 0.06))
def r_swing_shortblade_light(v): return whoosh(v.d(0.08), v.f(1500), v.f(6000), 3.5)
def r_swing_shortblade_heavy(v): return mix(whoosh(v.d(0.12), v.f(900), v.f(4500), 3.5), amp(-12) * body(400, 40))
def r_spin(v):
    n = n_of(0.09); w = np.sin(np.pi * np.arange(n) / n) ** 1.2
    return mix(0.8 * burst(8, 2000, 6000), pk(svf(white(n), curve(n, v.f(1200), v.f(3500), 0.06), 3, 'bp') * w),
               0.6 * pk(bp(white(n), 350, 1100, 2) * w), np.zeros(n_of(0.13)))
def r_skid(v):
    n = n_of(0.3); tt = np.arange(n) / SR
    sk = pk(hp(white(n), 2000) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * tt)) * xenv(n, 3, 120))
    return mix(1.0 * sk, 0.6 * pk(lp(grains(3, (12, 20), 200, 4000, 0.2), 900)), 0.35 * whoosh(0.25, v.f(250), v.f(900), 2.5))
def r_getup(v):
    n = n_of(0.15)
    return mix(1.0 * grains(6, (3, 5), 2000, 6000, 0.15), 1.3 * pk(bp(white(n), 350, 1100, 2) * xenv(n, 1, 26)),
               amp(-10) * body(800, 25))
def r_dizzy(v):
    n1 = ks(660, 0.5, 0.975, 0.35); n2 = at(ks(520, 0.5, 0.975, 0.35), 0.12)
    x = mix(n1, n2); rate = 2 ** (0.4 / 12 * np.sin(2 * np.pi * 6 * np.arange(len(x) + 8) / SR))
    idx = np.cumsum(rate) - rate[0]; idx = idx[idx < len(x) - 1]
    return lp(np.interp(idx, np.arange(len(x)), x), 3000)
def r_launch(v):
    n = n_of(0.3); tt = np.arange(n) / SR
    rise = pk(svf(white(n), curve(n, v.f(500), v.f(4000), 0.22), 3, 'bp') * np.clip(tt / 0.2, 0, 1) ** 1.5 * np.exp(-np.maximum(tt - 0.22, 0) / 0.04))
    return mix(whoosh(0.16, 600, 2800, 3, body_db=-8), 0.7 * rise, at(amp(-12) * ks(3600, 0.15, 0.995, 0.6), 0.16), np.zeros(n + n_of(0.06)))
def r_sweep_low(v):
    n = n_of(0.22); tt = np.arange(n) / SR
    scrape = pk(hp(white(n), 1500) * (0.7 + 0.3 * np.sin(2 * np.pi * 40 * tt)) * np.sin(np.pi * tt / 0.22) ** 1.5)
    return mix(whoosh(0.22, 250, 900, 2.5), 0.35 * scrape, at(0.5 * scuff(), 0.02))
def r_dive(v):
    n = n_of(0.5); tt = np.arange(n) / SR
    core = pk(svf(white(n), curve(n, 3500, 1200, 0.45), 2.5, 'bp') * np.sin(np.pi * np.clip(tt / 0.5, 0, 1)) ** 1.2)
    flut = pk(hp(white(n), 2000) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * tt)) * np.sin(np.pi * np.clip(tt / 0.5, 0, 1)))
    swell = pk(bp(white(n), 260, 950, 2) * np.sin(np.pi * np.clip(tt / 0.5, 0, 1)) ** 2)
    return mix(core, amp(-10) * flut, 0.7 * swell)
def r_dash(v):
    n = n_of(0.32); tt = np.arange(n) / SR
    core = pk(svf(white(n), curve(n, 600, 2500, 0.25), 2, 'bp') * np.sin(np.pi * np.clip(tt / 0.32, 0, 1)) ** 1.4)
    cloth = pk(hp(white(n), 2500) * np.sin(np.pi * np.clip(tt / 0.32, 0, 1)) ** 2)
    mid = pk(bp(white(n), 350, 1100, 2) * np.sin(np.pi * np.clip(tt / 0.32, 0, 1)) ** 1.4)
    return mix(core, 0.45 * mid, 0.5 * scuff(), at(0.4 * scuff(), 0.07), amp(-12) * cloth, np.zeros(n + n_of(0.04)))
def r_jump(v):
    n = n_of(0.2); tt = np.arange(n) / SR
    core = pk(svf(white(n), curve(n, v.f(500), v.f(1800), 0.15), 2, 'bp') * np.sin(np.pi * np.clip(tt / 0.2, 0, 1)) ** 1.4)
    return mix(core, amp(-8) * scuff(), np.zeros(n + n_of(0.04)))
def r_throw(v):
    n = n_of(0.28); tt = np.arange(n) / SR
    core = pk(svf(white(n), curve(n, 700, 2600, 0.2), 2.5, 'bp') * np.sin(np.pi * np.clip(tt / 0.28, 0, 1)) ** 1.4)
    am = pk(bp(white(n), 2000, 5000) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * tt)) * np.sin(np.pi * np.clip(tt / 0.28, 0, 1)))
    return mix(core, 0.4 * am, np.zeros(n + n_of(0.04)))
def r_heavy_leap(v):
    cl = mix(*[at(clinks([rng.uniform(2200, 4400), rng.uniform(2600, 5200)], 25), i * 0.02) for i in range(3)])
    n = n_of(0.4); tt = np.arange(n) / SR
    rise = pk(svf(white(n), curve(n, 300, 1200, 0.3), 2, 'bp') * np.sin(np.pi * np.clip(tt / 0.4, 0, 1)) ** 1.3)
    return mix(0.7 * pk(cl), 0.6 * sine(90, 50, 60), 1.0 * rise)
def r_slam_windup(v):
    n = n_of(0.34); tt = np.arange(n) / SR
    core = pk(svf(white(n), curve(n, 900, 220, 0.3), 2, 'bp') * np.sin(np.pi * np.clip(tt / 0.34, 0, 1)) ** 1.3)
    swish = pk(hp(white(n_of(0.2)), 2000) * xenv(n_of(0.2), 8, 60))
    return mix(core, at(0.5 * swish, 0.04), at(0.4 * clinks([2600, 3900], 25), 0.01), np.zeros(n + n_of(0.04)))
def r_charge(v):
    n = n_of(0.62); tt = np.arange(n) / SR; rel = np.exp(-np.maximum(tt - 0.56, 0) / 0.02)
    breath = pk(svf(white(n), curve(n, 250, 1800, 0.5), 2, 'bp') * (1 - np.exp(-tt / 0.25))) * rel
    cl = mix(*[at(clinks([720 * f * r for r in (1, 1.5, 2.0, 2.9)], 60, detune=0.006), p) for f, p in ((0.94, 0), (1.0, 0.14), (1.06, 0.30))])
    creak = pk(svf(white(n), 900, 6, 'bp') * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * tt)) * xenv(n, 5, 120))
    push = pk(lp(white(n), 200) * (1 - np.exp(-tt / 0.3))) * rel
    hb = mix(at(sine(70, 50, 60), 0.05), at(sine(70, 50, 60), 0.30))
    hum = ks(180, 0.8, 0.999, 0.25); hum = stretch(hum, (1.0, 1.333)); hum = hum[:n] if len(hum) >= n else np.concatenate([hum, np.zeros(n - len(hum))])
    hum = hum * (1 - 0.15 * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tt))) * rel
    return mix(1.0 * breath, amp(-10) * pk(cl), amp(-16) * creak, 0.5 * push, 0.5 * hb, amp(-18) * hum)
def r_blink(v):
    n = n_of(0.18); tt = np.arange(n) / SR
    swell = pk(svf(white(n), curve(n, 8000, 600, 0.18), 1.5, 'hp') * (tt / 0.18) ** 2)
    pop = mix(0.8 * burst(3, 1000, 6000), pk(osc(curve(n_of(0.06), 1200, 300, 0.03)) * xenv(n_of(0.06), 0.3, 12)))
    tail = pk(lp(white(n_of(0.4)), 1500) * xenv(n_of(0.4), 1, 60))
    x = mix(swell, at(pop, 0.18), at(0.5 * tail, 0.19))
    return glue(x, 200, 200, 0.15)
def r_blink_out(v):
    n = n_of(0.35); tt = np.arange(n) / SR
    f = curve(n, 250, 2800, 0.045); ph = 2 * np.pi * np.cumsum(f) / SR
    vwip = np.sin(ph + 2.0 * np.exp(-tt / 0.04) * np.sin(7 * ph)) * xenv(n, 0.5, 60)
    pings = np.zeros(n)
    for _ in range(rng.integers(4, 7)):
        p = at(ks(rng.uniform(3000, 7000), rng.uniform(0.04, 0.09), 0.995, 0.7), rng.uniform(0, 0.12)); pings = mix(pings, p)
    mid = pk(bp(white(n), 340, 1150, 2) * xenv(n, 1.0, 70))
    x = mix(0.85 * pk(vwip), 1.5 * mid, amp(-14) * pk(pings), 0.4 * thump(190, 130, 45), 0.6 * burst(4, 2000, 8000, 30))
    return glue(x, 250, 200, 0.15)
def r_whirl_loop(v):
    rot = 6.0; n = n_of(1.0); tt = np.arange(n) / SR; s = np.sin(2 * np.pi * rot * tt)
    core = pk(svf(white(n), 900 * 2 ** (0.8 * s), 3.0, 'bp') * (0.35 + 0.65 * np.maximum(0, s) ** 2))
    sw = np.zeros(n)
    for k in range(6):
        p = int((k + 0.25) / rot * SR); b = burst(8, 2000, 6000); m = min(len(b), n - p); sw[p:p + m] += b[:m]
    wub = pk(lp(white(n), 300)) * (1 - 0.4 * (0.5 - 0.5 * np.cos(2 * np.pi * rot * tt)))
    x = core + amp(-8) * sw + 0.5 * wub
    i0 = int(SR / rot); i1 = int(5 * SR / rot); seg = x[i0:i1].copy(); m = n_of(0.03)
    w = np.linspace(0, 1, m); seg[:m] = seg[:m] * w + x[i1:i1 + m] * (1 - w)
    return seg
def r_smash(v):
    shards = np.zeros(n_of(0.3))
    for _ in range(6): shards = mix(shards, at(ks(rng.uniform(3000, 8000), 0.1, 0.994, 0.7), rng.uniform(0, 0.15)))
    x = mix(0.8 * burst(3, 1000, 8000), 1.0 * clinks([v.m(1100), v.m(1900), v.m(3300)], 30), amp(-8) * pk(shards),
            at(0.6 * pk(lp(grains(8, (6, 14), 300, 5000, 0.2), 2500)), 0.02))
    return glue(x, 300, 200, 0.15)

# ------------------------------------------------------------------ recipes: steps / UI / rounds
def step_core(v):
    n = n_of(0.1)
    heel = pk(reson(bp(white(n), 120, 800, 2) * xenv(n, 0.5, 22), 245, 2))
    toe = pk(reson(bp(white(n), 260, 1500, 2) * xenv(n, 0.5, 14), 520, 2))
    scrape = pk(bp(white(n), 500, 1900, 2) * xenv(n, 0.4, 9))
    grit = pk(hp(white(n), 3000) * xenv(n, 0.3, 10))
    return mix(0.85 * heel, at(amp(-3) * toe, 0.025), 0.80 * scrape, amp(-14) * grit)
def r_step(v): return step_core(v)
def r_step_armor(v):
    return mix(step_core(v), amp(-10) * clinks([v.m(2600), v.m(4100)], 25), amp(-18) * grains(6, (3, 5), 3000, 8000, 0.06))
def r_ui_move(v):
    return mix(1.0 * modal([1900, 4700], [1, 0.6], [0.006, 0.004], 0.06),
               0.8 * modal([620, 940], [1, 0.5], [0.014, 0.010], 0.06), 0.6 * burst(1, 200, 6000),
               0.5 * pk(bp(white(n_of(0.03)) * xenv(n_of(0.03), 0.3, 4), 300, 900, 2)))
def r_ui_confirm(v):
    ratios = (1, 2.0, 2.4, 3.01, 4.5); amps = (1, 0.6, 0.45, 0.35, 0.2)
    b1 = modal([1180 * r for r in ratios], amps, taus_lin(5, 300, 80), 0.6, 0.002)
    b2 = modal([1180 * 2 ** (4 / 12) * r for r in ratios], amps, taus_lin(5, 300, 80), 0.6, 0.002)
    thock = pk(lp(white(n_of(0.05)) * xenv(n_of(0.05), 0.3, 8), 600))
    return mix(b1, 0.6 * thock, at(0.9 * b2, 0.09), at(0.5 * thock, 0.09))
def r_ui_lock(v):
    st = modal([2200 * r for r in STEEL], [1, 0.6, 0.5, 0.4, 0.25, 0.2], [0.04] * 6, 0.3)
    bell = modal([880 * r for r in (1, 2.0, 2.4, 3.01, 4.5)], [1, 0.6, 0.45, 0.35, 0.2], taus_lin(5, 350, 120), 0.7, 0.002)
    return mix(0.9 * burst(3, 1000, 5000), 0.8 * st, 0.7 * sine(250, 120, 30), amp(-8) * bell)
def r_pickup(v):
    slide = ks(2600, 0.1, 0.995, 0.7); slide = stretch(slide, (1.0, 1.31)); n = n_of(0.12)
    pouch = pk(bp(white(n), 380, 1200, 2) * xenv(n, 0.5, 22))    # the leather it comes off: was 98% bare air
    return mix(0.4 * slide, at(0.42 * clinks([4200, 6300], 25), 0.06), 1.25 * clinks([760, 1150], 36),
               1.3 * pouch, amp(-10) * pk(lp(white(n_of(0.04)) * xenv(n_of(0.04), 1, 12), 800)))
def r_round_gong(v):
    sec = 4.0; tt = t(sec); f0 = 95.0; out = np.zeros(len(tt))
    parts = [(f0 * k ** 1.02, (0.45 if k == 1 else 1.0) / k ** 0.35) for k in range(1, 13)]
    parts += [(f, 1.15 * (f0 / f) ** 0.45) for f in np.exp(rng.uniform(math.log(400), math.log(5000), 28))]
    for f, a in parts:
        tau = float(np.clip(1.6 * (200 / f) ** 0.4, 0.15, 2.2)); det = rng.uniform(0.4, 1.5)
        rise = rng.uniform(0.03, 0.25) if f > 400 else 0.004
        e = np.exp(-tt / tau) * (1 - np.exp(-tt / rise))
        for s in (-1, 1): out += 0.5 * a * np.sin(2 * np.pi * (f + s * det) * tt) * e
    out = pk(out) * (1 + 0.15 * np.sin(2 * np.pi * 2.3 * tt))
    strike = mix(pk(bp(white(n_of(0.2)), 250, 1800, 2) * xenv(n_of(0.2), 0.3, 25)), 0.5 * thump(205, 150, 70),
                 0.5 * snap(1300, 4200, 16))
    n = n_of(2.0); ts = np.arange(n) / SR
    fc = np.where(ts < 0.2, 800 * (4500 / 800) ** (ts / 0.2), 4500 * (1200 / 4500) ** np.clip((ts - 0.2) / 1.5, 0, 1))
    splash = pk(svf(white(n), fc, 1.5, 'bp') * xenv(n, 3, 900))
    x = mix(out, 1.3 * strike, 0.45 * splash)
    return deband(sat(glue(x, 600, 300, 0.18), 1.3))
def r_round_start(v):
    n = n_of(0.25); tt = np.arange(n) / SR
    riser = pk(svf(white(n), curve(n, 200, 3000, 0.25), 1.2, 'hp') * (tt / 0.25) ** 2)
    n2 = n_of(0.5)
    taiko = mix(pk(bp(white(n2), 130, 700, 2) * xenv(n2, 0.5, 80)), 0.7 * thump(210, 140, 110),
                0.18 * sub_tail(85, 58, 130), 0.9 * pk(bp(white(n_of(0.1)), 600, 2000) * xenv(n_of(0.1), 0.3, 15)))
    splash = pk(hp(white(n2), 4000) * xenv(n2, 1, 250))
    x = mix(0.6 * riser, at(taiko, 0.25), at(amp(-10) * splash, 0.25))
    return deband(peq(glue(x, 500, 150, 0.20), 1800, 0.8, -3))
def r_ko(v):
    imp = crit_core(v)
    tail = stretch(glue(imp, 1200, 120, 0.35), (1.0, 0.72), over_s=1.0)
    n = n_of(1.6); tt = np.arange(n) / SR
    idx = 3 * np.clip(tt / 0.6, 0, 1)
    fm = lp(np.sin(2 * np.pi * 160 * tt + idx * np.sin(2 * np.pi * 320 * tt)) * np.exp(-tt / 0.8) * (1 - np.exp(-tt / 0.01)), 1100)
    nz = sat(pk(bp(white(n_of(0.6)), 420, 1700) * xenv(n_of(0.6), 1, 300)), 2.5)
    pings = np.zeros(n)
    for _ in range(8): pings = mix(pings, at(ks(rng.uniform(2000, 6000), rng.uniform(0.08, 0.2), 0.996, 0.7), rng.uniform(0.2, 0.9)))
    return deband(mix(tail, 0.5 * pk(fm), 0.7 * nz, 0.5 * snap(1300, 4200, 18), amp(-18) * pk(pings)))

# name -> (category, variants, recipe, fmt)
RECIPES = {
    'hit_light': ('impact', 3, r_hit_light), 'hit_heavy': ('impact', 3, r_hit_heavy), 'hit_crit': ('impact', 2, r_hit_crit),
    'finisher': ('impact', 2, r_finisher), 'body_fall': ('impact', 2, r_body_fall), 'body_fall_armor': ('impact', 2, r_body_fall_armor),
    'bounce': ('impact', 2, r_bounce), 'land': ('impact', 2, r_land), 'crouch': ('impact', 2, r_crouch), 'slam': ('impact', 1, r_slam),
    'armor': ('impact', 2, r_armor), 'smash': ('impact', 2, r_smash),
    'block': ('steel', 3, r_block), 'block_heavy': ('steel', 2, r_block_heavy), 'counter': ('steel', 2, r_counter),
    'guard': ('steel', 2, r_guard), 'guard_break': ('steel', 2, r_guard_break), 'stance_draw': ('steel', 1, r_stance_draw), 'iai': ('steel', 1, r_iai),
    'swing_katana_light': ('whoosh', 3, r_swing_katana_light), 'swing_katana_heavy': ('whoosh', 3, r_swing_katana_heavy),
    'swing_saber_light': ('whoosh', 3, r_swing_saber_light), 'swing_saber_heavy': ('whoosh', 3, r_swing_saber_heavy),
    'swing_greatsword_light': ('whoosh', 3, r_swing_greatsword_light), 'swing_greatsword_heavy': ('whoosh', 3, r_swing_greatsword_heavy),
    'swing_shortblade_light': ('whoosh', 3, r_swing_shortblade_light), 'swing_shortblade_heavy': ('whoosh', 3, r_swing_shortblade_heavy),
    'spin': ('whoosh', 3, r_spin), 'skid': ('whoosh', 2, r_skid), 'launch': ('whoosh', 2, r_launch), 'sweep_low': ('whoosh', 1, r_sweep_low),
    'dive': ('whoosh', 1, r_dive), 'dash': ('whoosh', 1, r_dash), 'jump': ('whoosh', 2, r_jump), 'throw': ('whoosh', 1, r_throw),
    'getup': ('move', 2, r_getup), 'dizzy': ('move', 1, r_dizzy), 'heavy_leap': ('move', 1, r_heavy_leap), 'slam_windup': ('move', 1, r_slam_windup),
    'charge': ('move', 1, r_charge), 'blink': ('move', 1, r_blink), 'blink_out': ('move', 1, r_blink_out),
    'whirl_loop': ('loop', 1, r_whirl_loop, 'wav'),
    'step': ('step', 4, r_step), 'step_armor': ('step', 4, r_step_armor),
    'ui_move': ('ui', 1, r_ui_move), 'ui_confirm': ('ui', 1, r_ui_confirm), 'ui_lock': ('ui', 1, r_ui_lock), 'pickup': ('ui', 1, r_pickup),
    'round_gong': ('gong', 1, r_round_gong), 'round_start': ('gong', 1, r_round_start), 'ko': ('ko', 1, r_ko),
}
def expected_files():
    out = {}
    for name, spec in RECIPES.items():
        cat, n, _ = spec[:3]; ext = spec[3] if len(spec) > 3 else 'mp3'
        for f in ([f'{name}.{ext}'] if n == 1 else [f'{name}_{i}.{ext}' for i in range(1, n + 1)]): out[f] = name
    return out

def write_variants(name, fn, n, cat, fmt='mp3'):
    for i in range(1, n + 1):
        seed(name, i); v = Var(i, n); write(f'{name}_{i}', fn(v), cat, fmt)
def sfx_all(only=()):
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    for name, spec in RECIPES.items():
        if only and name not in only: continue
        cat, n, fn = spec[:3]; fmt = spec[3] if len(spec) > 3 else 'mp3'
        if n == 1:
            seed(name); write(name, fn(Var(1, 1)), cat, fmt, loop=(cat == 'loop'), fade_frac=0.3 if name == 'round_gong' else 0.1)
        else: write_variants(name, fn, n, cat, fmt)
    if not only:
        keep = set(expected_files())
        for p in sorted(SFX_DIR.iterdir()):
            if p.suffix in ('.mp3', '.wav') and p.name not in keep: p.unlink(); print(f'  removed stale sfx/{p.name}')

# ------------------------------------------------------------------ voice lines
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
SHOUTS = ('da', 'dua', 'dj')
FORBIDDEN_VOICES = {'Fred', 'Ralph', 'Albert', 'Junior', 'Kathy', 'Bad News', 'Good News', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Organ', 'Wobble', 'Jester', 'Superstar'}
VOICE_CAPS = [(re.compile(r'^announcer_'), 3.5), (re.compile(r'_(hurt|kiai|ko)\d*$'), 0.6), (re.compile(r'_(da|dua|dj)\d*$'), 1.2), (re.compile(r'_rivalry\d*$'), 6.5), (re.compile(r'.'), 3.5)]

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<i2').astype(np.float64) / 32768.0

def voice_plan(spec):
    """expand tools/voice-lines.json into render jobs: (stem, who, key, text, voice, rate, pbas, target_db)"""
    jobs = []
    for who, cfg in spec.items():
        grunt = cfg.get('grunt', {})
        for key, line in cfg['lines'].items():
            if isinstance(line, str): line = {'text': line}
            items = line['text'] if isinstance(line['text'], list) else [line['text']]
            is_grunt = bool(line.get('grunt')); donor = grunt if is_grunt else {}
            variants = int(line.get('variants', 2 if key in SHOUTS else 1)); total = len(items) * variants
            voice = line.get('voice') or donor.get('voice') or cfg['voice']
            rate = line.get('rate') or donor.get('rate') or cfg.get('rate', 175)
            pbas = line.get('pbas') or donor.get('pbas') or cfg.get('pbas')
            target = line.get('targetDb', -14 if is_grunt else cfg.get('targetDb', -12))
            for n in range(total):
                text = items[n % len(items)]
                if total == 1: po, rm = 0, 1.0
                elif key in SHOUTS: po, rm = ((-1, 1.0), (1, 1.0))[n % 2]
                else: po, rm = ((-1, 0.9), (0, 1.0), (1, 1.12))[n % 3]
                stem = f'{who}_{key}' + (str(n + 1) if total > 1 else '')
                jobs.append((stem, who, key, text, voice, int(round(rate * rm)), None if pbas is None else pbas + po, target))
    return jobs

def voice_all(only=()):
    spec = json.loads((ROOT / 'tools' / 'voice-lines.json').read_text())
    VOICE_DIR.mkdir(parents=True, exist_ok=True); produced = []
    for stem, who, key, text, voice, rate, pbas, target in voice_plan(spec):
        produced.append(stem)
        if only and who not in only: continue
        cfg = spec[who]; aiff = VOICE_DIR / f'{stem}.aiff'; raw = VOICE_DIR / f'{stem}.raw.wav'; wavp = VOICE_DIR / f'{stem}.wav'; mp3 = VOICE_DIR / f'{stem}.mp3'
        say_text = (f'[[pbas {pbas}]] ' if pbas is not None else '') + text
        subprocess.run(['say', '-v', voice, '-r', str(rate), '-o', str(aiff), say_text], check=True)
        if 'filter_complex' in cfg:
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(aiff), '-filter_complex', cfg['filter_complex'].replace('TRIM', TRIM), '-map', '[out]']
        else:
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(aiff), '-af', cfg['fx'].replace('TRIM', TRIM)]
        subprocess.run(cmd + ['-ar', str(SR), '-ac', '1', str(raw)], check=True)
        x = decode(raw)
        y = hp(x, 100, 2); w = min(len(y), n_of(0.05)); c = np.concatenate([[0.0], np.cumsum(y * y)]); e = (c[w:] - c[:-w]) / w
        cur = 10 * math.log10(max(float(e.max()), 1e-12)); x = softlimit(x * amp(target - cur), -1.8)
        x = finish(x, 0.05); write_wav(wavp, x)
        encode_mp3(wavp, mp3, VOICE_MP3_ARGS)
        for p in (aiff, raw, wavp): p.unlink()
        print(f'  voice/{stem + ".mp3":26s} {len(x) / SR:4.2f}s  {voice:7s} r{rate:<4d} {"" if pbas is None else "pbas " + str(pbas):8s} "{text}"')
    if not only:
        for p in sorted(VOICE_DIR.glob('*.mp3')):
            if p.stem not in produced: p.unlink(); print(f'  removed stale voice/{p.name}')
    files = sorted(p.stem for p in VOICE_DIR.glob('*.mp3'))
    (VOICE_DIR / 'index.json').write_text(json.dumps(files)); print(f'  index.json: {len(files)} voice files')

# ------------------------------------------------------------------ check
def check():
    fails = []; rows = []
    def ok(cond, msg):
        if not cond: fails.append(msg)
        return cond
    exp = expected_files(); present = {p.name for p in SFX_DIR.iterdir() if p.suffix in ('.mp3', '.wav')}
    for f in sorted(set(exp) - present): ok(False, f'missing sfx/{f}')
    for f in sorted(present - set(exp)): ok(False, f'stray sfx/{f}')
    old_dir = SCRATCH / 'sfx-old'; ab = []; spk = {}
    for f in sorted(present & set(exp)):
        base = exp[f]; cat = RECIPES[base][0]; tgt = target_for(base, cat); x = decode(SFX_DIR / f); dur = len(x) / SR
        peak = db(np.max(np.abs(x))); loud = loud_db(x); flags = []
        sub, low, mid, hi, air = power_bands(x[:n_of(0.3)] if base == 'round_gong' else x)
        s_rms = spk_rms(x); spk.setdefault(base, []).append(s_rms)
        if not ok(peak <= -0.9, f'{f}: peak {peak:.2f} dBFS > -0.9'): flags.append('PEAK')
        if not ok(int(np.sum(np.abs(x) >= 0.999)) == 0, f'{f}: clipped samples'): flags.append('CLIP')
        if not ok(abs(float(np.mean(x))) < 3e-3, f'{f}: DC offset {float(np.mean(x)):+.4f}'): flags.append('DC')
        if not ok(abs(loud - tgt) <= 2.0, f'{f}: loudness {loud:.1f} dB vs target {tgt:.1f} ({cat})'): flags.append('LOUD')
        if base == 'whirl_loop':
            m = n_of(0.03); a = db(np.sqrt(np.mean(x[:m] ** 2))); b = db(np.sqrt(np.mean(x[-m:] ** 2)))
            if not ok(abs(a - b) <= 1.0, f'{f}: loop seam {a:.1f} vs {b:.1f} dB'): flags.append('SEAM')
        else:
            tail = db(np.sqrt(np.mean(x[-n_of(0.01):] ** 2))) - peak
            if not ok(tail < -55, f'{f}: tail {tail:.1f} dB rel peak in the last 10 ms'): flags.append('TAIL')
        # A: weight lives in 120-300 Hz and cracks in 1-4 kHz, not in the sub a small speaker cannot move
        if base in WEIGHT_FAMILY:
            if not ok(sub <= 0.35, f'{f}: {sub * 100:.0f}% of power below 120 Hz > 35%'): flags.append('SUB')
            if not ok(mid + hi >= 0.40, f'{f}: only {(mid + hi) * 100:.0f}% in 300 Hz-4 kHz < 40%'): flags.append('MIDHI')
        # B: bright cues need a body, so they are not bare hiss
        elif base in BRIGHT_FAMILY or base.startswith('swing_'):
            if not ok(air <= 0.70, f'{f}: {air * 100:.0f}% of power above 4 kHz > 70%'): flags.append('AIR')
            if not ok(mid >= 0.15, f'{f}: only {mid * 100:.0f}% in 300-1200 Hz < 15%'): flags.append('MID')
        rows.append(f'  {f:32s} {dur:5.2f}s  peak {peak:5.1f}  loud {loud:6.1f} ({tgt:5.1f})  '
                    f'sub {sub * 100:3.0f}% mid+hi {(mid + hi) * 100:3.0f}% air {air * 100:3.0f}%  spk {s_rms:6.1f}  {" ".join(flags)}')
        if f.endswith(('_1.mp3',)) or f == f'{base}.mp3' or f == f'{base}.wav':
            oldp = old_dir / f'{base}.mp3'
            if not oldp.exists(): oldp = old_dir / f'{base}_1.mp3'
            if oldp.exists():
                xo = decode(oldp); ab.append(f'  {base:24s} old {loud_db(xo):6.1f} dB / {centroid(xo):6.0f} Hz   new {loud:6.1f} dB / {centroid(x):6.0f} Hz')
            else: ab.append(f'  {base:24s} old    (new)            new {loud:6.1f} dB / {centroid(x):6.0f} Hz')
    print('SFX'); print('\n'.join(rows))
    # C: small-speaker loudness consistency within a family (spk_rms = HP-200 RMS, dBFS)
    S = {b: float(np.mean(v)) for b, v in spk.items()}
    crows = []
    def rel(a, b, lo, hi, how):
        if a not in S or b not in S: return
        d = S[b] - S[a]; good = lo - 0.001 <= d <= hi + 0.001
        ok(good, f'spk_rms: {b} - {a} = {d:+.2f} dB, want {how}')
        crows.append(f'  {b:16s} - {a:16s} {d:+6.2f} dB  ({how}){"" if good else "   FAIL"}')
    rel('hit_light', 'hit_heavy', 1.5, 5, '1.5..5'); rel('hit_heavy', 'hit_crit', 1.5, 5, '1.5..5')
    rel('hit_crit', 'finisher', 1.5, 5, '1.5..5')
    for q in ('land', 'crouch', 'step', 'step_armor', 'getup'): rel(q, 'hit_heavy', 8.0, 60, '>= 8')
    rel('hit_crit', 'ko', -3, 3, 'within 3'); rel('hit_crit', 'slam', -3, 3, 'within 3')
    rel('hit_light', 'block', -3, 3, 'within 3'); rel('hit_heavy', 'counter', -2, 2, 'within 2')
    print('SPK_RMS (HP-200 RMS, dBFS)'); print('\n'.join(crows))
    # voices
    spec = json.loads((ROOT / 'tools' / 'voice-lines.json').read_text())
    for who, cfg in spec.items():
        voices = {cfg['voice'], cfg.get('grunt', {}).get('voice')} | {l.get('voice') for l in cfg['lines'].values() if isinstance(l, dict)}
        for vname in voices:
            if vname: ok(vname.split(' (')[0] not in FORBIDDEN_VOICES, f'voice-lines.json: {who} uses forbidden voice {vname}')
        chain = cfg.get('filter_complex') or cfg.get('fx', '')
        for m in re.finditer(r'asetrate=44100\*([0-9.]+)', chain):
            ok(abs(float(m.group(1)) - 1) <= 0.0401, f'voice-lines.json: {who} asetrate {m.group(1)} shifts pitch by more than 4%')
    stems = sorted(p.stem for p in VOICE_DIR.glob('*.mp3'))
    idx = json.loads((VOICE_DIR / 'index.json').read_text()) if (VOICE_DIR / 'index.json').exists() else []
    ok(sorted(idx) == stems, 'voice/index.json does not match the folder')
    want = {j[0] for j in voice_plan(spec)}
    for s in sorted(want - set(stems)): ok(False, f'missing voice/{s}.mp3')
    vrows = []
    for s in stems:
        x = decode(VOICE_DIR / f'{s}.mp3'); dur = len(x) / SR; peak = db(np.max(np.abs(x))); cap = next(c for r, c in VOICE_CAPS if r.search(s))
        flags = []
        if not ok(dur <= cap, f'{s}: {dur:.2f}s exceeds the {cap}s cap'): flags.append('LONG')
        if not ok(peak <= -0.9, f'{s}: peak {peak:.2f} dBFS'): flags.append('PEAK')
        vrows.append(f'  {s:26s} {dur:4.2f}s (cap {cap})  peak {peak:5.1f}  loud {loud_db(x):6.1f}  {" ".join(flags)}')
    print('VOICE'); print('\n'.join(vrows))
    print('A/B (old = $SCRATCH/sfx-old)'); print('\n'.join(ab))
    total = sum(p.stat().st_size for d in (SFX_DIR, VOICE_DIR) for p in d.iterdir()) / 1e6
    print(f'total audio size: {total:.2f} MB')
    if fails:
        print(f'\nFAILED ({len(fails)}):'); print('\n'.join('  ' + f for f in fails)); sys.exit(1)
    print('\nall checks passed')

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    what = args[0] if args else 'sfx'; rest = tuple(args[1:])
    if what in ('sfx', 'all'): sfx_all(rest if what == 'sfx' else ())
    if what in ('voice', 'all'): voice_all(rest if what == 'voice' else ())
    if what == 'check': check()
