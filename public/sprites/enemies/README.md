# Story enemy sprite sheets — first pass

Generated with the built-in imagegen tool. Original enemy designs inspired by the readable silhouettes and enemy roles of classic belt-scrolling fighters.

- `raider.png`: fast, fragile melee enemy; rust scarf and ochre vest.
- `slinger.png`: ranged stone thrower; teal hood and stone pouch.
- `bruiser.png`: slow heavy brawler; slate armor and wrapped fists.

These three source atlases contain 16 poses each. Runtime extraction uses measured gaps, alpha cleanup, a fixed horizontal body origin, and one consistent scale per enemy. Idle, walk/run, guard, hurt, attack and recovery are connected in game. Jump and additional combat states reuse these first-pass poses.

The campaign adds Salt Pikeguard, Cinder Keeper, Morrow, Veyra, and Nacre, each with a 24-pose sheet and dedicated skill sequences. See [CAMPAIGN-ART.md](CAMPAIGN-ART.md) for their designs, layouts, and final generation prompts.

## Final prompts

### raider

Use case: stylized-concept. Asset type: production game sprite sheet, original enemy for an LF2-inspired 2D side-scrolling beat-em-up called Little Fighter: The Sundered Coast. Generate ONE 1024 by 1024 pixel PNG with a genuinely transparent background (alpha), no checkerboard painted into the image.
Subject: Tide Raider, an original coastal bandit. Lean scrappy male dockworker, short messy dark hair, rust red headband and neck scarf, weathered ochre sleeveless vest, charcoal cropped trousers, cloth hand wraps, simple boots. Compact readable silhouette, ordinary expendable foot soldier, not a hero. Bare fists, NO weapon.
Style: crisp hand-drawn 1990s arcade pixel art, restrained approximately 16-color palette, strong clean silhouettes, dark colored one-pixel contour, three-tone cel shading, visible chunky square pixels, no soft brushwork, no glow, no motion streaks, no labels or text.
Layout is crucial: exactly 4 columns by 4 rows = 16 equal 256x256 cells, with no visible grid lines. Exactly one full-body pose in each cell. All poses face RIGHT in a consistent side/three-quarter fighting view, same identity, scale, proportions and clothing throughout. Body height about 160 pixels, body centre x128 within each cell, grounded feet baseline y216. Leave at least 30 pixels padding at every cell boundary. No pose or object crosses a cell boundary. The camera and scale never change.
Read left-to-right, top-to-bottom:
ROW 1 cells 0-3: neutral fighting idle A, subtle breathing idle B, guard with forearms raised, recoil from being struck.
ROW 2 cells 4-7: four clearly successive walk cycle frames, feet alternating with sensible limb continuity, grounded feet baseline.
ROW 3 cells 8-11: a simple bare-fisted punch wind-up, full extension impact/release, follow-through, return toward idle. Keep both hands readable. No painted attack effects.
ROW 4 cells 12-15: crouching pickup with hand touching ground, airborne knockback body tilting backward, lying knocked-out horizontally on the ground, kneeling recovery getting up.
Transparent negative space everywhere outside each figure. No scenery, shadows, floor, decorative border, other characters, text, watermark, or copied LF2 character. A usable consistent sprite atlas, not a concept collage.

### slinger

Use case: stylized-concept. Asset type: production game sprite sheet, original enemy for an LF2-inspired 2D side-scrolling beat-em-up called Little Fighter: The Sundered Coast. Generate ONE 1024 by 1024 pixel PNG with a genuinely transparent background (alpha), no checkerboard painted into the image.
Subject: Reef Slinger, an original coastal ranged bandit. Slim adult in a short desaturated teal hood, face visible under hood, sand colored tunic, dark navy cropped trousers, rope belt with small stone pouch, wrapped hands and simple boots. Clearly lighter and sneakier than a fighter. No sword, no bow, no huge effects.
Style: crisp hand-drawn 1990s arcade pixel art, restrained approximately 16-color palette, strong clean silhouettes, dark colored one-pixel contour, three-tone cel shading, visible chunky square pixels, no soft brushwork, no glow, no motion streaks, no labels or text.
Layout is crucial: exactly 4 columns by 4 rows = 16 equal 256x256 cells, with no visible grid lines. Exactly one full-body pose in each cell. All poses face RIGHT in a consistent side/three-quarter fighting view, same identity, scale, proportions and clothing throughout. Body height about 160 pixels, body centre x128 within each cell, grounded feet baseline y216. Leave at least 30 pixels padding at every cell boundary. No pose or object crosses a cell boundary. The camera and scale never change.
Read left-to-right, top-to-bottom:
ROW 1 cells 0-3: neutral fighting idle A, subtle breathing idle B, guard with forearms raised, recoil from being struck.
ROW 2 cells 4-7: four clearly successive walk cycle frames, feet alternating with sensible limb continuity, grounded feet baseline.
ROW 3 cells 8-11: a quick overarm throwing gesture releasing a tiny stone; no projectile in the sheet wind-up, full extension impact/release, follow-through, return toward idle. Keep both hands readable. No painted attack effects.
ROW 4 cells 12-15: crouching pickup with hand touching ground, airborne knockback body tilting backward, lying knocked-out horizontally on the ground, kneeling recovery getting up.
Transparent negative space everywhere outside each figure. No scenery, shadows, floor, decorative border, other characters, text, watermark, or copied LF2 character. A usable consistent sprite atlas, not a concept collage.

### bruiser

Use case: stylized-concept. Asset type: production game sprite sheet, original enemy for an LF2-inspired 2D side-scrolling beat-em-up called Little Fighter: The Sundered Coast. Generate ONE 1024 by 1024 pixel PNG with a genuinely transparent background (alpha), no checkerboard painted into the image.
Subject: Breakwater Brute, an original coastal gang enforcer. Broad stocky imposing adult, bald shaved head, thick brow, worn slate blue shoulder armor and leather chest harness over a dull brown shirt, large wrapped fists, heavy greaves and boots, salt stained muted metal. Larger torso and powerful fists but not a boss. No weapon.
Style: crisp hand-drawn 1990s arcade pixel art, restrained approximately 16-color palette, strong clean silhouettes, dark colored one-pixel contour, three-tone cel shading, visible chunky square pixels, no soft brushwork, no glow, no motion streaks, no labels or text.
Layout is crucial: exactly 4 columns by 4 rows = 16 equal 256x256 cells, with no visible grid lines. Exactly one full-body pose in each cell. All poses face RIGHT in a consistent side/three-quarter fighting view, same identity, scale, proportions and clothing throughout. Body height about 160 pixels, body centre x128 within each cell, grounded feet baseline y216. Leave at least 30 pixels padding at every cell boundary. No pose or object crosses a cell boundary. The camera and scale never change.
Read left-to-right, top-to-bottom:
ROW 1 cells 0-3: neutral fighting idle A, subtle breathing idle B, guard with forearms raised, recoil from being struck.
ROW 2 cells 4-7: four clearly successive walk cycle frames, feet alternating with sensible limb continuity, grounded feet baseline.
ROW 3 cells 8-11: a heavy slow bare-fisted haymaker wind-up, full extension impact/release, follow-through, return toward idle. Keep both hands readable. No painted attack effects.
ROW 4 cells 12-15: crouching pickup with hand touching ground, airborne knockback body tilting backward, lying knocked-out horizontally on the ground, kneeling recovery getting up.
Transparent negative space everywhere outside each figure. No scenery, shadows, floor, decorative border, other characters, text, watermark, or copied LF2 character. A usable consistent sprite atlas, not a concept collage.
