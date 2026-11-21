# Kade’s Journey — story and artwork record

Updated November 5, 2026. This pass builds on the cinematic pixel presentation, preserving the four arena IDs, existing fighter animation sheets, combat controls and network format.

## Canon and dramatic structure

The Tidebrand ended the Salt War and was reforged into Harbor Road’s bell heart. Its note keeps Nacre’s drowned resonator network silent. Nacre steals the heart to make the living shore answer the lost city beneath it. Kade begins by trying to catch a thief; he ends by accepting responsibility for a community and learning to share that responsibility.

Mara is the Harbor keeper: practical, warm and unimpressed by Kade’s habit of breaking the quay during fights. Her opening request to ring the bell is answered by the final bell strike at dawn. Nacre speaks through the stolen heart early, so the last boss is present in the story before the final act.

| Character | Initial conflict | Development | Resolution |
| --- | --- | --- | --- |
| Kade | Strength means proving himself. | The coast needs rescue, patience and help from others. | He brings people home and accepts ordinary work tomorrow. |
| Ronin | Solitary debt and guilt. | Staying beside people is more useful than endlessly paying for the past. | He names his blade Homeward and chooses to stay. |
| Bastion | Duty defined by obedience. | Morrow’s cells reveal the cost of an unquestioned oath. | He chooses a shelter without locked gates. |
| Sora | Carrying every burden alone. | The foundry forces her to ask for help. | She can finally rest while others keep watch. |
| Kaito | A promise to conceal the bell’s history. | Keeping the secret endangers people. | He tells the whole story to the next generation. |
| Isana | Revenge for her father. | The living still need someone to bring their boats in. | She remembers him while choosing a future at sea. |

Morrow’s fear of another flooded street and Veyra’s wish to recover what war destroyed appear before their defeats. Their later actions open gates and protect crossings. Sevrin treats people as an acceptable calculation; Nacre refuses to let loss become history. Kade’s answer develops through what the player does during the ferry, pumps, cooling channel, crossing and anchors.

## Scene implementation

Authored dialogue resides in `src/story-scenes.ts`. The exported functions serve the opening greeting/theft, recruitment, camp reflection, optional companion epilogue, Harbor arrival and final bell scene. `storyBeats` dispatches trusted card kinds and scene identities. Transitions split narration at sentence boundaries to remain readable on phones.

Most scenes contain three to six immediate-text beats. Each hero has distinct act responses. Introductions adapt if their scheduled recruit already leads or belongs to the party. Boss reactions require the relevant companion to be present. Route acknowledgments describe a concrete consequence rather than awarding a moral label.

The playable return uses an arrival scene before the walk and a different resolution after the bell strike. The final scene describes the bell already ringing; it never asks the player to repeat the finished action.

## New generated artwork

The built-in image-generation tool created these assets. Project copies are versioned and the original fighter art is untouched.

- `public/arenas/harbor-dawn-v1.png`: panoramic dawn version of the cinematic Harbor, sampled at runtime to the existing 800×270 logical canvas and 1600×540 world composition.
- `artwork/portraits/mara-journey-v1.png`: retained full generated Mara source.
- `public/portraits/mara-journey-v1.png`: 256×256 nearest-neighbor presentation portrait, used directly by the portrait registry.

Objective scenery uses the existing code-native pixel-art approach in `src/story-objective-art.ts`: mooring locks, pump wheel, cooling seals, resonator anchors, bell, Mara and untargetable background residents. These props remain small, quiet and separate from fighter attack effects.

### Harbor dawn prompt

Use case: lighting-weather. Edit target: existing KESSAI Harbor panorama. Create a version for the game's hopeful ending at sunrise. Preserve the exact 3:1 panoramic composition, architecture, ships, mountains, pixel clusters and perspective, and the quiet unobstructed lower40% stone quay. Change only lighting and weather: early pale peach and warm ivory sunrise, soft sage-blue distant hills, calm reflective pale blue water, warm roofs, lanterns now dim. Keep foreground slate and subdued, with no bright floor highlights. Crisp cinematic pixel art, no smoothing, no bloom, no text, no characters, no new buildings. Asset for existing 800x270 logical canvas/1600x540 world.

Reference/edit target: `public/arenas/harbor-cinematic-v1.png`. Built-in imagegen; opaque background.

### Mara portrait prompt

Use case: stylized-concept. Production portrait for KESSAI cinematic pixel-art fighting game. Reference image is style/crop only, not identity. Create Mara, the Harbor bell keeper: a weathered kind middle-aged woman of the coast, warm brown skin, dark hair threaded with gray gathered in a practical bun, a deep slate/navy work coat, warm ivory scarf, small brass bell clasp. Calm determined expression, head and shoulders, full top of hair visible, three-quarter slightly right, face centered. Match reference's crisp deliberate 96x96 logical pixel clusters enlarged nearest-neighbor, limited palette, midnight navy plain background, warm light upper left and cool shadow right. No painterly softness, no antialiasing, no text, no watermark, no frame. Single square portrait.

Style reference: `public/portraits/kade-cinematic-v1.png`. Built-in imagegen; opaque background. The generated source was resized with nearest-neighbor sampling for the project portrait.

## Save compatibility and verification

Permanent profile version 3 adds hero unlocks, grandfathering old profiles with their previously available heroes. Active revision 4 adds explicit companion identities and story phase, migrates revisions 2/3, and keeps cleared reward states stable. The historical Act 1 Kade identity is preserved during migration before duplicate cleanup. A detached encounter-entry snapshot supports Journey retry without relying on storage availability.

Narrative unit checks cover readable scene lengths, real portrait/scenery paths, all six hero responses across five acts, cast continuity, companion boss reactions, both route acknowledgments, special-card dispatch, and arrival/ending separation. Complete mechanical and rendered validation is recorded by the main implementation review; this document does not treat a passing text test as visual approval.

## Final verification — November 5, 2026

- Type checks and production build pass. All 268 automated tests pass, with no skipped tests.
- The full campaign integration test advances through all 20 encounters, all five recruitments, leader changes, the final camp and the restored bell. Combat victories are scripted in that test; objective and progression state transitions run through the game logic.
- Regression coverage includes in-memory Journey retry when storage is unavailable, legacy saves, duplicate identity cleanup, equipment and resource preservation during camp changes, spent Second Wind, lethal Foundry steam, and distinct-hit accounting for overlapping and lingering skill effects.
- The production browser review passes all 67 checks with no browser errors and records 46 screenshots. It exercises selection, opening bell input, all five recruitment presentations, reachable camp choices, Isana leading the final encounter, retry, the final report, bell completion and failed dawn-art loading.
- Actual rendered captures were reviewed at 1440×960 desktop, 1024×768 tablet, 844×390 and 667×375 landscape phones, plus the 390×844 portrait journey menu. Event and finale screenshots use seeded review states; they are not a claim of an unassisted manual campaign playthrough.
- The phone smoke benchmark records 1.5 ms median and 2.6 ms p95 draw time over 150 frames at 4× CPU throttling, versus the earlier cinematic baseline of 1.2/2.3 ms. No browser errors or raw authoring-sprite requests occurred.
- The rebaked fighter pack retains 963 clips and 1,510 unique images, using 17,192,956 decoded bytes (16.4 MiB), below the existing 24 MiB ceiling. Mara and the dawn panorama are separate presentation assets.

The [screenshot gallery](reviews/kades-journey/index.html), [browser report](reviews/kades-journey/review.json) and [phone benchmark](reviews/kades-journey/performance/browser-check.json) are saved with the project. The gallery includes all five signature events and recruitment exchanges, camp switching, Journey retry, and the playable Harbor ending. Active route consequences also appear in the existing Journey field notes.
