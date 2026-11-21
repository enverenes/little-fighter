"""Prepare natural-voice auditions from John Carroll's free Warrior Voice Pack.

Usage: python3 tools/import-warrior-auditions.py /path/to/Warrior\ Voice\ Pack.zip
The original archive is retained outside public/. Active game voices are untouched.
"""
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
archive = pathlib.Path(sys.argv[1])
source_dir = ROOT / 'artwork/audio-sources/warrior-voice-pack'
out = ROOT / 'public/audio/audition/warrior'
source_dir.mkdir(parents=True, exist_ok=True)
out.mkdir(parents=True, exist_ok=True)
review_path = out / 'reviews.json'
reviews = json.loads(review_path.read_text()) if review_path.exists() else {}
if archive.resolve() != (source_dir / archive.name).resolve():
    shutil.copy2(archive, source_dir / archive.name)

# Author categories are retained; descriptions do not invent dialogue for cries.
candidates = [
    ('heavyattack1', 'H1', 'Heavy attack 1', 'Battle cries', 'First Ronin audition', True),
    ('heavyattack2', 'H2', 'Heavy attack 2', 'Battle cries', 'First Kade audition', True),
    ('heavyattack3', 'H3', 'Heavy attack 3', 'Battle cries', 'Alternate ultimate cast', True),
    ('heavyattack4', 'H4', 'Heavy attack 4', 'Battle cries', 'First Kaito audition', True),
    ('attack1', 'A1', 'Attack 1', 'Battle cries', 'Shorter ultimate cast alternative', True),
    ('attack3', 'A3', 'Attack 3', 'Battle cries', 'Shorter ultimate cast alternative', True),
    ('angry1', 'R1', 'Angry 1', 'Battle cries', 'Rage or empowered ultimate alternative', True),
    ('angry2', 'R2', 'Angry 2', 'Battle cries', 'Rage or empowered ultimate alternative', True),
    ('here1', 'P1', 'Here 1', 'Selection and victory', 'Character selection alternative', False),
    ('here3', 'P3', 'Here 3', 'Selection and victory', 'Character selection alternative', False),
    ('yesconfirm2', 'Y2', 'Confirmation 2', 'Selection and victory', 'Selection or menu confirmation', False),
    ('excited1', 'V1', 'Excited 1', 'Selection and victory', 'Victory reaction', False),
    ('excited2', 'V2', 'Excited 2', 'Selection and victory', 'Victory reaction alternative', False),
    ('crit1', 'C1', 'Critical hit 1', 'Damage reactions', 'Heavy damage reaction audition', False),
    ('crit2', 'C2', 'Critical hit 2', 'Damage reactions', 'Heavy damage reaction audition', False),
    ('crit3', 'C3', 'Critical hit 3', 'Damage reactions', 'Launch or knockdown reaction audition', False),
]

clips = []
with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(archive) as pack:
    names = pack.namelist()
    wav_count = sum(name.lower().endswith('.wav') for name in names)
    readme = next(name for name in names if name.lower().endswith('readme.txt'))
    (source_dir / 'readme.txt').write_bytes(pack.read(readme))
    for name, code, title, group, use, ultimate in candidates:
        member = next(p for p in names if pathlib.PurePosixPath(p).name == name + '.wav')
        raw = pathlib.Path(temp) / (name + '.wav')
        raw.write_bytes(pack.read(member))
        # Keep pitch, pacing and timbre. Trim only quiet edges and level peaks.
        fx = ('silenceremove=start_periods=1:start_duration=0.005:start_threshold=-50dB,'
              'areverse,silenceremove=start_periods=1:start_duration=0.01:start_threshold=-50dB,areverse,'
              'afade=t=in:d=0.003,areverse,afade=t=in:d=0.015,areverse')
        stats = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(raw), '-af',
                                fx + ',volumedetect', '-f', 'null', '-'],
                               capture_output=True, text=True, check=True).stderr
        peak = float(re.search(r'max_volume: ([-\d.]+) dB', stats)[1])
        dest = out / (name + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-ac', '1',
                        '-af', fx + f',volume={-3 - peak:.2f}dB', '-ar', '44100',
                        '-q:a', '2', str(dest)], check=True)
        duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                         'format=duration', '-of', 'default=nw=1:nk=1', str(dest)], text=True))
        status = ('approved' if name in reviews.get('approved', []) else
                  'rejected' if name in reviews.get('rejected', []) else 'unreviewed')
        clips.append(dict(id=name, code=code, title=title, group=group, suggestedUse=use, reviewStatus=status,
                          ultimatePreview=ultimate, sourceFile=member,
                          path=f'/audio/audition/warrior/{name}.mp3', seconds=round(duration, 3)))

manifest = dict(title='Warrior Voice Pack', author='John Carroll',
                url='https://johncarroll.itch.io/warrior-voice-pack',
                license='CC0-1.0 (listed in itch.io asset metadata)',
                archiveSha256=hashlib.sha256(archive.read_bytes()).hexdigest(),
                totalRecordings=wav_count, active=False,
                processing='Quiet-edge trimming, brief edge fades, peak level matching, mono MP3. No pitch shifting, synthesis or reverb.',
                clips=clips)
(out / 'clips.json').write_text(json.dumps(manifest, indent=2) + '\n')
(source_dir / 'SOURCE.md').write_text('''# Warrior Voice Pack — John Carroll

Source: https://johncarroll.itch.io/warrior-voice-pack
Downloaded free on 4 October 2026. Archive contains 114 WAV recordings.
The source page lists Creative Commons Zero v1.0 Universal in its asset metadata
and states that no generative AI was used. The archive includes an author readme.
The description permits personal/commercial use without credit and also includes
ambiguous wording about reselling or incorporating. The original archive is
retained here as a source asset; only 16 local audition clips are prepared.
These clips are not assigned to gameplay. No actor contact was made.

Rebuild: python3 tools/import-warrior-auditions.py "artwork/audio-sources/warrior-voice-pack/Warrior Voice Pack.zip"
Provenance and processing: public/audio/audition/warrior/clips.json
''')
print(f'Prepared {len(clips)} auditions from {wav_count} recordings; gameplay manifest untouched.')
