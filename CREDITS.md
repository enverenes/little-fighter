# Credits

- **Martial Hero**, **Martial Hero 2**, **Martial Hero 3** and **Hero Knight** character sprites by
  [LuizMelo](https://luizmelo.itch.io/) — Creative Commons Zero (CC0). Used for Ronin, Kaito, Kade and Bastion.
- Engine and procedural art are original to this project. Audio sources are credited below.
- **Isana** (sprites, leviathan, portrait): original pixel art rendered by this project's own rig, `tools/isana/` (27–28 September 2026). No image generator or third-party art. Her ultimate incantation uses the Kokoro-82M voice `bf_isabella`, and her ultimate charge/release layers are synthesized with the `tools/combat-audio.py` recipe.
- **Core animation Sheet A** for Ronin, Kaito, Bastion, Kade and Sora: generated with OpenAI's built-in image generation tool using existing character references, 26 September 2026. Ronin/Kaito/Bastion retain the LuizMelo-derived character designs credited above. Prompts and import details: `artwork/SHEET-A-PROMPTS.md` and `ART-UPGRADE.md`.

## Recorded combat audio

Ronin, Kaito and Kade’s synthetic ultimate calls are disabled after listening feedback. Their prior Kokoro recordings remain on disk for provenance but are not loaded by the game. Their selection barks still use the real actors credited below.

- Ultimate incantations: synthesized with the **Kokoro-82M** text-to-speech model (hexgrad, Apache-2.0,
  https://huggingface.co/hexgrad/Kokoro-82M) and processed in this project (`tools/incantations.py`).
- Fighter pick barks: **Super Dialogue Audio Pack** by Dillon Becker (https://dillonbecker.itch.io/sdap),
  licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Performed by Sean Lenhart (Ronin), Ian
  Lampert (Kaito), Alex Brodie (Kade and Bastion), Meghan Christian (Sora) and Karen Cenon (Isana). Changes: takes
  selected, trimmed, high-passed, loudness-normalized, peak-limited and encoded to MP3; Bastion's is pitched down
  2.4 semitones with a helmet resonance (`tools/voice-barks.py`). **This credit must be visible to players wherever
  the game is published** (store page or an in-game credits screen); `voices-LICENSE.txt` ships with the build.
- Kenney — **Voiceover Pack (Fighter)**, CC0: https://kenney.nl/assets/voiceover-pack-fighter
- Kenney — **Impact Sounds**, CC0: https://kenney.nl/assets/impact-sounds

Edited samples are in `public/audio/performed/`. `sources.json` maps every output to its original recording or TTS voice; original Kenney license notices are included. Voices are not cloned. Previous text-to-speech hero dialogue is retained on disk but no longer loaded. Hero intro/taunt dialogue remains text-only.

### Boss voices and signature sounds

Morrow and Veyra retain original dialogue synthesized locally with **Kokoro-82M** (Apache-2.0): `am_onyx` and `bf_emma`, except Morrow’s enrage laugh credited below. Nacre’s original `bm_fable` recordings remain on disk but the active cues use ArtOrDie. Each generated voice has its own pitch, room and timbre processing. No game dialogue or actor voice was cloned. Their bell/chain, glass and drowned-court sound layers combine original deterministic synthesis with edited **Kenney Impact Sounds** CC0 metal, glass and mining impacts. Recipe: `tools/boss-audio.py`; file provenance and notices: `public/audio/sfx/boss-sources.json`, `boss-foley-LICENSE.txt`, and `public/audio/performed/boss-voices-LICENSE.txt`.

### Selected Freesound voices (4 October 2026)

- **Bring Them.wav**, **Your Messiah.wav**, **Gather The Legions (DEEP)** by **ArtOrDie**, CC BY 4.0: https://freesound.org/people/ArtOrDie/sounds/338142/ , https://freesound.org/people/ArtOrDie/sounds/338141/ , https://freesound.org/people/ArtOrDie/sounds/170497/ . License: https://creativecommons.org/licenses/by/4.0/ . Used for Nacre’s ultimate, enrage, entrance and selection.
- **Villian Speak.wav** by **mcthespian**, CC0: https://freesound.org/people/mcthespian/sounds/211402/ . License: https://creativecommons.org/publicdomain/zero/1.0/ . Second laugh used for Morrow’s enrage; both full deliveries split for audition.

Changes: excerpts, mono conversion, EQ, edge fades, gentle compression, level matching and MP3 encoding. Imported from public HQ MP3 previews (original WAVs require login). Exact cuts: `public/audio/performed/freesound-clips.json`. Player-facing attribution ships in `public/audio/credits.html`, linked from the main menu and sound settings. Importer: `tools/import-freesound-voices.py`. **FaceNumbing Silence** by Steven F Allen was not imported: its CC BY-NC 4.0 license restricts commercial use.

### Walk and signature skill revision (27 September 2026)
Original image_gen artwork: `public/sprites/{ronin,kaito,bastion,kade,sora}/walk-v2.png` and `skills-v1.png`. Prompts and reference provenance are retained in `artwork/WALK-V2-PROMPTS.md` and `artwork/SKILL-PROMPTS.md`. LF2 is a motion/style reference; these are newly generated character sheets.

## Sevrin, the Stillhand

Original character and replacement 96-pose sprite artwork generated with built-in imagegen; prompts in
`public/sprites/sevrin/README.md`. Original 32-frame ability VFX in
`public/fx/sevrin/pressure.png`, generated with built-in imagegen; exact prompt in
`public/fx/sevrin/PROMPT.md`.
Sound samples: Kenney **Sci-fi Sounds** (https://kenney.nl/assets/sci-fi-sounds) and
**Impact Sounds** (https://kenney.nl/assets/impact-sounds), CC0-1.0, edited and layered with
original deterministic synthesis. License copies: `public/audio/sfx/sevrin-scifi-LICENSE.txt`
and `boss-foley-LICENSE.txt`; exact files and processing: `sevrin-sources.json`.
Original dialogue synthesized locally with Kokoro-82M (Apache-2.0), voice bm_daniel;
`public/audio/performed/sevrin-voices-LICENSE.txt` and `sources.json`.

## Warrior Voice Pack auditions (4 October 2026)

Warrior Voice Pack by John Carroll: https://johncarroll.itch.io/warrior-voice-pack . The source page lists CC0 and no generative AI. Free original archive (114 WAVs) and its readme are retained in `artwork/audio-sources/warrior-voice-pack/`. Sixteen candidates were prepared for the local audio studio. Listening feedback approved Critical hit 1 and the three selection voices (here1, here3, yesconfirm2); the other twelve candidates were rejected. The studio shows only the four approved candidates; none are assigned to gameplay. Decisions are preserved in `public/audio/audition/warrior/reviews.json` and by the importer. Processing: quiet-edge trimming, brief fades, peak level matching, mono MP3; natural pitch and pacing retained. Importer: `tools/import-warrior-auditions.py`. Exact source filenames and archive hash: `public/audio/audition/warrior/clips.json`. Source-page wording is recorded in `artwork/audio-sources/warrior-voice-pack/SOURCE.md`.

## Spell voice auditions (6 October 2026)

Three free packs were downloaded for listening only; gameplay assignments are unchanged. Original ZIP archives and author readmes are retained in `artwork/audio-sources/{ringmaster,cici,mage}/`. Source files, archive hashes, license links and preview durations: `public/audio/audition/spells/clips.json`. Importer: `tools/import-spell-auditions.py`.

- RPG Voice Audio Pack by Owen Winkler (Ringmaster): https://ringmasterow.itch.io/rpg-voice-pack-1 . CC BY-SA 4.0, including the adapted audition recordings. Gruff and KK performances; source reverb retained.
- RPG Voice Starter Pack by Cici Fyre: https://cicifyre.itch.io/rpg-voice-starter-pack . CC0, as listed in source asset metadata. Three female voice styles.
- Mage Voice Pack by John Carroll: https://johncarroll.itch.io/mage-voice-pack . CC0, as listed in source asset metadata. The author also confirms public domain game use in page comments.

Changes: quiet-edge trimming, short edge fades, peak level matching and mono MP3 conversion. Natural pitch and pacing retained; no synthesis or added reverb. Pack credits and license links ship alongside the excerpts in `public/audio/audition/spells/LICENSE.txt`.

Listening review (6 October 2026): Cici Fyre Type 2 and Type 3 approved for all sixteen presented spell calls; John Carroll Take 3 Haste (M073) and Protect (M083) approved. Other forty-six presented candidates rejected, including all Ringmaster clips. The page shows the eighteen usable candidates; no character assignment has been made. Decisions: `public/audio/audition/spells/reviews.json`; importer preserves these decisions.


## Additional voice auditions (6 October 2026)

- Dramatic Magic by RenVGate: https://renvgate.itch.io/human-dramatic-magic-french . Free name-your-price download; royalty-free personal and commercial use. Fifty human-recorded female incantations; original reverb retained.
- Dark Femme Aggressive by topmademarti: https://topmademarti.itch.io/dark-femme-aggressive . Free personal and commercial use; credit appreciated; no resale or redistribution as-is. Eighteen boss taunts and reactions.
- Arcane Incantations by frosthardr: https://freesound.org/people/frosthardr/sounds/553453/ . CC0. Public HQ preview downloaded on 7 October 2026; original WAV requires login. Twenty-one excerpts plus the complete recording are available.

Original downloads and source hashes are retained outside public/ in artwork/audio-sources/{renvgate,darkfemme,frosthardr}/. Importer: tools/import-more-spell-auditions.py. Exact source files and any excerpt ranges are recorded in public/audio/audition/spells/clips.json. Processing: quiet-edge trim, short fades, peak level matching and mono MP3. No synthesis, pitch shift, time stretch or additional reverb. These candidates are for review, with no gameplay assignments. Previous listening decisions are preserved.

The additional auditions contain 50 RenVGate lines (RV01–RV50), 21 frosthardr excerpts (FA01–FA21) plus the full recording (FA00), and 18 Dark Femme lines (DF01–DF18): 90 new previews.

Listening review (7 October 2026): RenVGate approved overall as a usable pack (RV01–RV50). All frosthardr clips (FA00–FA21) and all Dark Femme clips (DF01–DF18) rejected. Earlier Cici Type 2 / 3 and Mage Take 3 Haste / Protect approvals retained. The review page now shows 68 usable candidates and hides 86 rejected clips. Feedback is recorded in public/audio/audition/spells/reviews.json and preserved by the additional-pack importer. Character assignments remain pending.
