# Carrying gait repair

This earlier V2–V4 review is superseded by [the original-idle consistency repair](IDLE-CONSISTENCY-REVIEW.md), which lists the assets currently loaded in game.

All ten playable fighters now have eight distinct light-item walking frames, eight running frames, and eight grounded overhead heavy-carry frames. Runtime movement selects poses by distance travelled; slow effects, walls and hitstop hold or slow the cadence. Walking/running transitions preserve the current step. Both network transports transmit the same gait phase; interpolation crosses the cycle wrap forward.

Assets were authored with the built-in `image_gen` tool, using the existing interaction sheets as identity references. Exact prompts are preserved in `ITEM-GAIT-V2-PROMPTS.json`, `ITEM-HEAVY-V3-PROMPTS.json`, `ITEM-ISANA-V3-PROMPTS.json`, and `ITEM-ISANA-HEAVY-COLOR-V4-PROMPT.txt`. An abandoned teal color trial is retained in `ITEM-ISANA-COLOR-V4-PROMPT.txt` and its outputs under `reviews/item-gait-superseded`; it is not loaded in game.

Loaded masters are under `public/sprites/item-gaits`: all ten `*-v2.png` sheets, `ronin-heavy-v3.png`, `kaito-heavy-v3.png`, `isana-run-v3.png`, and `isana-heavy-v4.png`. The original sheets remain intact. Ronin's initial sheet uses five columns across six rows, with four running poses in each middle row. Isana's first sheet uses five columns across five rows; the loader selects eight walking poses, then uses her dedicated run/heavy masters. Others use four columns across six rows.

The importer extracts whole connected bodies before grid assignment, registers head positions, keeps one scale per master, grounds walking support feet, preserves running flight clearance, and removes detached specks during nearest-neighbor normalization. Frames are binary-alpha 192×160 canvases with foot origin (88,140). Three bosses use hand centers measured directly on their versioned masters to avoid confusing the balancing arm with the gripping arm.

Review at `/item-gait-review.html`: actual Fighter simulation and game renderer, all ten fighters, seven item choices, facing changes, quarter speed, pause/step, and stop/start. The strips show the actual held item across every frame. `/item-review.html` also advances carrying phase while seeking its pose timeline.

Validation: all 202 tests, TypeScript checks and production build pass. Browser audit covers all 240 normalized poses: eight unique frames per clip, zero detached bodies, zero edge clipping, binary alpha, walking/heavy feet at baseline 140, separate running flight. Light hand centers are at most one pixel from visible hand pixels. Audit data and screenshots are saved under `artwork/reviews`.
