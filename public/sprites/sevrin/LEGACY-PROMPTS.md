# Archived first revision — superseded animations and abilities

## Final prompt set — built-in imagegen

### Combat sheet

Use case: stylized-concept.
Asset type: production transparent RGBA sprite atlas for an original 2D belt-scrolling pixel fighting game.
Subject: SEVRIN THE STILLHAND, an original intimidating male coastal pressure-engine duelist, age 40, medium olive skin, swept dark charcoal hair with ONE white temple streak, narrow bronze eyepiece over his far eye (not sunglasses), ivory high-collared split-tail officer coat over midnight teal fitted vest, dark trousers, black boots, bronze mechanical RIGHT forearm with tiny amber pressure dial. Calm arrogant expression. Empty hands. Original silhouette, no black leather trenchcoat, no blond hair, no franchise insignia, no guns, no borrowed character design.
Style: crisp 1990s hand-pixelled fighter sprite art with dark outlines, hard cel shading, limited ivory/teal/bronze/amber palette, matching classic 2D belt-scrolling fighters. Visible face and anatomical hands. Side three-quarter view FACING RIGHT in every cell.
Composition: ONE 1024 by 1536 sheet, EXACT FOUR columns and SIX rows, 24 cells each 256x256. One full-body pose per cell. Same costume, scale, face, lighting throughout. Standing character height 172px; body centered at x128 within each cell, standing feet baseline y218. Transparent padding minimum 14px around every pose. ALL limbs and coat tails contained in their own cell. Real alpha transparency outside character, NO text, NO borders, NO grid, NO checkerboard, NO floor/shadow.
Read left to right:
Row 1: relaxed threatening idle A, idle B shifting wrist subtly, forearm guard, hurt recoil.
Row 2: walk right foot contact, walk passing, walk left foot contact, walk opposite passing.
Row 3: compact palm-strike windup, extended palm strike impact, elbow follow-through, relaxed recovery.
Row 4: crouch, airborne knockback full body, lying defeated horizontal head left feet right, kneeling get-up.
Row 5: precise forward dash windup with forward shoulder, lunging pressure palm strike, extended dash follow-through coat trailing, dash recovery.
Row 6: counter stance bronze forearm raised, catching an imaginary strike in bronze palm, forceful counter backhand, composed counter recovery.
Prioritize full clean silhouettes, coherent actual distinct poses and strict grid placement. Large energy effects will be separate assets. Tiny amber wrist lights only. This is a usable game atlas, not an illustrated concept page.

Alpha refinement: Remove all brown/gray gradient background and ground glow. Output true
transparent RGBA, alpha zero outside every character. Preserve every character pixel,
1024×1536 dimensions, all 24 poses and their positions. Keep costume, colors, white coat,
dark hair, bronze gauntlet and face unchanged. No rearranging or added effects.

### Motion sheet

Use case: stylized-concept. Asset type: SUPPLEMENTARY 16-pose production animation sprite sheet for SEVRIN, using the supplied sheet as identity and pixel-style reference only.
Create a NEW sheet, 1024x1024, exactly 4 columns by 4 rows, 16 equal 256x256 cells. True transparent RGBA, alpha zero outside characters. NO backdrop, NO ground, NO shadows, NO checkerboard, NO text, NO grid.
Preserve SAME man, white coat with teal lining and vest, bronze mechanical right forearm, dark swept hair with white temple, eyepiece, boots and anatomy as reference. Same crisp dark outlines, hand-pixelled appearance, light source, side/three-quarter view FACING RIGHT. Standing height 172px, center x128, standing feet baseline y218, minimum 14px empty margin; entire body and all coat tails contained in each cell.
Row 1: four DISTINCT fast running poses: right foot contact, low passing, left foot contact, high passing, coat tails trail LEFT.
Row 2: controlled jumping rising pose, airborne apex knees raised, controlled descending pose, low rolling dodge tucked body.
Row 3: Blind Angle teleport strike windup twisting shoulder, sharp backward elbow strike to RIGHT, committed follow-through, composed recovery.
Row 4: Dead Reckoning ultimate: upright still stance with bronze hand opening at waist, arm extending calmly forward with tiny amber pressure dial light, forceful open palm at full extension, composed recovery hand returning to waist.
Do not reuse the reference sheet layout or poses. 16 full clean separate bodies in exact evenly spaced grid. Coherent animation with consistent character identity. Entirely original fighter.
