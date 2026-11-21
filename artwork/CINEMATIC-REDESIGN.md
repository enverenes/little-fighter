# KESSAI cinematic presentation

Implemented November 1, 2026. Existing fighters, timings, arena IDs, saved progress and network protocol are preserved.

## Visual system

`src/arcade-theme.css` owns visual tokens and component surfaces; `src/mobile-lobby.css` owns responsive composition and touch geometry. The obsolete clean-ui and clean-hud layers were removed. Midnight navy, slate and ivory underpin the scene. Ember identifies primary actions, muted teal marks selections, gold marks ultimate readiness. Circular actions and rounded ability tiles have no clipped corners. Ability SVGs are authored in `src/ability-icons.ts` and use real move metadata; labels and energy availability retain combat semantics.

## Arena assets

Built-in imagegen was used for the four versioned assets in `public/arenas/*-cinematic-v1.png`. The previous arena assets remain available as source history. Production briefs:

- Harbor: blue-hour coastal town, layered rooftops, distant ships and mountains, warm lanterns and reflective water, muted slate quay.
- Saltworks: misty sage/blue-gray industrial coast, weathered pumps and salt beds, restrained pale highlights and subdued warm windows.
- Foundry: charcoal coastal industrial architecture, smoky distant layers, localized amber furnace light and cool quiet foreground.
- Tidegate: moonlit indigo sea, ruined shrine, storm clouds, silver reflections and restrained crimson architecture.

Shared constraints: panoramic 3:1 composition sampled to an 800×270 logical grid, rendered at 1600×540 world scale; top 60% scenic depth, lower 40% uninterrupted quiet flat floor. Crisp pixel clusters, no characters/UI/text, no bright ground glare or foreground blockers. `arena-registry.ts` supplies the same artwork for menu, battle, picker and story scenes, plus cached pixel fallbacks. Story acts retain harbor/saltworks/foundry/tidegate/tidegate mapping. Loads resolve to a fallback on error or after six seconds.

## Generated portraits

Built-in imagegen produced two atlases, retained under `artwork/portraits/`. `tools/import-cinematic-portraits.mjs` extracts equal cells and samples them with nearest-neighbor into versioned 256px PNGs in `public/portraits/`. Runtime/source portrait paths use the same set. Anonymous enemy portraits retain actual sprite-derived faces with a matching navy background. Animation sheets were not edited.

### Hero atlas prompt

Create a production pixel-art portrait atlas for KESSAI fighting game. EXACT six equal square cells in a tight 3-column by 2-row grid, no gaps, no margins, no outlines around cells, no text. Overall landscape 3:2 ratio. Five input portraits reference Ronin, Kaito, Kade, Sora, Isana. Top row: Ronin (tied dark hair, cheek scar, burgundy samurai from reference1), Kaito (spiky dark blue hair, cobalt jacket reference2), Bastion (mature gray short swept hair, broad scarred face, stern gray eyes, heavy steel blue-gray armor with brass details). Bottom row: Kade (tan, spiky dark hair, olive sleeveless vest reference3), Sora (dark blue topknot, red scarf, teal clothing reference4), Isana (brown skin, silver-white braided hair, purple clothes with fur collar reference5). Preserve faces and costume identities. EACH cell head and shoulders closeup with whole top of hair visible, face centered, identical scale, three-quarter facing slightly right. Rich handcrafted 96x96 logical-pixel style per portrait, enlarged nearest neighbor. Crisp deliberate pixel clusters, no painted texture, no antialiasing or smooth gradients. Limited warm skin and cool slate palette, subtle warm light upper left, cooler shadow right. All six have the same plain deep midnight navy background. Expressive polished late-90s arcade portraits, readable eyes, excellent silhouettes. This is game asset sheet, NOT UI. No typography, no border, no watermark.

### Boss atlas prompt

Production pixel-art portrait atlas for KESSAI. EXACT four equal square cells, tight 2-column 2-row grid, no gaps or margins, no text or borders. Four reference portraits in order: TOP LEFT Morrow the Warden (mature square face, short gray hair, gray beard, weathered teal and brass heavy armor); TOP RIGHT Veyra Glasswitch (brown skin, silver-white braided ponytail, teal robe and ivory scarf, angular bronze earrings); BOTTOM LEFT Nacre Regent (fully enclosed gold helmet with thin turquoise visor, ivory/gold plate and coral on shoulder); BOTTOM RIGHT Sevrin (stern adult male, black hair with a prominent silver streak, ivory naval coat and teal collar). Preserve each specific face, hair, costume and color identity exactly from references. EACH square head and shoulders, face centered, same crop and scale, three-quarter slightly right. Style matches a polished cinematic pixel fighting game: handcrafted 96x96 logical pixel portrait enlarged nearest-neighbor, crisp clusters, 32-color limited palette per portrait, warm light from upper left and cool slate shadow. All four plain midnight navy background. NO painted texture, NO soft gradients, NO smooth antialiasing, NO text/watermark. Strong expressive eyes and readable silhouettes suitable for small HUD portraits.

## Verification

`node tools/cinematic-review.mjs` captures responsive menus, selection, gameplay across all four arenas at three camera positions, control states, pause/settings/results, story dialogue and art-load failures. It checks mode reachability, touch sizes, overlapping controls and HUD/objective separation. `KESSAI_REVIEW_DIR=artwork/reviews/cinematic/performance node tools/phone-smoke.mjs` records throttled moving-game performance without replacing the original before screenshots. `npm run check`, `npm test`, `npm run art:bake`, and `npm run build` validate integration and the existing 24MB decoded fighter-art ceiling.

Final results: type checks and production build passed; all 234 automated tests and 63 browser checks passed. The browser review produced 60 captures with no runtime errors. Screens include desktop, tablet, 844×390, 667×375 and portrait layouts. All four arenas were checked at left, center and right camera positions and with failed image loads. The moving-game phone benchmark at 4× CPU throttling measured 1.2ms median and 2.3ms p95 draw time (previously 1.8ms and 3.6ms). The rebaked fighter atlas uses 17,192,956 decoded bytes, within the unchanged 24MB budget.

Open `artwork/reviews/cinematic/index.html` for the visual review. It includes preserved before/after title and combat captures, plus the final selection, all arenas, supporting screens and control states. Before captures were not available for every screen; those are presented as final captures only. Reward, route and camp screenshots use seeded review states.
