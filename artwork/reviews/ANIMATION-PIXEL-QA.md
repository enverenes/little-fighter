# Character animation pixel review

Reviewed the final runtime registry: 15 character IDs (including campaign enemies), 936 animation entries and 1,159 unique loaded frames. No empty frames or invalid frame bounds/origins were found.

Fixed in the importers:

- Kade: neighboring kick trails and body fragments in motion/attack/recovery crops. Isolate each connected body and its smear before measuring its bounds, and again after resizing. Shared row floor references preserve run bounce and airborne lift. The jump now starts with the existing crouch frame.
- Sora: one detached pixel in the punch impact cell (10), shared by multiple attacks.
- Isana: neighboring spear tips in harpoon atlas cells 3, 5, 9 and 11, plus the single stray pixel in recovery cell 7. Recalculate cleaned bounds while retaining authored origins.

Cleanup is restricted to the measured frames and the connected Kade motion masters. Detached energy effects, particles, braid details and held items in other sheets are preserved.

Validation: `npm test` (166 passing tests), `npm run check`, `npm run build`; browser audit and visual review of the affected sequences.

Open `/animation-review.html` on the Vite development server for playback, stepping, contact sheets and the complete pixel audit. The page waits for every roster pack before reporting its results.
