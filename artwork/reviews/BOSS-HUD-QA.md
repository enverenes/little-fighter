# Boss and HUD revision verification

Verified 2 October 2026.

- `npm run check`: passed, client and authoritative server TypeScript.
- `npm test`: 139 passed, zero failures. Added checks cover distinct boss/player ultimate identities, wind-up safety, marked geometry, dodge routes, allies, death cancellation, resource spending, AI casts on every difficulty, cooldowns and shipped audio.
- `npm run build`: passed.
- Browser progression harness: all six hero practice sessions, twenty endless waves followed by wave 21, full fifteen-encounter campaign, fifteen relics, named bosses in campaign order, completion, defeat/restart and separate endless mode passed.
- Desktop layouts inspected at 1280 × 720 and 900 × 600. Touch layouts inspected at 844 × 390 and 568 × 320. Measured HUD rectangles have no overlaps at the compact touch/story and desktop/story sizes. Compact practice item selection and milk drop work.
- Live Morrow fight recorded four AI ultimate casts. Browser media reported ready state 4 and no decode errors for arrival voice, ultimate voice and release sound; no browser errors or warnings were logged.

Screenshots: `boss-morrow-hud.png`, `boss-nacre-hud.png`, `boss-touch-hud.png`, `boss-veyra-hud.png`. The Veyra screenshot reflects the final desktop layout. The interactive local review is `/boss-review.html`; it preserves the saved campaign checkpoint and supplies live fights, wind-up/impact inspection and audio previews.

Audio provenance and licensing are recorded in `CREDITS.md`, `public/audio/performed/sources.json` and `public/audio/sfx/boss-sources.json`. Regeneration recipe: `tools/boss-audio.py`.
