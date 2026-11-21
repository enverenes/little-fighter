"""Isana's ultimate charge / release layers, made with the recipe of tools/combat-audio.py (its helpers are
reused as-is, the batch job is not run, so every other fighter's files stay byte-identical).

Run: python3 tools/isana/sfx.py   (numpy, scipy, ffmpeg)
"""
import pathlib

import numpy as np

root = pathlib.Path(__file__).resolve().parents[2]
src = (root / 'tools/combat-audio.py').read_text()
lib: dict = {'__file__': str(root / 'tools/combat-audio.py'), '__name__': 'combat_audio_lib'}
exec(compile(src[:src.index('# Dark open fifths')], 'combat-audio.py', 'exec'), lib)
SR, filt, tone, save = lib['SR'], lib['filt'], lib['tone'], lib['save']
rng = np.random.default_rng(4133)

# Deep water: a low F choir, a whale's rising call and rising bubbles gather over the half-second charge
ROOT, DURATION, WET = 87.31, .5, .42
t = np.arange(int((DURATION + .15) * SR)) / SR
u = np.clip(t / DURATION, 0, 1)
swell = np.sin(u * np.pi / 2) ** 2 * np.clip((DURATION + .1 - t) / .1, 0, 1)
choir = sum(tone(t, ROOT * r * (1 + det), 2 * r) * a for r, a in [(1, .34), (1.5, .2), (2.003, .12), (3, .06)] for det in (-.004, .004))
call = tone(t, 330, 260) * (.14 + .05 * tone(t, 6)) * u
bubbles = filt(rng.normal(0, 1, len(t)), 500, 1800) * (0.5 + 0.5 * np.sign(tone(t, 23 + 30 * u)))
save('ult_charge_isana', (choir + call + bubbles * .22) * swell, WET)

# The breach: a deep displacement boom, the whale's answering bellow and a long hiss of spray
t = np.arange(int(1.35 * SR)) / SR
body = sum(tone(t, ROOT * r) * a * np.exp(-t / (.34 + r * .1)) for r, a in [(1, .6), (2, .34), (3.02, .16)])
sub = tone(t, 58, -20) * np.exp(-t / .3) * .32
bellow = (tone(t, 196, -90) * .16 + tone(t, 294, -120) * .07) * np.clip(t / .08, 0, 1) * np.exp(-t / .5)
spray = filt(rng.normal(0, 1, len(t)), 1200, 7000) * np.exp(-t / .38) * .45
save('ult_release_isana', (body + sub + bellow + spray) * (1 - np.exp(-t / .002)), WET + .1)
