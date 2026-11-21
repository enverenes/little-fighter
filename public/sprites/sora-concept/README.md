# Sora — low-resolution character design

Original unarmed fighter: teal tunic, short red scarf, ochre hand wraps. Four concept poses: idle, guard, straight punch, palm projectile.

Reference measurements from the actual first idle frames (alpha > 128):

| Character | Visible bounds | Opaque pixels | RGB colors |
| --- | --- | --- | --- |
| Ronin | 37 × 52 | 973 | 22 |
| Kaito | 33 × 56 | 615 | 19 |

The surrounding 200 × 200 PNG canvas is padding, not the character's native resolution. Matching display height alone is insufficient: pixel clusters, palette and silhouette must also match.

`design.png` is an enlarged AI-generated concept, not a production-ready, grid-verified animation atlas. Its intended production target is approximately 34 × 56 native pixels and 20 colors. Before integration, author and validate the native-resolution frames against these measurements. The playable Sora version is now in ../sora/ and is imported through src/sora-sprites.ts; no existing roster character is replaced.

Generated using the built-in image-generation tool with Ronin and Kaito's idle frames as style references. The exact prompt is in PROMPT.md.
