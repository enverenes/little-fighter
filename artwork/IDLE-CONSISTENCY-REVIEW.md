# Movement matched to original idle

All ten playable fighters have separate eight-frame walk, run, light-carry walk, light-carry run, and overhead heavy-walk cycles. The original idle frames remain unchanged. The previous importer cut boots at nominal row boundaries, then enlarged the cropped body; measured row gutters now preserve complete silhouettes. Raised arms, weapons and running flight never trigger a per-frame resize.

The runtime captures each fighter's original idle palette and body registration once. Every imported movement pixel maps to an exact original idle color, with binary alpha and nearest-neighbor rendering. Body/reaction clips and the 36-frame interaction atlas also receive the idle palette; combat effect colors retain their authored treatment. Bastion's resting sword is excluded when sizing item-carrying bodies and included when sizing his normal movement. Ronin's katana and Bastion's shoulder sword remain visible in walk/run; Isana's existing harpoon renderer remains active.

Gait phase follows actual distance travelled, so slow effects, blocked movement and hitstop affect footfalls. Walking/running transitions retain the current step. Both network transports synchronize gait phase. Heavy loads use shorter grounded steps, with item sockets moving on the same frame as the hands.

## Selected assets

Assets were created/edited with the **built-in image_gen tool**, using original idle exports under `artwork/references/idle-consistency/`. Original and superseded sheets remain intact.

Normal movement: `public/sprites/idle-movement/ronin-v2.png`, `bastion-v2.png`, and the eight other fighters' `*-v1.png` sheets. Each source contains four standing registration poses, eight walking poses and eight running poses. Measured row cuts are recorded in `src/idle-movement-sprites.ts`.

Carrying masters: all ten `public/sprites/item-gaits/*-idle-v5.png` sheets. Their measured layout is recorded in `src/item-gait-layouts.ts`. Dedicated repairs loaded from that same directory:

- Heavy: `ronin-heavy-v7.png`; `kaito-heavy-v6.png`, `bastion-heavy-v6.png`, `kade-heavy-v6.png`, `isana-heavy-v6.png`, `enemy-warden-heavy-v6.png`, `enemy-glasswitch-heavy-v6.png`, `enemy-regent-heavy-v6.png`, `enemy-sevrin-heavy-v6.png`.
- Running: `sora-run-v7.png`, `bastion-run-v6.png`, `enemy-glasswitch-run-v6.png`.
- Walking: `sora-walk-v6.png`.

Each dedicated repair contains four standing registration poses followed by eight movement poses. The runtime keeps one scale for each source, complete support feet at floor 140, and running flight clearance. Normalized frames are 192×160 with origin (88,140). Temporary canvas buffers are released after import and fighter imports are queued to limit canvas memory.

Exact prompt sets in this directory:

- [All original-idle movement and carrying prompts](IDLE-LOCK-PROMPTS.json)
- [Hero repairs](IDLE-LOCK-REPAIR-PROMPTS.json)
- [Boss and Sora walk repairs](IDLE-LOCK-BOSS-REPAIR-PROMPTS.json)
- [Ronin heavy and Sora run final repairs](IDLE-LOCK-FINAL-REPAIR-PROMPTS.json)
- [Kade overhead repair](KADE-IDLE-HEAVY-PROMPT.json)
- [Intrinsic sword repairs](IDLE-WEAPON-REPAIR-PROMPTS.json)

The first hero carrying requests are also preserved in `ITEM-IDLE-LOCK-V5-PROMPTS.json`.

## Review and validation

`/idle-consistency-review.html` displays the unchanged idle beside normal movement and item-carrying poses through the actual game renderer. It supports all ten fighters, three cycle offsets, pause/step, and both facings. It waits for the final registered clips before displaying a comparison.

`/item-gait-review.html` runs actual Fighter movement with seven items, pause/step, quarter speed, facing changes and stop/start, plus strips of every carrying frame.

Final browser audits: `reviews/idle-consistency-final.json` and `reviews/item-gait-idle-final.json`. All 400 movement frames are unique within their eight-frame cycles, use only original idle colors, have binary alpha, and have no edge clipping. All 240 carrying movement frames have zero detached bodies; walk/heavy support feet stay at 140; light-item sockets are within one native pixel of visible hands. Original idle sizes and palettes match the before audit for every fighter. Full bounds naturally change for raised arms and crouched/airborne running poses.

Validation: **214/214 tests**, TypeScript checks, and production build pass. The build retains its bundle-size advisory. Review screenshots are saved under `artwork/reviews/`.
