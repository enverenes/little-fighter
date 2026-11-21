# Kade unarmed animation pack

Generated first art pass, integrated in `src/kade-sprites.ts`.

- `base.png`: six columns × four rows, idle/run/punch/kick.
- `specials.png`: six columns × four rows, Falcon Dive/Hundred Fangs/Low Sweep/utility poses.
- Each source cell is 256 × 256. Runtime frames are 112 × 88, with a foot origin at (43,80). Extended sweep and lying poses use wider crops.
- Attack poses follow gameplay anticipation, contact and recovery timing. Punches use alternating arms and a final uppercut. Kade's contact reach is reduced to match unarmed attacks.
- Original base prompt is in `artwork/spritesheets/README.md`.

## Companion generation prompt

Create a matching companion spritesheet for this Kade unarmed brawler reference. Reference image is for character design, pixel style, scale, and grid only. NEW POSES. Exactly 1536x1024 PNG, transparent alpha background, strict 6 columns x 4 rows of 256x256 cells. Same tan adult fighter, short spiky dark hair, olive sleeveless vest, cream wrist wraps, charcoal pants, brown boots, NO sword or weapons. Same pixel-art contour and shading. Exactly one full body sprite inside each cell; safe margins; no clipping or effects or letters or grid. All face RIGHT. Character scale identical across cells and to reference: standing body about 220 pixels tall on the 256 cell, grounded feet y=240 within cell and pelvis x=128. ROW1 SIX FRAMES Falcon Dive: crouch takeoff, rising tucked jump, forward knee chamber, airborne extended diagonal down-right kicking leg, landing crouch, standing guard. ROW2 SIX FRAMES Hundred Fangs: guarded anticipation, short left jab, retract into opposite shoulder rotation, fully extended right straight punch, powerful upward uppercut with bent knees, return guard. ROW3 SIX FRAMES Low Sweep: guard, lower crouch, coil torso, deep crouched fully extended low right sweeping leg at ankle height, retract leg into crouch, rise back to guard. ROW4 SIX UTILITY FRAMES, each independent: 1 standing strong forearm guard covering face; 2 compact jumping tucked knees; 3 hurt recoil leaning back with hands open; 4 knocked down horizontal body lying on back feet pointing right; 5 kneeling getting up; 6 triumphant raised fist. Keep every pose unarmed. Genuinely transparent background; all pixels outside character alpha=0, no colored haze. Crisp consistent pixel art. This is a game animation asset, not a poster.
