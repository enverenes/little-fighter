"""Import the four selected Freesound HQ previews (no account required).

Usage: python3 tools/import-freesound-voices.py /tmp
Inputs: lf-freesound-{338142,338141,170497,211402}.mp3.
Keeps previous voice assets intact; updates only the active manifest/provenance.
"""
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = pathlib.Path(sys.argv[1])
OUT = ROOT / 'public/audio/performed'
AUDITION = ROOT / 'public/audio/audition'
AUDITION.mkdir(parents=True, exist_ok=True)
index = json.loads((OUT / 'index.json').read_text())
sources = json.loads((OUT / 'sources.json').read_text())

RECORDINGS = {
    338142: ('ArtOrDie', 'Bring Them.wav', 'CC-BY-4.0'),
    338141: ('ArtOrDie', 'Your Messiah.wav', 'CC-BY-4.0'),
    170497: ('ArtOrDie', 'Gather The Legions (DEEP)', 'CC-BY-4.0'),
    211402: ('mcthespian', 'Villian Speak.wav', 'CC0-1.0'),
}
clips = []


def convert(key, sid, start, end, line, use, active=True):
    source = SOURCE / f'lf-freesound-{sid}.mp3'
    folder = OUT if active else AUDITION
    filename = f'{key}_freesound.mp3'
    # Cut in pauses, retain consonants and breaths, fade only the extreme edges.
    fx = (f'atrim=start={start}:end={end},asetpts=PTS-STARTPTS,'
          'highpass=f=85,lowpass=f=9500,'
          'silenceremove=start_periods=1:start_duration=0.005:start_threshold=-45dB,'
          'areverse,silenceremove=start_periods=1:start_duration=0.01:start_threshold=-45dB,areverse,'
          'afade=t=in:d=0.004,areverse,afade=t=in:d=0.035,areverse,'
          'acompressor=threshold=0.16:ratio=2:attack=3:release=80:makeup=1')
    stats = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(source), '-ac', '1',
                            '-af', fx + ',volumedetect', '-f', 'null', '-'],
                           capture_output=True, text=True, check=True).stderr
    mean = float(re.search(r'mean_volume: ([-\d.]+) dB', stats)[1])
    peak = float(re.search(r'max_volume: ([-\d.]+) dB', stats)[1])
    gain = min(-16 - mean, -3 - peak)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-ac', '1',
                    '-af', fx + f',volume={gain}dB', '-ar', '44100', '-q:a', '3',
                    str(folder / filename)], check=True)
    author, title, license_id = RECORDINGS[sid]
    url = f'https://freesound.org/people/{author}/sounds/{sid}/'
    path = f'/audio/{"performed" if active else "audition"}/{filename}'
    provenance = {'title': title, 'author': author, 'url': url, 'license': license_id,
                  'sourceFormat': 'Freesound public HQ MP3 preview (original WAV requires login)',
                  'sourceRangeSeconds': [start, end], 'line': line,
                  'processing': 'Excerpt, mono, EQ, edge fades, gentle compression, level matching; no pitch change.'}
    if active:
        index[key] = path
        sources[key] = provenance
    clips.append(dict(key=key, path=path, use=use, active=active, **provenance))


convert('regent_intro', 170497, 0, 1.95, 'Gather all the legions.', 'Nacre enters the arena')
convert('regent_quote', 170497, 0, 1.95, 'Gather all the legions.', 'Nacre selected')
convert('regent_phase', 338141, 0, 2.445, 'I am your messiah.', 'Nacre drops below half health')
convert('regent_ultimate', 338142, 0, 2.033, 'Bring them unto me.', 'Nacre casts Drowned Coronation')
convert('warden_phase', 211402, 44.35, 48.1, '(villain laugh)', 'Morrow drops below half health')
# Preserve both complete performances separately; neither repeats inside a clip.
convert('villain_take1', 211402, 2.3, 24.9,
        "But now they're gone. And there will be a price to pay for every last one of them. (laugh)",
        'Villain speech — take 1', False)
convert('villain_take2', 211402, 26.9, 49.0,
        "But now they're gone. And there will be a price to pay for every last one of them. (laugh)",
        'Villain speech — take 2 (alternate performance)', False)
convert('legions_full', 170497, 0, 6.48,
        'Gather all the legions. We are going to end their pitiable rebellion.',
        'Audition only: longer story command', False)
(OUT / 'index.json').write_text(json.dumps(index, indent=2) + '\n')
(OUT / 'sources.json').write_text(json.dumps(sources, indent=2) + '\n')
(OUT / 'freesound-clips.json').write_text(json.dumps(clips, indent=2) + '\n')
print(f'Imported {sum(c["active"] for c in clips)} game cues and 3 audition clips.')
