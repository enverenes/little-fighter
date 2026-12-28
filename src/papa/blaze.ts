// Fire, worked out dot by dot and kept as pictures, one after the other, never bent: `blazes` for the burning night (burning.ts), `flames` for what still burns the evening after (eaves.ts).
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

/** The colours of small flames, in flat patches, and from how much heat on each of them. */
const TONES = [['#fff0c0', .8], ['#ffc860', .62], ['#f58a2c', .43], ['#c44a1c', .27], ['#6e2418', .14]] as const;
/** The same, as long as it is his blood that burns. */
export const BLOOD = [['#ffd9c0', .84], ['#ff7a52', .66], ['#d8262c', .45], ['#8c1220', .28], ['#480c18', .14]] as const;
/** So long is one way of theirs, in ticks: tongues that lick up, tear off and go out. The last picture leads into the first. */
export const LICKS = 24;
/** Small flames of these sizes in a wind that blows them to that side (dots at their tip). */
export const flames = (sizes: readonly (readonly [w: number, h: number])[], wind: number, tones: readonly (readonly [color: string, from: number])[] = TONES): HTMLCanvasElement[][] => sizes.map(([w, h], n) => {
  const grid = (seed: number, nx: number, ny: number) => { let s = seed; const v = Array.from({ length: nx * ny }, () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }), at = (x: number, y: number) => v[((y % ny + ny) % ny) * nx + (x % nx + nx) % nx];
    return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q; }; };
  const wide = grid(71 + n * 13, 16, 4), fine = grid(977 + n * 31, 32, 8);
  return Array.from({ length: LICKS }, (_, t) => {
    const c = document.createElement('canvas'), pad = Math.abs(wind) + 4; c.width = w + pad * 2; c.height = h; const g = c.getContext('2d')!, k = t / LICKS;
    for (let y = 0; y < h; y++) for (let x = 0; x < c.width; x++) {
      const up = 1 - (y + .5) / h, sway = Math.sin(k * Math.PI * 2 + up * 5 + n) * w * .05 * up, u = (x + .5 - pad - w / 2 - wind * up ** 1.4 - sway) / (w / 2), a = wide(u * 2.4 + 8, up * -2.2 * h / w + k * -4 * -1 - up * .6), b = fine(u * 5 + 16, up * -4.6 * h / w + k * 8);
      const heat = 1.12 - up ** .85 * 1.12 - Math.max(0, up - .74) * (n > 1 ? 1.9 : 0) - Math.abs(u) ** 2.2 * (.55 + up * .9) + ((a - .5) * 1.05 + (b - .5) * .5) * (.25 + up * 1.15), low = up < .16 ? Math.max(0, 1 - (1 - up / .16) * (.12 + Math.abs(u) * 1.3)) : 1, q = tones.find(o => heat * low > o[1]); if (q) { g.fillStyle = q[0]; g.fillRect(x, y, 1, 1); }
    }
    return c;
  });
});
/** What stands behind a fire, brighter and warmer the nearer it is to it, in steps. A picture of its own that lies over that piece, so that only what is there gets the light, and no disc hangs in the air. `at`, `low`: the fire's foot in the picture, `far`: how far its light reaches. */
export const lit = (im: CanvasImageSource & { width: number; height: number }, fine: number, at: number, low: number, far: number, grain: (x: number, y: number) => number): HTMLCanvasElement => {
  const c = document.createElement('canvas'), w = far * 2; c.width = c.height = w; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(im, far - at, far - low, im.width / fine, im.height / fine); const d = g.getImageData(0, 0, w, w), p = d.data;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!p[i + 3]) continue; const r = Math.hypot(x - far, (y - far) * 1.1) / far + (grain(Math.floor(x / 3) * 1.7, Math.floor(y / 2) * 2.3) - .5) * .16, k = Math.ceil(Math.max(0, 1 - r) * 5) / 5; if (!k) { p[i + 3] = 0; continue; }
    const v = (p[i] * .5 + p[i + 1] * .35 + p[i + 2] * .15) / 255, q = k ** 1.4; p[i] = Math.min(255, p[i] * (1 + q * 1.5) + q * v * 300 + q * 9); p[i + 1] = Math.min(230, p[i + 1] * (1 + q * .8) + q * v * 120 + q * 2); p[i + 2] = Math.min(190, p[i + 2] * (1 + q * .1)); }
  g.putImageData(d, 0, 0); return c;
};
