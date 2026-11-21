# Recorded audio

Ronin, Kaito and Kade’s generated ultimate calls are disabled after listening feedback. Their ultimates play sound effects only until suitable recorded actors are selected. Previous synthetic samples and their provenance remain on disk but are not loaded or offered as replacements in the studio. Pick barks still use real actors.

Selected Freesound voices (4 October 2026): Nacre’s selection/entrance, enrage and ultimate use ArtOrDie (CC BY 4.0); Morrow’s enrage uses a laugh excerpt from mcthespian (CC0). `freesound-clips.json` retains exact source ranges, credits and processing. Importer: `tools/import-freesound-voices.py`. Two complete villain deliveries are split under `/audio/audition/` and playable in `audio-review.html`. The game loads the selected cues via `index.json`; previous generated files remain intact. Source audio uses public HQ MP3 previews; original WAVs require login. Player-facing credits: `/audio/credits.html` (linked in the main menu and sound settings). FaceNumbing Silence (856530) was excluded because it is CC BY-NC 4.0.

Ultimate incantations (`<id>_ultimate.mp3`): one spoken line per fighter, synthesized with the Kokoro-82M TTS model (Apache-2.0) and given per-character effects — `tools/incantations.py` (lines, voices and effects) and `tools/kokoro-lines.mjs`. Fighters don't grunt or yell when attacking or getting hit; the impacts carry that.

Pick barks (`<id>_quote.mp3`, played when a fighter is locked in): Dillon Becker's **Super Dialogue Audio Pack**, CC BY 4.0 — https://dillonbecker.itch.io/sdap . Performers and the list of changes: `voices-LICENSE.txt`. Importer: `tools/voice-barks.py`.

Announcer: Kenney Voiceover Pack (Fighter), CC0 — https://kenney.nl/assets/voiceover-pack-fighter

Punches, guard contacts, body falls and footsteps: Kenney Impact Sounds, CC0 — https://kenney.nl/assets/impact-sounds . Importer: `tools/import-performed-audio.py`.

`sources.json` maps every file to its original recording or TTS voice; the original Kenney notices are included. Legacy TTS files are not loaded; long character dialogue is text-only. The rest of the weapon/magic effects retain the game's existing sound design.
