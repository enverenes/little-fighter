# Built-in image-generation prompts

Create production animation sprite sheet for SORA using attached concept as identity reference. Original adult female unarmed martial artist with tiny topknot, short red scarf, teal sleeveless tunic, navy pants, ochre wraps, dark boots. Match very simple retro sprites about 34x56 native pixels tall, 20 colors, flat pixel clusters, not detailed illustration. TRANSPARENT background. Exactly 6 columns x 4 rows = 24 cells evenly spaced on 1536x1024 canvas. Each cell 256x256. Same body proportions and scale EVERY frame, standing height 196 output pixels, grounded feet at cell y230, body center x112, attacks extend right. Face RIGHT throughout. NO text, labels, borders, shadows under feet, detached effects or extra characters. No art crosses cell boundary. Hard pixels, no antialiasing or gradients.
Row1 six idle/run poses: idle relaxed guard, idle breathing guard, run left leg forward, run passing legs, run right leg forward, run passing opposite.
Row2 six punch combo poses: fist windup, torso coil, straight punch EXTENDED with short ochre arc, punch followthrough, rising palm uppercut with simple teal crescent, return guard.
Row3 six energy-palm casting poses: guarded gather, both palms charging near waist, drawn back palm with small teal light, thrust forward palm releasing energy with short attached teal streak (NO detached orb), followthrough, recovered guard.
Row4 six utility poses: low crouch, airborne tucked knees, hurt recoil, fallen lying horizontal, kneeling getup, victory raised fist.
Simple consistent chunky pixel art like small side-view game sprites. All body art fully contained. Built-in motion arcs in active attack frames only.

Correction 1: remove the backdrop and ambient glow, preserve all poses, output transparent alpha. The result retained its backdrop and was not imported.

Correction 2: replace the backdrop with flat #ff00ff for chroma-key import, including gaps between limbs; preserve all 24 poses and solid attack arcs, remove shadows and glow. This final sheet is atlas.png. The game importer removes the key, samples to a 56-pixel idle height and maps opaque pixels to a fixed 20-color palette.
