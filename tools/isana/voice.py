"""Isana's ultimate incantation, rendered like the others (Kokoro-82M TTS + the effect helpers of
tools/incantations.py) but on its own, so the other fighters' lines are left exactly as they are.

Usage: KOKORO_DIR=<folder where `npm i kokoro-js@1.2.1` was run> python3 tools/isana/voice.py
Writes public/audio/performed/isana_ultimate.mp3 and adds it to index.json / sources.json.
"""
import json
import os
import pathlib
import subprocess
import tempfile

root = pathlib.Path(__file__).resolve().parents[2]
out = root / 'public/audio/performed'

# Reuse the shared DSP (everything above the script's entry point) without running its batch job
src = (root / 'tools/incantations.py').read_text()
lib: dict = {'__file__': str(root / 'tools/incantations.py'), '__name__': 'incantations_lib'}
exec(compile(src[:src.index("if not os.environ.get('KOKORO_DIR')")], 'incantations.py', 'exec'), lib)
db, lp, shift, echo, reverb = lib['db'], lib['lp'], lib['shift'], lib['echo'], lib['reverb']

# "Take them!" lands as the whale comes down on the causeway (~0.97 s into the ultimate)
LINE = dict(parts=[('Leviathan...', 0), ('Take them!', -.1)], voice='bf_isabella', speed=.92, semis=-2, fx='deep')
# A sub-octave swell under the words, a slow echo like a call across open water, a vast dark hall
lib['FX']['deep'] = lambda x: reverb(echo(x + db(-13) * lp(shift(x, -12), 900), .24, .33, -13, 1600, 3), 2.6, 1900, -8)

if not os.environ.get('KOKORO_DIR'):
    raise SystemExit('Set KOKORO_DIR (see the docstring).')
with tempfile.TemporaryDirectory() as d:
    tmp = pathlib.Path(d)
    jobs = [dict(text=text, voice=LINE['voice'], speed=LINE['speed'], out=str(tmp / f'isana_{i}.wav'))
            for i, (text, _) in enumerate(LINE['parts'])]
    (tmp / 'jobs.json').write_text(json.dumps(jobs))
    subprocess.run(['node', str(root / 'tools/kokoro-lines.mjs'), str(tmp / 'jobs.json')], check=True)
    lib['write_mp3'](lib['build']('isana', LINE, tmp), out / 'isana_ultimate.mp3')

index = json.loads((out / 'index.json').read_text())
sources = json.loads((out / 'sources.json').read_text())
index['isana_ultimate'] = '/audio/performed/isana_ultimate.mp3'
sources['isana_ultimate'] = (f'Kokoro-82M TTS (Apache-2.0), voice {LINE["voice"]}: '
                             + ' '.join(t for t, _ in LINE['parts']) + f' [fx {LINE["fx"]}]')
(out / 'index.json').write_text(json.dumps(index, indent=2) + '\n')
(out / 'sources.json').write_text(json.dumps(sources, indent=2) + '\n')
print('Wrote isana_ultimate')
