# Spell audio

The `ult_charge_*`, `ult_release_*`, `shot_kade`, `shot_sora`, and matching `shot_hit_*` layers for the original five fighters are original procedural stereo audio built by `tools/combat-audio.py`. They use resonant chords, filtered air, metallic overtones and a decaying room impulse; no Elden Ring audio is sampled.

Charge and release are separate events synchronized to combat frames. Existing spoken incantations stay intelligible above the sound bed, with a quiet lower voice layer and room tail. Ultimate release briefly ducks music. Kade has a descending harmonic cry; Sora has a pressure pulse and glassy water tail.

All 14 MP3s were decoded and checked for clipping and quiet tail endings. The local `/audio-review.html` page plays the complete layers, and `/spell-review.html` demonstrates projectile and clone behavior.

Isana's existing cues are maintained separately in `tools/isana/sfx.py`.
