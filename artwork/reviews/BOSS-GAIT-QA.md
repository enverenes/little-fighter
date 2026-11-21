# Boss walking and running revision

Replaced Morrow, Veyra, Nacre and Sevrin's unarmed locomotion with eight dedicated walking poses and eight separate running poses each. The initial gait-v2 walking rows failed visual review because they repeated wide strides; walk-v3 replaces them with contact, single-leg support, narrow passing and lifted-foot poses. Running retains gait-v2's distinct forward lean, compression, arm pumping and flight poses. Source PNGs remain versioned and unchanged.

Runtime registration holds the head position and a planted-foot baseline for every walking pose and a common row baseline for running. Each master uses one scale, so flight height and body bounce remain visible. Frame selection follows actual ground displacement instead of elapsed animation ticks. Cadence accounts for slows and movement in depth, stops during hitstop or against a wall, preserves step phase when switching pace, and restarts after rest.

Visual inspection: all eight frames per cycle, running push-off/flight, both facings, normal and quarter-speed playback, and walking/running transitions through the actual Fighter updater and game renderer in `boss-gait-review.html`.

Automated validation: 198 tests pass; TypeScript client/server checks and the production build pass. New movement tests cover full ordered cycles, slows, walls, hitstop, depth movement, pace continuity and restart from rest. Registration test checks that trailing cloth and feet do not shift the head origin.

Browser audit: 64 unique gait poses, eight per clip, every walking pose on the 108-pixel foot baseline, running flight poses above that baseline, no reused walking/running frames, no clipped pixels, no detached body clusters, and binary runtime alpha. The complete boss audit now covers 289 unique body poses with no invalid frames or stray pixel clusters. All four playable checks pass for selection, knife pickup, three correct signature pose sequences/recovery per character, and both local player slots.

Artifacts:

- `artwork/reviews/boss-gait-v3-audit.json`
- `artwork/reviews/boss-gait-v3.png`
- `artwork/reviews/playable-boss-gait-v3-audit.json`
- `public/sprites/bosses/*-walk-v3.png`: final walking masters
- `public/sprites/bosses/*-gait-v2.png`: final running masters, bottom two rows
- `artwork/BOSS-GAIT-V2-PROMPTS.json` and `artwork/BOSS-WALK-V3-PROMPTS.json`: exact built-in image_gen prompts
