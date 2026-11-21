# Sheet A production prompts — 26 September 2026

Ronin additionally received this edge correction through the same built-in tool, using the first generated sheet as its edit target:

> Edit this exact Ronin pixel animation sheet. Keep all 24 poses, the character identity, colours, body size, facing, ordering, six columns and four rows unchanged. Fix ONLY two clipped elements: row 3 column 4 the trailing scarf at the left cell edge, and row 4 column 1 the katana at the right cell edge. Redraw these scarf/katana tips bent gently inward so EVERY pixel fits inside its own 256x256 cell with at least 12 output pixels padding. Do not shrink the character or move neighboring poses. 1536x1024 PNG. Background must be fully transparent; no shadows, halos, floor or gradients. Preserve the sharp pixel art, no smoothing.

Generated using the built-in image_gen tool. Input: artwork/references/<character>-ref.png. Outputs: public/sprites/<character>/sheet-a.png. The tool returned RGBA images; the importer uses their alpha and quantizes to the existing character palette.

## ronin

```text
PIXEL-ART ANIMATION SPRITESHEET for an existing side-view beat-'em-up in the style of Little Fighter 2.
Reference 1 shows this character's EXISTING frames, already in the exact cell format required. Copy its identity, proportions, outline, palette and pixel density exactly. Draw NEW POSES only; do not repeat the reference poses except where a cell asks for the neutral idle.
Canvas: exactly 1536x1024 PNG, 6 columns x 4 rows of equal 256x256 cells, read left to right, top to bottom.
Each cell is a 64x64 logical pixel canvas magnified EXACTLY 4x with nearest neighbour: every visible pixel is a solid 4x4 block on one shared grid. No anti-aliasing, gradients, blur, glow, painterly shading or sub-pixel detail. Low detail like a 1990s 16-bit sprite drawn pixel by pixel.
Scale: identical body scale in every cell and identical to Reference 1 (standing height given below). Ground line at logical y60 (output y240) in every cell; grounded feet touch it exactly. Body centre around logical x30.
Exactly one figure per cell, facing RIGHT, fully inside its own cell with at least 3 logical pixels of padding including weapons and motion smears. Nothing crosses a cell border.
Background: every empty pixel is flat #FF00FF hot pink (chroma key), including gaps between limbs. Not transparent, not black. No shadows, floor, scenery or checkerboard.
Palette: only the colours of Reference 1, a dark outline, 2-3 flat tones per material.
Motion: strong readable silhouettes with clear anticipation, action and recovery. Short connected pixel smears only on the striking limb or blade in impact frames; no detached effects, sparks, symbols or text.
No labels, numbers, grid lines, borders or watermark. This is a production animation sheet, not concept art.


CHARACTER: RONIN, a wandering samurai. Wide dark-maroon conical straw hat that hides the eyes, long crimson scarf trailing behind, pale grey-lilac kimono top, very wide dark maroon-brown hakama, dark katana with a violet-blue sheen carried low in the right hand. Standing height 52 logical px (37 px wide). About 24 colours: #331a19 #3c1e2b #452432 #4d2d2c #5c3747 #7c5969 #97828a #beacb3 #8a0b41 #ce2038 #442b61 #5f4181 #331685 #dadada.


SHEET A — CORE MOVEMENT. Swordsmen keep the weapon in hand; unarmed fighters keep their fists in guard.
ROW 1, WALK cycle, 6 looping frames: upright relaxed fighting guard (NOT a running lean), short steps, weapon or fists held in guard, gentle body bob. 1 right foot forward contact, 2 weight passing over the right foot, 3 left leg passing, 4 left foot forward contact, 5 weight passing over the left foot, 6 right leg passing.
ROW 2, GUARD and DIZZY: 1 raising the guard (weapon or forearms coming up in front of the face), 2 full block held (braced, knees bent, chin tucked, weight back). 3-6 DIZZY loop, stunned and defenceless (knees soft, arms hanging, weapon drooping, no stars or symbols): 3 swaying backward with the head lolling up, 4 slumping forward, 5 swaying back the other way, 6 wobbling upright with a glazed look.
ROW 3, HIT and KNOCKDOWN: 1 hit in the face from the front (head snapped back, torso recoiling, feet planted), 2 recoil held (hunched, one hand raised), 3 hit from behind (lurching forward), 4 launched backward into the air (body arched, feet leaving the ground, arms flung), 5 airborne tumble (body nearly horizontal, back toward the ground, limbs trailing), 6 hitting the ground flat on the back with a small bounce (limbs lifting off the floor).
ROW 4, DOWN, GET UP and UTILITY: 1 lying flat on the back, face up, limp, body stretched along the ground line; 2 rolling onto one side and pushing up with a hand; 3 kneeling on one knee; 4 rising into stance, almost standing; 5 crouching to pick an item off the floor, one hand at ground level; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (used for scale registration).


Input image 1 is an identity and exact pixel-scale REFERENCE, not an edit target. Generate one NEW sheet A with 24 poses. Match the reference, not a modern high resolution redesign. Keep silhouettes readable like polished LF2 animation. Six equally spaced columns and four equally spaced rows are essential. No text.
```

## kaito

```text
PIXEL-ART ANIMATION SPRITESHEET for an existing side-view beat-'em-up in the style of Little Fighter 2.
Reference 1 shows this character's EXISTING frames, already in the exact cell format required. Copy its identity, proportions, outline, palette and pixel density exactly. Draw NEW POSES only; do not repeat the reference poses except where a cell asks for the neutral idle.
Canvas: exactly 1536x1024 PNG, 6 columns x 4 rows of equal 256x256 cells, read left to right, top to bottom.
Each cell is a 64x64 logical pixel canvas magnified EXACTLY 4x with nearest neighbour: every visible pixel is a solid 4x4 block on one shared grid. No anti-aliasing, gradients, blur, glow, painterly shading or sub-pixel detail. Low detail like a 1990s 16-bit sprite drawn pixel by pixel.
Scale: identical body scale in every cell and identical to Reference 1 (standing height given below). Ground line at logical y60 (output y240) in every cell; grounded feet touch it exactly. Body centre around logical x30.
Exactly one figure per cell, facing RIGHT, fully inside its own cell with at least 3 logical pixels of padding including weapons and motion smears. Nothing crosses a cell border.
Background: every empty pixel is flat #FF00FF hot pink (chroma key), including gaps between limbs. Not transparent, not black. No shadows, floor, scenery or checkerboard.
Palette: only the colours of Reference 1, a dark outline, 2-3 flat tones per material.
Motion: strong readable silhouettes with clear anticipation, action and recovery. Short connected pixel smears only on the striking limb or blade in impact frames; no detached effects, sparks, symbols or text.
No labels, numbers, grid lines, borders or watermark. This is a production animation sheet, not concept art.


CHARACTER: KAITO, a lean masked swordsman. Black topknot, red oni demon mask with white eye slits, indigo-blue kimono with a dark sash, black wide trousers, light grey shin wraps, long dark katana with a pale blade. Standing height 56 logical px (33 px wide). About 20 colours: #08080d #1c1c27 #232774 #333892 #1f0d60 #000334 #878790 #a0a0ad #d2d2d2 #a11324 #cd2c3f #881422 #b47d55 #c9a179.


SHEET A — CORE MOVEMENT. Swordsmen keep the weapon in hand; unarmed fighters keep their fists in guard.
ROW 1, WALK cycle, 6 looping frames: upright relaxed fighting guard (NOT a running lean), short steps, weapon or fists held in guard, gentle body bob. 1 right foot forward contact, 2 weight passing over the right foot, 3 left leg passing, 4 left foot forward contact, 5 weight passing over the left foot, 6 right leg passing.
ROW 2, GUARD and DIZZY: 1 raising the guard (weapon or forearms coming up in front of the face), 2 full block held (braced, knees bent, chin tucked, weight back). 3-6 DIZZY loop, stunned and defenceless (knees soft, arms hanging, weapon drooping, no stars or symbols): 3 swaying backward with the head lolling up, 4 slumping forward, 5 swaying back the other way, 6 wobbling upright with a glazed look.
ROW 3, HIT and KNOCKDOWN: 1 hit in the face from the front (head snapped back, torso recoiling, feet planted), 2 recoil held (hunched, one hand raised), 3 hit from behind (lurching forward), 4 launched backward into the air (body arched, feet leaving the ground, arms flung), 5 airborne tumble (body nearly horizontal, back toward the ground, limbs trailing), 6 hitting the ground flat on the back with a small bounce (limbs lifting off the floor).
ROW 4, DOWN, GET UP and UTILITY: 1 lying flat on the back, face up, limp, body stretched along the ground line; 2 rolling onto one side and pushing up with a hand; 3 kneeling on one knee; 4 rising into stance, almost standing; 5 crouching to pick an item off the floor, one hand at ground level; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (used for scale registration).


Input image 1 is an identity and exact pixel-scale REFERENCE, not an edit target. Generate one NEW sheet A with 24 poses. Match the reference, not a modern high resolution redesign. Keep silhouettes readable like polished LF2 animation. Six equally spaced columns and four equally spaced rows are essential. No text.
```

## bastion

```text
PIXEL-ART ANIMATION SPRITESHEET for an existing side-view beat-'em-up in the style of Little Fighter 2.
Reference 1 shows this character's EXISTING frames, already in the exact cell format required. Copy its identity, proportions, outline, palette and pixel density exactly. Draw NEW POSES only; do not repeat the reference poses except where a cell asks for the neutral idle.
Canvas: exactly 1536x1024 PNG, 6 columns x 4 rows of equal 256x256 cells, read left to right, top to bottom.
Each cell is a 64x64 logical pixel canvas magnified EXACTLY 4x with nearest neighbour: every visible pixel is a solid 4x4 block on one shared grid. No anti-aliasing, gradients, blur, glow, painterly shading or sub-pixel detail. Low detail like a 1990s 16-bit sprite drawn pixel by pixel.
Scale: identical body scale in every cell and identical to Reference 1 (standing height given below). Ground line at logical y60 (output y240) in every cell; grounded feet touch it exactly. Body centre around logical x30.
Exactly one figure per cell, facing RIGHT, fully inside its own cell with at least 3 logical pixels of padding including weapons and motion smears. Nothing crosses a cell border.
Background: every empty pixel is flat #FF00FF hot pink (chroma key), including gaps between limbs. Not transparent, not black. No shadows, floor, scenery or checkerboard.
Palette: only the colours of Reference 1, a dark outline, 2-3 flat tones per material.
Motion: strong readable silhouettes with clear anticipation, action and recovery. Short connected pixel smears only on the striking limb or blade in impact frames; no detached effects, sparks, symbols or text.
No labels, numbers, grid lines, borders or watermark. This is a production animation sheet, not concept art.


CHARACTER: BASTION, an armoured knight. Grey steel great helm with a narrow visor slit, grey plate armour, dark red tabard and sash accents, a white cloth plume streaming from the helm, long greatsword held two-handed. Standing height 51 logical px. At most 24 colours from: #333c3f #3c494d #414e53 #4c5a5f #56666c #667980 #888888 #929ca0 #a4aeb2 #c9c9c9 #e2e2e2 #713030 #883636.


SHEET A — CORE MOVEMENT. Swordsmen keep the weapon in hand; unarmed fighters keep their fists in guard.
ROW 1, WALK cycle, 6 looping frames: upright relaxed fighting guard (NOT a running lean), short steps, weapon or fists held in guard, gentle body bob. 1 right foot forward contact, 2 weight passing over the right foot, 3 left leg passing, 4 left foot forward contact, 5 weight passing over the left foot, 6 right leg passing.
ROW 2, GUARD and DIZZY: 1 raising the guard (weapon or forearms coming up in front of the face), 2 full block held (braced, knees bent, chin tucked, weight back). 3-6 DIZZY loop, stunned and defenceless (knees soft, arms hanging, weapon drooping, no stars or symbols): 3 swaying backward with the head lolling up, 4 slumping forward, 5 swaying back the other way, 6 wobbling upright with a glazed look.
ROW 3, HIT and KNOCKDOWN: 1 hit in the face from the front (head snapped back, torso recoiling, feet planted), 2 recoil held (hunched, one hand raised), 3 hit from behind (lurching forward), 4 launched backward into the air (body arched, feet leaving the ground, arms flung), 5 airborne tumble (body nearly horizontal, back toward the ground, limbs trailing), 6 hitting the ground flat on the back with a small bounce (limbs lifting off the floor).
ROW 4, DOWN, GET UP and UTILITY: 1 lying flat on the back, face up, limp, body stretched along the ground line; 2 rolling onto one side and pushing up with a hand; 3 kneeling on one knee; 4 rising into stance, almost standing; 5 crouching to pick an item off the floor, one hand at ground level; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (used for scale registration).


Input image 1 is an identity and exact pixel-scale REFERENCE, not an edit target. Generate one NEW sheet A with 24 poses. Match the reference, not a modern high resolution redesign. Keep silhouettes readable like polished LF2 animation. Six equally spaced columns and four equally spaced rows are essential. No text.
```

## kade

```text
PIXEL-ART ANIMATION SPRITESHEET for an existing side-view beat-'em-up in the style of Little Fighter 2.
Reference 1 shows this character's EXISTING frames, already in the exact cell format required. Copy its identity, proportions, outline, palette and pixel density exactly. Draw NEW POSES only; do not repeat the reference poses except where a cell asks for the neutral idle.
Canvas: exactly 1536x1024 PNG, 6 columns x 4 rows of equal 256x256 cells, read left to right, top to bottom.
Each cell is a 64x64 logical pixel canvas magnified EXACTLY 4x with nearest neighbour: every visible pixel is a solid 4x4 block on one shared grid. No anti-aliasing, gradients, blur, glow, painterly shading or sub-pixel detail. Low detail like a 1990s 16-bit sprite drawn pixel by pixel.
Scale: identical body scale in every cell and identical to Reference 1 (standing height given below). Ground line at logical y60 (output y240) in every cell; grounded feet touch it exactly. Body centre around logical x30.
Exactly one figure per cell, facing RIGHT, fully inside its own cell with at least 3 logical pixels of padding including weapons and motion smears. Nothing crosses a cell border.
Background: every empty pixel is flat #FF00FF hot pink (chroma key), including gaps between limbs. Not transparent, not black. No shadows, floor, scenery or checkerboard.
Palette: only the colours of Reference 1, a dark outline, 2-3 flat tones per material.
Motion: strong readable silhouettes with clear anticipation, action and recovery. Short connected pixel smears only on the striking limb or blade in impact frames; no detached effects, sparks, symbols or text.
No labels, numbers, grid lines, borders or watermark. This is a production animation sheet, not concept art.


CHARACTER: KADE, an unarmed dockside brawler. Tan skin, messy spiky dark-brown hair, olive-green sleeveless vest over a white undershirt, ivory hand wraps, baggy charcoal-blue trousers, brown boots. NO weapons in any cell (for weapon cells he uses bare hands). Standing height 56 logical px. 16 colours.


SHEET A — CORE MOVEMENT. Swordsmen keep the weapon in hand; unarmed fighters keep their fists in guard.
ROW 1, WALK cycle, 6 looping frames: upright relaxed fighting guard (NOT a running lean), short steps, weapon or fists held in guard, gentle body bob. 1 right foot forward contact, 2 weight passing over the right foot, 3 left leg passing, 4 left foot forward contact, 5 weight passing over the left foot, 6 right leg passing.
ROW 2, GUARD and DIZZY: 1 raising the guard (weapon or forearms coming up in front of the face), 2 full block held (braced, knees bent, chin tucked, weight back). 3-6 DIZZY loop, stunned and defenceless (knees soft, arms hanging, weapon drooping, no stars or symbols): 3 swaying backward with the head lolling up, 4 slumping forward, 5 swaying back the other way, 6 wobbling upright with a glazed look.
ROW 3, HIT and KNOCKDOWN: 1 hit in the face from the front (head snapped back, torso recoiling, feet planted), 2 recoil held (hunched, one hand raised), 3 hit from behind (lurching forward), 4 launched backward into the air (body arched, feet leaving the ground, arms flung), 5 airborne tumble (body nearly horizontal, back toward the ground, limbs trailing), 6 hitting the ground flat on the back with a small bounce (limbs lifting off the floor).
ROW 4, DOWN, GET UP and UTILITY: 1 lying flat on the back, face up, limp, body stretched along the ground line; 2 rolling onto one side and pushing up with a hand; 3 kneeling on one knee; 4 rising into stance, almost standing; 5 crouching to pick an item off the floor, one hand at ground level; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (used for scale registration).


Input image 1 is an identity and exact pixel-scale REFERENCE, not an edit target. Generate one NEW sheet A with 24 poses. Match the reference, not a modern high resolution redesign. Keep silhouettes readable like polished LF2 animation. Six equally spaced columns and four equally spaced rows are essential. No text.
```

## sora

```text
PIXEL-ART ANIMATION SPRITESHEET for an existing side-view beat-'em-up in the style of Little Fighter 2.
Reference 1 shows this character's EXISTING frames, already in the exact cell format required. Copy its identity, proportions, outline, palette and pixel density exactly. Draw NEW POSES only; do not repeat the reference poses except where a cell asks for the neutral idle.
Canvas: exactly 1536x1024 PNG, 6 columns x 4 rows of equal 256x256 cells, read left to right, top to bottom.
Each cell is a 64x64 logical pixel canvas magnified EXACTLY 4x with nearest neighbour: every visible pixel is a solid 4x4 block on one shared grid. No anti-aliasing, gradients, blur, glow, painterly shading or sub-pixel detail. Low detail like a 1990s 16-bit sprite drawn pixel by pixel.
Scale: identical body scale in every cell and identical to Reference 1 (standing height given below). Ground line at logical y60 (output y240) in every cell; grounded feet touch it exactly. Body centre around logical x30.
Exactly one figure per cell, facing RIGHT, fully inside its own cell with at least 3 logical pixels of padding including weapons and motion smears. Nothing crosses a cell border.
Background: every empty pixel is flat #FF00FF hot pink (chroma key), including gaps between limbs. Not transparent, not black. No shadows, floor, scenery or checkerboard.
Palette: only the colours of Reference 1, a dark outline, 2-3 flat tones per material.
Motion: strong readable silhouettes with clear anticipation, action and recovery. Short connected pixel smears only on the striking limb or blade in impact frames; no detached effects, sparks, symbols or text.
No labels, numbers, grid lines, borders or watermark. This is a production animation sheet, not concept art.


CHARACTER: SORA, an unarmed adult woman martial artist. Short navy-black hair with a small tied topknot, short brick-red scarf, muted teal sleeveless tunic, slim dark-navy trousers, ochre hand wraps, dark boots. Lean adult proportions, face only a few pixels with one dark eye mark. NO weapons. Standing height 56 logical px (about 30 px wide). 16 colours.


SHEET A — CORE MOVEMENT. Swordsmen keep the weapon in hand; unarmed fighters keep their fists in guard.
ROW 1, WALK cycle, 6 looping frames: upright relaxed fighting guard (NOT a running lean), short steps, weapon or fists held in guard, gentle body bob. 1 right foot forward contact, 2 weight passing over the right foot, 3 left leg passing, 4 left foot forward contact, 5 weight passing over the left foot, 6 right leg passing.
ROW 2, GUARD and DIZZY: 1 raising the guard (weapon or forearms coming up in front of the face), 2 full block held (braced, knees bent, chin tucked, weight back). 3-6 DIZZY loop, stunned and defenceless (knees soft, arms hanging, weapon drooping, no stars or symbols): 3 swaying backward with the head lolling up, 4 slumping forward, 5 swaying back the other way, 6 wobbling upright with a glazed look.
ROW 3, HIT and KNOCKDOWN: 1 hit in the face from the front (head snapped back, torso recoiling, feet planted), 2 recoil held (hunched, one hand raised), 3 hit from behind (lurching forward), 4 launched backward into the air (body arched, feet leaving the ground, arms flung), 5 airborne tumble (body nearly horizontal, back toward the ground, limbs trailing), 6 hitting the ground flat on the back with a small bounce (limbs lifting off the floor).
ROW 4, DOWN, GET UP and UTILITY: 1 lying flat on the back, face up, limp, body stretched along the ground line; 2 rolling onto one side and pushing up with a hand; 3 kneeling on one knee; 4 rising into stance, almost standing; 5 crouching to pick an item off the floor, one hand at ground level; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (used for scale registration).


Input image 1 is an identity and exact pixel-scale REFERENCE, not an edit target. Generate one NEW sheet A with 24 poses. Match the reference, not a modern high resolution redesign. Keep silhouettes readable like polished LF2 animation. Six equally spaced columns and four equally spaced rows are essential. No text.
```
