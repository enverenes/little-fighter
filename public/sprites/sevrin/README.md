# Sevrin, the Stillhand — animation and mechanics revision

An original coastal pressure engineer: ivory split coat, teal lining, bronze forearm,
dark swept hair with a white streak. Calm precision is the mood reference; his powers,
visual identity and dialogue are original.

## Replacement artwork

- `locomotion-v2.png`: transparent RGBA 1536×1024, eight columns/four rows, 32 poses:
  idle/guard/recoil, eight-step walk, eight-step run, jump/landing/recovery.
- `combat-v2.png`: transparent RGBA 1536×1024, 32 poses: eight-frame jab, elbow/backhand,
  downward finisher, roll/grab/throw/victory utility poses.
- `skills-v2.png`: transparent RGBA 1024×1536, eight columns/four rows, 32 poses:
  Fault Needle, Vice Meridian, Backpressure, Zero Hour. Each row has three wind-up,
  two release and three recovery poses.
- Three original crouch/fall poses remain in `combat.png`. `motion.png` is archived and unused.
- `PROMPTS-V2.json` records built-in imagegen requests, transparent mode and identity reference.
  First-revision prompt history is in `LEGACY-PROMPTS.md`.

`src/sevrin-sprites.ts` registers 99 distinct used source poses. Fixed measured row baselines
preserve gait bounce and air-pose spacing; no per-frame bounding-bottom alignment. Eight-frame
walk/run loops retain 28/16-tick cadence. Attack phases visit every new frame in order. The
renderer uses the authored roll poses instead of rotating a borrowed jump pose.

The returned skill atlas is portrait, despite the landscape request used for the other sheets.
The loader uses its actual row gutters and per-sheet scale. Minimum-ink seams isolate touching
coat hems without merging adjacent animation cells; alpha below 160 is discarded consistently
with the existing pixel-art loader. All source atlases remain intact.

## Ability pixel art

`public/fx/sevrin/pressure.png` is a transparent RGBA 1536×1024 atlas with 32 original VFX
frames, eight per skill: serrated ground pressure cuts, opposed bronze/ivory jaws, a two-anchor
filament trap and its angular burst, and the segmented Zero Hour cage. Formation, sustained
contact and dissolution frames follow each move's actual timing. The fixed cell anchors are
recorded in `pressure.json`; the exact built-in imagegen prompt is in `PROMPT.md` beside them.

`src/sevrin-effects.ts` resolves the artwork onto a 96×128 native cell grid with 12 hard palette
colors and binary alpha. Nearest-neighbor scaling keeps the pixels sharp. Cuts and jaws are
depth-sorted with fighters, and the cage maps onto the ultimate's ground diamond. The interior
stays transparent. Thin ground cues mark the hit areas without substituting for effect art.

The review gallery includes all four eight-frame effects. The combat review can freeze both
skill warnings and active impacts, including the triggered tripwire burst.

## Original kit

| Command | Ability | Behavior and escape |
| --- | --- | --- |
| D>A | Fault Needle, 24 MP | Stand and mark a 300-unit seam; after 24 ticks a narrow ground pressure cut travels along it for 12 ticks. Sidestep, jump above 32, or guard. |
| D^A | Vice Meridian, 30 MP | Mark a box 130 units ahead. After 28 ticks two depth-axis jaws close for 24 ticks. Leave horizontally, jump or guard. |
| D>J | Backpressure, 28 MP | Retreat physically 96 units over 16 ticks, leaving a fixed wire at the original position. Arms after 30 ticks, lasts 160; a grounded rival near the wire triggers one short pressure pulse. No armor, teleport or counter. One live wire per caster. |
| Ultimate | Zero Hour, 80 MP + full charge | Warn for 72 ticks, then contract a diamond perimeter over 48 ticks. Only the moving edge damages; leave the diamond or jump above 36 as the edge passes. The interior is safe until the edge reaches it. |

Warnings use the same geometry functions as collision. Every effect hits each opponent at most
once. Interrupted unreleased casts cancel their warnings; released cuts finish, and caster death
removes all pressure hazards. Skills use their own archetypes and `pressure` fighter state,
shared by local and authoritative online combat.

Act III foundry boss; Endless wave 20 and every 20 waves thereafter. Story victory permanently
unlocks a version with player-sized stats. Legacy completed saves do not grant him automatically.

## Audio

Eight effects: arrival, phase, ultimate charge/release/closure, needle cut, closing jaws and
tripwire arming. Custom DSP layers original pressure synthesis with Kenney CC0 Sci-fi and
Impact samples. `public/audio/sfx/sevrin-sources.json` contains exact files, licenses and
processing. Rebuild with `python3 tools/sevrin-audio.py <sci-fi-pack> <impact-pack> [voice-wavs]`.
Four original Kokoro-82M Apache-2.0 voice lines use bm_daniel. No franchise recording or actor
voice clone. Intro: “You are already out of time.” Phase: “Then I will be precise.”
Ultimate: “Every second accounted for.” Selection: “Precision is a courtesy.”

Preview `/sevrin-review.html` for animations, frame stepping and sounds;
`/boss-review.html?boss=sevrin` for all three skills and the ultimate in the live arena.
