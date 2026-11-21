#!/usr/bin/env python3
"""Prepare auditions from the three free spell voice packs selected by the user.

Usage: python3 tools/import-spell-auditions.py /tmp/lf-spell-packs
Sources are archived outside public/. No gameplay voice assignments are made.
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
INPUT = pathlib.Path(sys.argv[1])
OUT = ROOT / 'public/audio/audition/spells'
OUT.mkdir(parents=True, exist_ok=True)
review_path = OUT / 'reviews.json'
reviews = json.loads(review_path.read_text()) if review_path.exists() else {}
PACKS = [
    dict(id='ringmaster', title='RPG Voice Audio Pack', author='Owen Winkler (Ringmaster)',
         url='https://ringmasterow.itch.io/rpg-voice-pack-1', license='CC BY-SA 4.0',
         licenseUrl='https://creativecommons.org/licenses/by-sa/4.0/',
         note='Two character voices: Gruff and KK. The original recordings already have slight reverb.'),
    dict(id='cici', title='RPG Voice Starter Pack', author='Cici Fyre',
         url='https://cicifyre.itch.io/rpg-voice-starter-pack', license='CC0',
         licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/',
         note='Three female styles: Type 1 (cute), Type 2 (medium), Type 3 (mature/tomboyish).'),
    dict(id='mage', title='Mage Voice Pack', author='John Carroll',
         url='https://johncarroll.itch.io/mage-voice-pack', license='CC0 (source asset metadata)',
         licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/',
         note='Same performer as the Warrior Voice Pack. Three takes of each spell call.'),
]
RING_LINES = [
    ('summon your strength', 'Summon your strength', ['kade', 'kaito']),
    ('the elements are mine to command', 'The elements are mine to command', ['kade']),
    ('this calls for lightning', 'This calls for lightning', ['kaito']),
    ('this calls for flame', 'This calls for flame', ['ronin']),
    ('by my blade youll not see tomorrow', "By my blade, you’ll not see tomorrow", ['ronin']),
    ('from the shadows', 'From the shadows', ['ronin']),
    ('darkness take you', 'Darkness take you', ['ronin']),
    ('i smite you', 'I smite you', ['kaito']),
]
CICI_WORDS = [('water', ['sora', 'isana']), ('aqua', ['sora', 'isana']),
              ('wind', ['sora']), ('cyclone', ['sora']), ('tornado', ['sora']),
              ('blizzard', ['isana']), ('fire', []), ('hellstorm', [])]
MAGE_WORDS = [('thunder', ['kaito']), ('isummon', ['kade']), ('summoning', ['kade']),
              ('casting', ['kade']), ('fire', ['ronin']), ('blizzard', []),
              ('haste', ['kaito']), ('protect', [])]
clips = []


def convert(pack, archive, member, code, title, voice, heroes, temp):
    raw = pathlib.Path(temp) / ('input' + pathlib.PurePosixPath(member).suffix)
    raw.write_bytes(archive.read(member))
    dest = OUT / (code.lower() + '.mp3')
    # Keep voice character intact: no generated speech, pitch shifting or new FX.
    fx = ('silenceremove=start_periods=1:start_duration=0.005:start_threshold=-50dB,'
          'areverse,silenceremove=start_periods=1:start_duration=0.01:start_threshold=-50dB,areverse,'
          'afade=t=in:d=0.003,areverse,afade=t=in:d=0.015,areverse')
    stats = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(raw), '-af', fx + ',volumedetect',
                            '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    peak = float(re.search(r'max_volume: ([-\d.]+) dB', stats)[1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-ac', '1', '-ar', '44100',
                    '-af', fx + f',volume={-3 - peak:.2f}dB', '-q:a', '2', str(dest)], check=True)
    duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                     'format=duration', '-of', 'default=nw=1:nk=1', str(dest)], text=True))
    review_status = ('approved' if code in reviews.get('approved', []) else
                     'rejected' if code in reviews.get('rejected', []) else 'unreviewed')
    clips.append(dict(code=code, pack=pack['id'], title=title, voice=voice, reviewStatus=review_status,
                      sourceFile=member, suggestedHeroes=heroes,
                      path='/audio/audition/spells/' + dest.name, seconds=round(duration, 3)))


with tempfile.TemporaryDirectory() as temp:
    for pack in PACKS:
        archive_path = next((INPUT / pack['id']).glob('*.zip'))
        retained = ROOT / 'artwork/audio-sources' / pack['id']
        retained.mkdir(parents=True, exist_ok=True)
        if archive_path.resolve() != (retained / archive_path.name).resolve():
            shutil.copy2(archive_path, retained / archive_path.name)
        pack['archiveName'] = archive_path.name
        pack['archiveSha256'] = hashlib.sha256(archive_path.read_bytes()).hexdigest()
        with zipfile.ZipFile(archive_path) as archive:
            names = [name for name in archive.namelist() if '__MACOSX' not in name]
            pack['totalRecordings'] = sum(name.lower().endswith(('.mp3', '.wav', '.ogg')) for name in names)
            for name in names:
                if any(word in name.lower() for word in ['readme', 'license']) and not name.endswith('/'):
                    (retained / pathlib.PurePosixPath(name).name).write_bytes(archive.read(name))
            if pack['id'] == 'ringmaster':
                for voice, prefix in [('Gruff', 'RG'), ('KK', 'RK')]:
                    for i, (filename, title, heroes) in enumerate(RING_LINES, 1):
                        member = f'{voice}/{"kk " if voice == "KK" else ""}{filename}.mp3'
                        convert(pack, archive, member, f'{prefix}{i:02}', title, voice, heroes, temp)
            elif pack['id'] == 'cici':
                for voice in range(1, 4):
                    for i, (word, heroes) in enumerate(CICI_WORDS, 1):
                        member = f'RPG Voice Starter Pack/Type {voice}/{word}.wav'
                        convert(pack, archive, member, f'C{voice}{i:02}', word.capitalize(),
                                f'Type {voice}', heroes, temp)
            else:
                for i, (word, heroes) in enumerate(MAGE_WORDS, 1):
                    for take in range(1, 4):
                        member = f'Mage Pack/{word}{take}.wav'
                        title = {'isummon': 'I summon', 'casting': 'Casting', 'summoning': 'Summoning'}.get(word, word.capitalize())
                        convert(pack, archive, member, f'M{i:02}{take}', title, f'Take {take}', heroes, temp)
        pack['auditionCount'] = sum(clip['pack'] == pack['id'] for clip in clips)
        (retained / 'SOURCE.md').write_text(
            f'# {pack["title"]}\n\nAuthor: {pack["author"]}\nSource: {pack["url"]}\n'
            f'Downloaded at $0 on 6 October 2026. License: {pack["license"]}\n'
            f'License link: {pack["licenseUrl"]}\nOriginal recordings: {pack["totalRecordings"]}\n'
            f'Archive SHA-256: {pack["archiveSha256"]}\n\n{pack["note"]}\n\n'
            'Audition outputs retain the voice’s natural pitch and pacing. Changes: quiet-edge trimming, '
            'brief edge fades, peak level matching and mono MP3 conversion. Ringmaster derivatives '
            'retain CC BY-SA 4.0. No character assignments have been made.\n'
            'Exact cuts/files: public/audio/audition/spells/clips.json\n')

manifest = dict(packs=PACKS, clips=clips, active=False,
                processing='Quiet-edge trim, brief fades, peak level matching and mono MP3. No synthesis, pitch shift, time stretch or added reverb. Ringmaster source reverb retained.')
(OUT / 'clips.json').write_text(json.dumps(manifest, indent=2) + '\n')
(OUT / 'LICENSE.txt').write_text('\n\n'.join(
    f'{pack["title"]} by {pack["author"]}\n{pack["url"]}\n{pack["license"]}\n{pack["licenseUrl"]}\n'
    'Changes: quiet-edge trimming, brief fades, peak level matching and mono MP3 conversion.\n'
    + ('These adapted recordings are licensed CC BY-SA 4.0.\n' if pack['id'] == 'ringmaster' else '')
    for pack in PACKS))
print(f'Prepared {len(clips)} auditions from {sum(pack["totalRecordings"] for pack in PACKS)} recordings. Gameplay manifest untouched.')
