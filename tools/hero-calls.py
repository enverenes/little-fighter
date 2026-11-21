"""Cleaner ultimate calls for Ronin, Kaito and Kade; other characters are untouched.

KOKORO_DIR=/tmp/lf-boss-audio python3 tools/hero-calls.py
To import already generated WAVs: python3 tools/hero-calls.py --wavs /tmp/lf-hero-voice-v2
Uses stdlib + FFmpeg. One continuous phrase, natural pitch, no echo/chorus layers.
Previous active samples stay on disk and are listed for comparison in hero-calls.json.
"""
import argparse
import json
import pathlib
import re
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/audio/performed'
LINES = {
    'ronin': ('Crimson Requiem.', 'am_fenrir', 1.0),
    'kaito': ('Heaven Splitter!', 'am_puck', 1.08),
    'kade': ('Falcon, ascend!', 'am_michael', 1.08),
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--wavs', type=pathlib.Path)
args = parser.parse_args()
raise SystemExit("Deprecated: these synthetic calls were rejected. Use licensed actor recordings; this recipe must not reactivate them.")


def import_calls(folder):
    index = json.loads((OUT / 'index.json').read_text())
    sources = json.loads((OUT / 'sources.json').read_text())
    calls = {}
    for char, (text, voice, speed) in LINES.items():
        name = char + '_ultimate'
        filename = name + '_clean.mp3'
        source = folder / (char + '.wav')
        fx = ('highpass=f=85,lowpass=f=10000,'
              'silenceremove=start_periods=1:start_duration=0.005:start_threshold=-45dB,'
              'areverse,silenceremove=start_periods=1:start_duration=0.008:start_threshold=-45dB,areverse,'
              'equalizer=f=2700:t=q:w=0.8:g=1.5,'
              'acompressor=threshold=0.16:ratio=2:attack=5:release=85:makeup=1,'
              'afade=t=in:d=0.004,areverse,afade=t=in:d=0.025,areverse')
        result = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(source), '-ac', '1',
                                 '-af', fx + ',volumedetect', '-f', 'null', '-'],
                                capture_output=True, text=True, check=True)
        mean = float(re.search(r'mean_volume: ([-\d.]+) dB', result.stderr)[1])
        peak = float(re.search(r'max_volume: ([-\d.]+) dB', result.stderr)[1])
        gain = min(-16 - mean, -3 - peak)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-ac', '1',
                        '-af', fx + f',volume={gain}dB', '-ar', '44100', '-q:a', '2',
                        str(OUT / filename)], check=True)
        index[name] = '/audio/performed/' + filename
        sources[name] = dict(model='Kokoro-82M', license='Apache-2.0', voice=voice,
                             line=text, speed=speed,
                             processing='Continuous phrase, natural pitch, mono, light EQ/compression, edge fades and level matching; no echo or doubled voice.')
        calls[char] = dict(line=text, current=index[name],
                           previous=f'/audio/performed/{name}.mp3')
    (OUT / 'index.json').write_text(json.dumps(index, indent=2) + '\n')
    (OUT / 'sources.json').write_text(json.dumps(sources, indent=2) + '\n')
    (OUT / 'hero-calls.json').write_text(json.dumps(calls, indent=2) + '\n')
    print('Updated Ronin, Kaito and Kade with clean, continuous calls.')


if args.wavs:
    import_calls(args.wavs)
else:
    with tempfile.TemporaryDirectory() as directory:
        folder = pathlib.Path(directory)
        jobs = [dict(text=text, voice=voice, speed=speed, out=str(folder / (char + '.wav')))
                for char, (text, voice, speed) in LINES.items()]
        (folder / 'jobs.json').write_text(json.dumps(jobs))
        subprocess.run(['node', str(ROOT / 'tools/kokoro-lines.mjs'), str(folder / 'jobs.json')], check=True)
        import_calls(folder)
