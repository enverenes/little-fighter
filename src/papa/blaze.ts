// Fire, worked out dot by dot and kept as pictures, one after the other, never bent: src/papa/burning.ts, src/papa/eaves.ts.
/** From the hottest to what is only smoke, and how much of it one sees. */
const HEAT = [[255, 238, 176], [255, 196, 88], [250, 142, 34], [214, 82, 16], [150, 38, 12], [84, 16, 12], [40, 10, 14]] as const, THIN = [255, 255, 245, 225, 180, 110, 60];
/** Pictures of a fire, and how long each one stays. */
export const FRAMES = 30, HOLD = 4;
/** Fires of these sizes, each as a row of pictures that ends where it began. */
export const blazes = (sizes: readonly (readonly [w: number, h: number])[], thin: readonly number[] = THIN): HTMLCanvasElement[][] => sizes.map(([w, h], n) => {
  const heat = new Float32Array(w * h), kept: Float32Array[] = [], tail = 8; let seed = 91 + n * 57; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let t = 0; t < 90 + (FRAMES + tail) * 2; t++) {
    for (let x = 0; x < w; x++) { const u = x / w * 2 - 1, edge = Math.max(0, 1 - u * u * u * u), gust = .72 + .4 * Math.sin(t * .11 + x * .13 + n) * Math.sin(t * .053 + x * .047); heat[(h - 1) * w + x] = edge * gust * (.72 + rand() * .5); }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) { const from = Math.max(0, Math.min(w - 1, x + Math.floor(rand() * 3) - 1 - (rand() < .07 ? 1 : 0))), below = heat[(y + 1) * w + from], side = heat[(y + 1) * w + Math.max(0, x - 1)]; heat[y * w + x] = Math.max(0, below * .82 + side * .18 - rand() * 1.9 / h); }
    if (t >= 90 && t % 2) kept.push(heat.slice());
  }
  return Array.from({ length: FRAMES }, (_, i) => {
    const c = document.createElement('canvas'), hot = HEAT; c.width = w; c.height = h; const g = c.getContext('2d')!, d = g.createImageData(w, h), a = kept[i], b = i >= FRAMES - tail ? null : i < tail ? kept[FRAMES + i] : null, k = b ? 1 - (i + 1) / (tail + 1) : 0;
    for (let p = 0; p < w * h; p++) { const v = b ? a[p] * (1 - k) + b[p] * k : a[p], s: number = v > .84 ? 0 : v > .68 ? 1 : v > .52 ? 2 : v > .38 ? 3 : v > .27 ? 4 : v > .18 ? 5 : v > .12 ? 6 : -1; if (s < 0) continue; const low = Math.floor(p / w) / h, soft = low > .74 ? Math.max(0, 1 - (low - .74) / .24) : 1; d.data.set([...hot[s], thin[s] * soft], p * 4); }
    g.putImageData(d, 0, 0); return c;
  });
});
