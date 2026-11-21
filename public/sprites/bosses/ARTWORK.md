# Playable boss artwork, revision 1

Generated with the built-in `image_gen` tool. Source PNGs keep their transparent backgrounds and are versioned alongside the original enemy sheets. Exact prompts are in `artwork/BOSS-ART-PROMPTS.json`.

| Character | Source | Source poses | Purpose |
| --- | --- | ---: | --- |
| Morrow | `warden-v1.png` | 56 | Neutral, eight-step gait, jump, roll, distinct strikes, signatures, ultimate, knockdown, recovery, victory |
| Veyra | `glasswitch-v1.png` | 48 | Neutral, eight-step gait, jump, roll, palm/knee strikes, casting, uppercut, spinning kick, reactions and recovery |
| Nacre | `regent-v1.png` | 55 | Neutral, eight-step gait, jump, roll, distinct strikes, pearl/eruption/charge signatures, ultimate, reactions and recovery |
| Sevrin | `sevrin-utility-v1.png` | 16 | Hurt, dizzy, airborne knockdown, floor impact, lying, get-up, roll and victory; retains existing authored movement, strikes and signatures |

The generated grids differ from the requested layouts. Import uses measured row boundaries and extracts complete connected silhouettes before assigning them in left-to-right order. This preserves extended hands, scarves and coat tails across nominal crop boundaries. Nacre's absent row-four fourth cell is explicitly skipped; his finisher uses an existing authored ready pose for recovery.

`src/boss-animation.ts` assigns each state and command to its authored keys. Startup, contact and recovery follow gameplay timing. The renderer uses native roll poses. `src/boss-registration.ts` records neutral/stride head registration, preserving the intentional displacement of attacks and recoil. One scale per master and fixed row baselines preserve airborne lift and stride bounce. Runtime normalization uses nearest-neighbor Canvas drawing with binary alpha; original PNGs are preserved.

## Walk and run replacements

Each of `warden`, `glasswitch`, `regent` and `sevrin` now has a dedicated `*-walk-v3.png` (4 columns × 2 rows, eight walking poses) and `*-gait-v2.png` (4 × 4, last eight poses used for running). The first walking attempt in gait-v2 was rejected after contact-sheet inspection because its legs stayed too widely separated. The walk-v3 sheets add narrow passing poses, single-leg support and lifted swing feet. Running uses forward lean, bent arm pumping, compression and airborne strides. The original masters remain unchanged.

`src/boss-gait-sprites.ts` imports the replacements with fixed head registration, a planted-foot baseline for each walking pose and a shared row baseline for running, keeping cloth width from shifting the body. `src/boss-gait-cycle.ts` defines distance per complete two-step cycle. Fighter updates advance the phase from actual ground displacement; the renderer samples that phase. Walk/run transitions retain phase, rest starts a new contact pose, slows reduce cadence, and hitstop/walls hold the current key.

| Character | Final walk source | Final run source |
| --- | --- | --- |
| Morrow | `public/sprites/bosses/warden-walk-v3.png` | `public/sprites/bosses/warden-gait-v2.png` |
| Veyra | `public/sprites/bosses/glasswitch-walk-v3.png` | `public/sprites/bosses/glasswitch-gait-v2.png` |
| Nacre | `public/sprites/bosses/regent-walk-v3.png` | `public/sprites/bosses/regent-gait-v2.png` |
| Sevrin | `public/sprites/bosses/sevrin-walk-v3.png` | `public/sprites/bosses/sevrin-gait-v2.png` |

Built-in image generation prompts: `artwork/BOSS-GAIT-V2-PROMPTS.json` and `artwork/BOSS-WALK-V3-PROMPTS.json`. Inspect actual Fighter updates and game rendering in `boss-gait-review.html`, including quarter-speed playback, stepping, mirrored facing, pace changes and all eight poses per clip.

Dedicated portraits: `/portraits/boss-warden-v1.png`, `/portraits/boss-glasswitch-v1.png`, `/portraits/boss-regent-v1.png`, `/portraits/boss-sevrin-v1.png`. Portraits load directly in the roster, selection, battle HUD and result table, independently of animation readiness.

Review `playable-boss-review.html` for the four-character contact sheet and gameplay audit. `animation-review.html` retains the full roster/frame audit.
