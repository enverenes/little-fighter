# Expanded campaign enemy sheets

Generated and refined using the built-in imagegen tool. The source PNGs have real alpha; runtime extraction removes faint fringe pixels. All characters are original.

- `pikeguard.png`: Salt Pikeguard, 24 poses (movement, combat, damage/recovery, and two skill sequences).
- `cinder.png`: Cinder Keeper, 24 poses (movement, combat, damage/recovery, and two skill sequences).
- `warden.png`: Morrow, the Chain Warden, 24 poses (movement, combat, damage/recovery, and two skill sequences).
- `glasswitch.png`: Veyra, the Glass Tempest, 24 poses (movement, combat, damage/recovery, and two skill sequences).
- `regent.png`: Nacre, the Hollow Regent, 24 poses (movement, combat, damage/recovery, and two skill sequences).

## Final prompt set

### Salt Pikeguard

Use case: stylized-concept. Asset type: production sprite atlas for an original 2D belt-scrolling fighting game. Design Salt Pikeguard: A lean coastal soldier with dark brown skin, cropped hair, an ivory sleeveless brigandine, faded navy split skirt over gray trousers, bronze knee guards and a short straight fishing pike held with two hands. Angular helmetless silhouette. The pike is part of every appropriate sprite, always thin and consistently sized.
Create ONE transparent RGBA sprite sheet, 1024 wide x 1536 tall, an exact 4 columns by 6 rows grid, 24 equally sized 256x256 cells. NO text, NO grid lines, NO background or ground shadows. Every cell contains exactly one entire character, facing RIGHT, orthographic side/three-quarter fighting-game view. Same costume, proportions, face, lighting and scale in every frame. Crisp carefully drawn 1990s pixel art, strong dark outlines, limited 20-color palette, readable detailed anatomy. Character standing height 170 pixels, center body x=128 within each cell, standing feet baseline y=218. All limbs, weapons and cloth stay INSIDE their own cell with at least 12px clear margin. Transparent margins. Do not zoom in individual frames.
Read left to right, top to bottom:
Row 1: 0 idle fighting stance A; 1 breathing stance B; 2 guard blocking pose; 3 hit recoil leaning backward.
Row 2: 4 walk contact right leg forward; 5 walk passing; 6 opposite leg forward; 7 opposite passing. Four genuine different walking poses.
Row 3: 8 short two-handed pike thrust windup; 9 fully extended attack impact; 10 distinct follow-through; 11 recovery to stance.
Row 4: 12 crouching down; 13 full-body airborne knockback with feet tucked; 14 lying defeated horizontally head at LEFT feet RIGHT; 15 kneeling get-up.
Row 5: 16 wide low pike sweep windup; 17 its impact; 18 its follow-through; 19 its recovery.
Row 6: 20 braced high pike thrust windup; 21 its impact; 22 its follow-through; 23 its recovery.
Prioritize coherent animation silhouettes and a strictly separate transparent cell for every pose. These are entirely ORIGINAL characters, not copies of any existing franchise. Keep cast effects tiny; large gameplay effects are rendered separately.

Refinement: Edit the provided sprite sheet. Remove ALL of the dark gradient background and surrounding glow. The result MUST have a REAL transparent alpha channel (alpha=0 outside each character), not a black, gray, brown or checkerboard background. Preserve every character pixel, pose, costume, limb, spear, and all 24 frames in their exact positions and original dimensions. Keep small hand magic effects but remove ambient backdrop lighting. This is background extraction for a working game sprite atlas, not a presentation sheet. No borders, no shadows, no text. Return a transparent RGBA PNG.

### Cinder Keeper

Use case: stylized-concept. Asset type: production sprite atlas for an original 2D belt-scrolling fighting game. Design Cinder Keeper: A short, wiry woman with auburn hair in a compact bun, terracotta half-mask over the mouth, dark wine-red quilted coat, charcoal trousers, brass wrist rings and a small lantern hanging from her belt. Empty hands; no weapon. Her silhouette is compact, not a hooded mage.
Create ONE transparent RGBA sprite sheet, 1024 wide x 1536 tall, an exact 4 columns by 6 rows grid, 24 equally sized 256x256 cells. NO text, NO grid lines, NO background or ground shadows. Every cell contains exactly one entire character, facing RIGHT, orthographic side/three-quarter fighting-game view. Same costume, proportions, face, lighting and scale in every frame. Crisp carefully drawn 1990s pixel art, strong dark outlines, limited 20-color palette, readable detailed anatomy. Character standing height 170 pixels, center body x=128 within each cell, standing feet baseline y=218. All limbs, weapons and cloth stay INSIDE their own cell with at least 12px clear margin. Transparent margins. Do not zoom in individual frames.
Read left to right, top to bottom:
Row 1: 0 idle fighting stance A; 1 breathing stance B; 2 guard blocking pose; 3 hit recoil leaning backward.
Row 2: 4 walk contact right leg forward; 5 walk passing; 6 opposite leg forward; 7 opposite passing. Four genuine different walking poses.
Row 3: 8 compact open palm strike windup; 9 fully extended attack impact; 10 distinct follow-through; 11 recovery to stance.
Row 4: 12 crouching down; 13 full-body airborne knockback with feet tucked; 14 lying defeated horizontally head at LEFT feet RIGHT; 15 kneeling get-up.
Row 5: 16 casting an ember from a forward palm, include only a small orange glow at the fingertips, no projectile windup; 17 its impact; 18 its follow-through; 19 its recovery.
Row 6: 20 two arms raised in a ritual, small ember sparks confined close to hands windup; 21 its impact; 22 its follow-through; 23 its recovery.
Prioritize coherent animation silhouettes and a strictly separate transparent cell for every pose. These are entirely ORIGINAL characters, not copies of any existing franchise. Keep cast effects tiny; large gameplay effects are rendered separately.

Refinement: Edit the provided sprite sheet. Remove ALL of the dark gradient background and surrounding glow. The result MUST have a REAL transparent alpha channel (alpha=0 outside each character), not a black, gray, brown or checkerboard background. Preserve every character pixel, pose, costume, limb, spear, and all 24 frames in their exact positions and original dimensions. Keep small hand magic effects but remove ambient backdrop lighting. This is background extraction for a working game sprite atlas, not a presentation sheet. No borders, no shadows, no text. Return a transparent RGBA PNG.

### Morrow, the Chain Warden

Use case: stylized-concept. Asset type: production sprite atlas for an original 2D belt-scrolling fighting game. Design Morrow, the Chain Warden: An original heavy boss: broad elderly sea captain with close gray hair, square dark beard, weathered olive skin, asymmetric verdigris copper chest armor, dark teal coat tails, rope sash and enormous iron gauntlets. One shoulder bears a flat square ship-bell plate. No horns, no mask, no purple armor, no sword. Empty iron fists; monumental grounded stance.
Create ONE transparent RGBA sprite sheet, 1024 wide x 1536 tall, an exact 4 columns by 6 rows grid, 24 equally sized 256x256 cells. NO text, NO grid lines, NO background or ground shadows. Every cell contains exactly one entire character, facing RIGHT, orthographic side/three-quarter fighting-game view. Same costume, proportions, face, lighting and scale in every frame. Crisp carefully drawn 1990s pixel art, strong dark outlines, limited 20-color palette, readable detailed anatomy. Character standing height 170 pixels, center body x=128 within each cell, standing feet baseline y=218. All limbs, weapons and cloth stay INSIDE their own cell with at least 12px clear margin. Transparent margins. Do not zoom in individual frames.
Read left to right, top to bottom:
Row 1: 0 idle fighting stance A; 1 breathing stance B; 2 guard blocking pose; 3 hit recoil leaning backward.
Row 2: 4 walk contact right leg forward; 5 walk passing; 6 opposite leg forward; 7 opposite passing. Four genuine different walking poses.
Row 3: 8 weighty iron-gauntlet straight punch windup; 9 fully extended attack impact; 10 distinct follow-through; 11 recovery to stance.
Row 4: 12 crouching down; 13 full-body airborne knockback with feet tucked; 14 lying defeated horizontally head at LEFT feet RIGHT; 15 kneeling get-up.
Row 5: 16 both gauntlets lifted then hammered into the ground, a compact teal impact close to the fist only windup; 17 its impact; 18 its follow-through; 19 its recovery.
Row 6: 20 shoulder lowered for a forward armored charge windup; 21 its impact; 22 its follow-through; 23 its recovery.
Prioritize coherent animation silhouettes and a strictly separate transparent cell for every pose. These are entirely ORIGINAL characters, not copies of any existing franchise. Keep cast effects tiny; large gameplay effects are rendered separately.

Refinement: Edit the provided sprite sheet. Remove ALL of the dark gradient background and surrounding glow. The result MUST have a REAL transparent alpha channel (alpha=0 outside each character), not a black, gray, brown or checkerboard background. Preserve every character pixel, pose, costume, limb, spear, and all 24 frames in their exact positions and original dimensions. Keep small hand magic effects but remove ambient backdrop lighting. This is background extraction for a working game sprite atlas, not a presentation sheet. No borders, no shadows, no text. Return a transparent RGBA PNG.

### Veyra, the Glass Tempest

Use case: stylized-concept. Asset type: production sprite atlas for an original 2D belt-scrolling fighting game. Design Veyra, the Glass Tempest: An original agile female boss: dark skin, silver braided ponytail, asymmetrical sea-green longcoat, cream scarf, black fitted trousers, copper leg braces, bare glowing turquoise palms and three small crystal beads on a belt. No ice/fire split design, no copied anime hairstyle, no wings, no sword. Athletic kickboxer silhouette.
Create ONE transparent RGBA sprite sheet, 1024 wide x 1536 tall, an exact 4 columns by 6 rows grid, 24 equally sized 256x256 cells. NO text, NO grid lines, NO background or ground shadows. Every cell contains exactly one entire character, facing RIGHT, orthographic side/three-quarter fighting-game view. Same costume, proportions, face, lighting and scale in every frame. Crisp carefully drawn 1990s pixel art, strong dark outlines, limited 20-color palette, readable detailed anatomy. Character standing height 170 pixels, center body x=128 within each cell, standing feet baseline y=218. All limbs, weapons and cloth stay INSIDE their own cell with at least 12px clear margin. Transparent margins. Do not zoom in individual frames.
Read left to right, top to bottom:
Row 1: 0 idle fighting stance A; 1 breathing stance B; 2 guard blocking pose; 3 hit recoil leaning backward.
Row 2: 4 walk contact right leg forward; 5 walk passing; 6 opposite leg forward; 7 opposite passing. Four genuine different walking poses.
Row 3: 8 fast palm and elbow strike windup; 9 fully extended attack impact; 10 distinct follow-through; 11 recovery to stance.
Row 4: 12 crouching down; 13 full-body airborne knockback with feet tucked; 14 lying defeated horizontally head at LEFT feet RIGHT; 15 kneeling get-up.
Row 5: 16 a two-handed crossing cast then both palms extended, tiny glass-blue glints close to hands only windup; 17 its impact; 18 its follow-through; 19 its recovery.
Row 6: 20 a dramatic spinning back kick with coat trailing, no large effects windup; 21 its impact; 22 its follow-through; 23 its recovery.
Prioritize coherent animation silhouettes and a strictly separate transparent cell for every pose. These are entirely ORIGINAL characters, not copies of any existing franchise. Keep cast effects tiny; large gameplay effects are rendered separately.

Refinement: Edit the provided sprite sheet. Remove ALL of the dark gradient background and surrounding glow. The result MUST have a REAL transparent alpha channel (alpha=0 outside each character), not a black, gray, brown or checkerboard background. Preserve every character pixel, pose, costume, limb, spear, and all 24 frames in their exact positions and original dimensions. Keep small hand magic effects but remove ambient backdrop lighting. This is background extraction for a working game sprite atlas, not a presentation sheet. No borders, no shadows, no text. Return a transparent RGBA PNG.

### Nacre, the Hollow Regent

Use case: stylized-concept. Asset type: production sprite atlas for an original 2D belt-scrolling fighting game. Design Nacre, the Hollow Regent: An original final boss: tall slender nonhuman figure in layered pearl-white segmented ceremonial armor, midnight-blue undercloth, a smooth oval bronze faceplate with one horizontal cyan eye slit, three short offset coral prongs growing sideways from the left shoulder, long segmented coat panels. No horned helmet, no skull motif, no bulky purple armor, no resemblance to Julian or Firzen. Long articulated gauntlets, floating pearl fragments limited to the wrists, feet always visible. Quiet regal menace.
Create ONE transparent RGBA sprite sheet, 1024 wide x 1536 tall, an exact 4 columns by 6 rows grid, 24 equally sized 256x256 cells. NO text, NO grid lines, NO background or ground shadows. Every cell contains exactly one entire character, facing RIGHT, orthographic side/three-quarter fighting-game view. Same costume, proportions, face, lighting and scale in every frame. Crisp carefully drawn 1990s pixel art, strong dark outlines, limited 20-color palette, readable detailed anatomy. Character standing height 170 pixels, center body x=128 within each cell, standing feet baseline y=218. All limbs, weapons and cloth stay INSIDE their own cell with at least 12px clear margin. Transparent margins. Do not zoom in individual frames.
Read left to right, top to bottom:
Row 1: 0 idle fighting stance A; 1 breathing stance B; 2 guard blocking pose; 3 hit recoil leaning backward.
Row 2: 4 walk contact right leg forward; 5 walk passing; 6 opposite leg forward; 7 opposite passing. Four genuine different walking poses.
Row 3: 8 long gauntlet backhand strike windup; 9 fully extended attack impact; 10 distinct follow-through; 11 recovery to stance.
Row 4: 12 crouching down; 13 full-body airborne knockback with feet tucked; 14 lying defeated horizontally head at LEFT feet RIGHT; 15 kneeling get-up.
Row 5: 16 one palm drawn across the chest then extended to release a pearl energy orb, small pearl glow at hand only windup; 17 its impact; 18 its follow-through; 19 its recovery.
Row 6: 20 both hands spread overhead then pressed downward in an arena shockwave summon, small cyan wrist glow only windup; 21 its impact; 22 its follow-through; 23 its recovery.
Prioritize coherent animation silhouettes and a strictly separate transparent cell for every pose. These are entirely ORIGINAL characters, not copies of any existing franchise. Keep cast effects tiny; large gameplay effects are rendered separately.

Refinement: Edit the provided sprite sheet. Remove ALL of the dark gradient background and surrounding glow. The result MUST have a REAL transparent alpha channel (alpha=0 outside each character), not a black, gray, brown or checkerboard background. Preserve every character pixel, pose, costume, limb, spear, and all 24 frames in their exact positions and original dimensions. Keep small hand magic effects but remove ambient backdrop lighting. This is background extraction for a working game sprite atlas, not a presentation sheet. No borders, no shadows, no text. Return a transparent RGBA PNG.


