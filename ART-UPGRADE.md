# Kade motion and Tidegate artwork

Original artwork generated with the built-in image-generation tool, then imported on native pixel grids for the game.

- Kade movement sheet: [motion-v2.png](public/sprites/kade-unarmed/motion-v2.png), [generation prompt](public/sprites/kade-unarmed/MOTION-PROMPT.md).
- Kade grounded kick sequence: [kicks-v2.png](public/sprites/kade-unarmed/kicks-v2.png), [generation prompt](public/sprites/kade-unarmed/KICKS-PROMPT.md).
- Kade revised planted punch: [punch-v3.png](public/sprites/kade-unarmed/punch-v3.png), [generation prompt](public/sprites/kade-unarmed/PUNCH-PROMPT.md). Eight poses replace only the original punch row, with a chamber, extended fist smear, and return to guard. Timing and combat reach stay unchanged.
- Moonlit Tidegate: [tidegate-pixel-v2.png](public/arenas/tidegate-pixel-v2.png), [generation prompt](public/arenas/ARTWORK.md).

The delivered movement image has five authored rows, so the importer uses measured row boundaries. The separately generated kick supplies the missing eight-pose sequence. Character pixels use a 16-color palette and a fixed 56-pixel idle height. Motion blur combines authored limb smears with short directional afterimages; the foreground sprite remains sharp. The existing transformation is scaled to match the new body size. Combat rules and hitboxes are unchanged by this art pass.

The arena is sampled at 800×270, rendered at 2×, with animated moonlight reflections and lantern highlights. The previous background remains a loading fallback.

## Core animations — 26 September 2026

Sheet A is now generated and integrated for **Ronin, Kaito, Bastion, Kade and Sora**. Each 1536×1024 source contains 24 poses: a dedicated six-frame walk, two guard poses, four dizzy poses, recoils, airborne knockdown, ground impact, lying, get-up and pickup. Files: `public/sprites/{ronin,kaito,bastion,kade,sora}/sheet-a.png`. These were generated using the built-in image_gen tool from `artwork/references/*-ref.png`; full prompts are in [SHEET-A-PROMPTS.md](artwork/SHEET-A-PROMPTS.md).

`src/core-sprites.ts` imports the RGBA output, removes transparent fringe (with magenta-key support), snaps colours to the existing roster palettes and scales each sheet once from its final idle cell to 56 native pixels. Generated rows do not obey the requested y240 ground line exactly: grounded poses register to their measured foot bounds; the two airborne cells share their row's impact ground, preserving their lift. Body x registration remains fixed. The new clips install after each character's base assets; failed imports leave the existing art available.

`src/core-animation.ts` maps states and timings. The renderer uses authored falling/dizzy poses without adding the old rotation or strip-sway deformation. Airborne/impact selection follows the existing physics bounce. Attack timing, collision volumes, networking and character stats are unchanged. The rear-hit cell remains reserved because the current combat code turns a hit fighter toward the attacker.

Review locally with `npm run dev`, then open `/artwork/core-preview.html`: all five fighters, both facings, normal/half/quarter speed, frame stepping and a fall → lying → get-up sequence. The page is development-only and is not a mobile app screen. B, C and S sheets remain future work.

Validation: TypeScript checks and all 50 automated tests passed; the five character imports and both facing directions were checked in the browser. Web build and Capacitor Android/iOS asset sync passed. Physical-device rendering/performance and signed native builds were not tested in this pass.

## Walk and signature skills — 27 September 2026

All five fighters now use dedicated eight-pose `public/sprites/{ronin,kaito,bastion,kade,sora}/walk-v2.png` sheets. Head registration reduces sideways wobble, measured feet stay on the floor, and the walking phase uses a stable character stride so diagonal changes do not skip poses. The six-frame Sheet A walk remains available only for comparison. Prompts: [WALK-V2-PROMPTS.md](artwork/WALK-V2-PROMPTS.md).

Five new 24-pose `skills-v1.png` sheets in those same character folders cover the **current** three-command kits and ultimates (Kade's transformation). They supply 25 runtime clips including counter/riposte and flurry variants. These supersede the old C/S prompt plans for signature moves; remaining normal attacks, grabs, victory and other B/S locomotion work are still separate. Exact generation prompts and output paths: [SKILL-PROMPTS.md](artwork/SKILL-PROMPTS.md).

`skill-sprites.ts` uses measured atlas gutters, the roster palette plus four effect tones, and a shared 56px idle scale. Limb and blade smears are authored in the sprite. `skill-animation.ts` ties anticipation/contact/recovery to combat frame data, repeats Kaito's release on volley emissions and alternates Kade's flurry hands. Motion echoes use displacement and active attack windows, stop during hitstop, exclude long teleport jumps, and fade quadratically. Moving echoes are capped at three per fighter and 24 globally. Gameplay damage, collision and network rules are unaffected by this presentation work.

Preview: `/artwork/skill-preview.html` (25 clips loaded, both facings, pause/step/speed controls) and `/artwork/core-preview.html` (old/new walks). Browser inspection found no console warnings/errors. TypeScript checks and 75 tests passed, including frame-boundary, current-kit coverage, repeated-release and trail suppression tests. Physical-device performance and signed store builds still require device verification.

The final web production build and Capacitor asset sync to both Android and iOS also passed for this revision.

## Fire and ice effects — 27 September 2026

`src/elemental-art.ts` replaces rectangular floor flames with five asymmetric layered tongues per patch, bright inner cores and rising embers. Fire grows over its first ticks and fades before expiry. Burning fighters receive the same flame treatment at their feet. Frost Geyser now has a cracked warning ring, five faceted crystal spires, a ground contact flash, airborne shards and a breakup phase. The frozen-body rectangle is replaced by a transparent polygonal casing with internal facets and occasional glints.

These extend the existing code-drawn effects; no new bitmap generation or image filters are required. Combat damage, hazard lifetimes and networking remain unchanged. The eruption is visible on the actual damage tick. Preview: `/artwork/elements-preview.html`, with pause, step, speed and an exact ice-impact inspection button.

Validation: TypeScript, 77 tests, production build and Android/iOS Capacitor sync passed. Fire and frozen-body rendering and the ice impact were inspected in the browser; no console warnings/errors were reported. Physical-device frame rate remains unverified.
