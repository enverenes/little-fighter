"""Pick barks: when a player locks in a fighter (<id>_quote), a short line from Dillon Becker's Super Dialogue
Audio Pack (CC BY 4.0). That is the pack's only use: the user turned down its win/lose reactions, attack shouts and
hit grunts, so fighters never grunt or yell in combat. The ultimate incantations come from tools/incantations.py.

Usage: python3 tools/voice-barks.py "<unzipped pack>/Super Dialogue Audio Pack v1/Step 2 - Audio Files"
Download: https://dillonbecker.itch.io/sdap (name your own price). Writes public/audio/performed/<id>_quote.mp3,
voices-LICENSE.txt (the attribution the license requires) and merges index.json / sources.json.
"""
import json
import pathlib
import sys

import numpy as np

root = pathlib.Path(__file__).resolve().parents[1]
out = root / 'public/audio/performed'
pack = pathlib.Path(sys.argv[1])

# Reuse the shared DSP of tools/incantations.py (everything above its entry point) without running it
src = (root / 'tools/incantations.py').read_text()
lib: dict = {'__file__': str(root / 'tools/incantations.py'), '__name__': 'incantations_lib'}
exec(compile(src[:src.index("if not os.environ.get('KOKORO_DIR')")], 'incantations.py', 'exec'), lib)
SR, db, load, trim, hp, repitch, helmet = lib['SR'], lib['db'], lib['load'], lib['trim'], lib['hp'], lib['repitch'], lib['helmet']
k_weighted_db, limit, write_mp3 = lib['k_weighted_db'], lib['limit'], lib['write_mp3']

ACTORS = {'sean': 'Male/Sean Lenhart', 'ian': 'Male/Ian Lampert', 'alex': 'Male/Alex Brodie',
          'meghan': 'Female/Meghan Christian', 'karen': 'Female/Karen Cenon'}
FOLDER = {'confirmation': '2 - Confirmation', 'greeting': '3 - Greeting', 'misc': '6 - Miscellaneous'}
# fighter -> (performer, semitones, helmet, category, take, longest seconds). Takes follow the pack's Reference
# Sheet. Bastion shares Kade's performer, pitched down with a closed-helm resonance.
BARKS = {
  'ronin':   ('sean', 0, False, 'misc', 2, .9),              # "Hmm."
  'kaito':   ('ian', 0, False, 'confirmation', 7, 1),        # "Let's go!"
  'bastion': ('alex', -2.4, True, 'greeting', 7, 1.2),       # "Greetings."
  'kade':    ('alex', 0, False, 'confirmation', 1, .9),      # "Yeah!"
  'sora':    ('meghan', 0, False, 'confirmation', 9, 1),     # "Alright."
  'isana':   ('karen', 0, False, 'confirmation', 10, .9),    # "On it."
}
TARGET_DB = -14.5  # K-weighted loudness of the voiced part, enough to carry over the menu music


def render(who, semis, helmeted, category, take, longest):
    name = 'miscellaneous' if category == 'misc' else category
    path = pack / FOLDER[category] / ACTORS[who] / f'{name}_{take}_{who}.wav'
    x = hp(load(path), 120 if ACTORS[who].startswith('Female') else 80)
    x = repitch(x, semis)
    if helmeted: x = helmet(x)
    x = trim(x)
    if len(x) > longest * SR:  # a long hum fades out instead of stopping mid-breath
        n = int(SR * .18); x = x[:int(longest * SR)].copy(); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    n = int(SR * .003); x[:n] *= np.linspace(0, 1, n)
    n = min(len(x) // 3, int(SR * .03)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    detail = f' pitch {semis:+g} st, helmet' if helmeted else ''
    return limit(x * db(TARGET_DB - k_weighted_db(x))), f'{FOLDER[category]}/{ACTORS[who]}/{path.name}{detail}'


index = json.loads((out / 'index.json').read_text()); sources = json.loads((out / 'sources.json').read_text())
for fighter, spec in BARKS.items():
    key = f'{fighter}_quote'
    x, sources[key] = render(*spec)
    write_mp3(x, out / f'{key}.mp3')
    index[key] = f'/audio/performed/{key}.mp3'
(out / 'index.json').write_text(json.dumps(index, indent=2) + '\n'); (out / 'sources.json').write_text(json.dumps(sources, indent=2) + '\n')
(out / 'voices-LICENSE.txt').write_text(
  'Fighter pick barks (<id>_quote.mp3): "Super Dialogue Audio Pack" by Dillon Becker (dillonbecker.com), performed by\n'
  'Sean Lenhart (Ronin), Ian Lampert (Kaito), Alex Brodie (Kade, Bastion), Meghan Christian (Sora) and Karen Cenon (Isana).\n'
  'Licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/\n'
  'Source: https://dillonbecker.itch.io/sdap\n'
  "Changes: takes selected, trimmed, high-passed, loudness-normalized, peak-limited and encoded to MP3; Bastion's\n"
  'take is pitched down 2.4 semitones with a helmet resonance. sources.json maps every file to its take.\n')
print('Wrote', len(BARKS), 'pick barks')
