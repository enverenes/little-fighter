# Playable bosses: artwork and gameplay QA

Morrow, Veyra, Nacre and Sevrin have dedicated selection/HUD/result portraits and full animation-state coverage. Four versioned PNG masters add 175 source poses; Sevrin retains his existing movement, strikes and signatures and gains sixteen dedicated reaction/recovery poses. Artwork was generated with the built-in `image_gen` tool; exact prompts are in `artwork/BOSS-ART-PROMPTS.json`, and source layouts/import details are in `public/sprites/bosses/ARTWORK.md`.

All four bosses are available immediately in Character test. Story victories still persist their unlocks for other local modes. Online keeps its existing six-fighter roster. Both local player slots resolve boss definitions correctly. Playable bosses can pick up items and use the existing authored item-interaction poses; their basic unarmed attack ranges no longer inherit sword reach from the base fighters.

Animation corrections:

- Each signature command selects its own pose sequence, including Veyra's Prism Reversal uppercut.
- Basic strikes have separate wind-up/contact/recovery poses; ultimates use their boss-specific release timing.
- Boss gait cadence visits all eight keys, and native roll/air-recovery poses bypass procedural rotation.
- Connected-body extraction preserves extended hands and cloth across cell boundaries. Neutral head calibration removes idle drift; fixed row baselines retain jump height and gait bounce.
- Sevrin's old combat sheet now extracts complete silhouettes. Wider skill seams preserve crossing hands; measured remaining neighboring-hand fragments and ultimate specks are cleaned at runtime.

Validation: 194 automated tests pass, including complete state/command coverage, hand-preserving extraction, targeted pixel cleanup, registration, practice availability without save changes, portrait/source presence, and every boss command returning to neutral. TypeScript client/server checks and the production build pass.

The browser review checks 265 unique registered boss body poses with zero invalid or clipped frames and zero detached pixel clusters. Its gameplay check selects each boss, picks up a knife, verifies the actual renderer selection and recovery for all twelve commands, and selects each boss in both local player slots. All four gameplay checks pass.

Review: `playable-boss-review.html`; audit: `artwork/reviews/playable-boss-audit.json`; screenshot: `artwork/reviews/playable-bosses-v1.png`. The existing full-roster `animation-review.html` remains available for individual frame inspection.
