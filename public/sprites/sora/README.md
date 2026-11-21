# Sora — pixel redraw v2

The active artwork is `atlas-pixel-v2.png`. It replaces the earlier smooth cartoon design with a leaner silhouette, smaller facial features, angular flat color clusters and connected stepped motion streaks. The game imports it onto a 16-color native grid. Measured idle: **30 × 56 pixels, 889 opaque pixels, 16 colors**. Ronin is 37 × 52; Kaito is 33 × 56.

The active portrait is `public/portraits/sora-pixel-v2.png`, a newly generated chunky pixel portrait replacing the painted anime portrait. All selection and HUD surfaces share it. The prior artwork files are retained but are no longer loaded.

Both assets were generated with the built-in image-generation tool. Exact prompts are in `PIXEL-REDRAW-PROMPTS.md`. The atlas used only Ronin and Kaito idle sprites as visual references; it was not an edit of the old Sora artwork. These are AI-generated assets, not manually pixel-painted originals.

The atlas has 24 poses: idle, running, punching, uppercut, energy casting, crouch, jump, hurt, lying, getup and victory. Connected effects are baked into the attack frames. Uppercuts recover directly to guard rather than borrowing the horizontal punch follow-through.

Three skills: Flowing Palm, Rising Tide, Jade Pulse. Ultimate: Thousand Tides. Gameplay and resource costs remain unchanged.

Preview `/sprite-review.html` uses the actual game importer to compare native frames, measurements and animation poses against the existing fighters.
