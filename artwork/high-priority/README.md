# High-priority pixel art pass

Created with the built-in `image_gen.imagegen` tool. Identity references and original generated PNGs remain available; `prompts.json` records the prompts. Runtime uses imported native-grid PNGs with binary alpha, fixed feet origins and character palettes.

Implemented:

- Isana: harpoon ready, thrust, sweep, overhead/air strikes, planting, cast, empty-handed line hold, hauling, return and ultimate poses. Existing locomotion carries her harpoon separately.
- Six heroes and four playable bosses: dedicated grab, knee strike, lift/release, caught, pickup, light item carry/swing/throw, overhead heavy carry/throw, and raise/sip/lower drink poses. Per-frame hand sockets follow the actual artwork. Recovery stays empty-handed after an item leaves the fighter.
- Sora: flowing open water prison, foam whirlpool floor, rising/settling splash burst, and jade projectile.
- Cinder, Veyra and Nacre: animated fireball, faceted glass shard and shaded pearl projectile. Nacre's regular eruption now has branching coral, shell bases and breaking fragments.

Assets: `public/sprites/interactions/*.png`, `public/sprites/isana/harpoon.png`, `public/fx/high-priority/{water,enemy}.png`. Each native atlas has JSON frame bounds and origins. `tools/import-pixel-atlas.py` imports from the retained source sheets; measured row gaps handle nonuniform generated layouts. Isana's two authored air poses also supply her airborne utility keys.

Validation: 432 atlas entries checked for nonempty pixels, binary alpha, exact metadata bounds and intact canvas edges. `npm run check`, all 150 tests, and `npm run build` passed. Browser review loaded all ten interaction sheets without errors and checked drinking, overhead carrying, mirrored item walking, grab strike impact, Isana's harpoon, and the new effects through the actual game renderer.

Interactive review: http://127.0.0.1:5173/high-priority-review.html. Screenshot: `grab-and-effects.png`.

The audit's Medium and Low findings are outside this High-priority pass: further roll/body motion, broader story enemy pose coverage, boss ultimate effects, wind/dart/Undertow effects, and environment/UI polish remain.
