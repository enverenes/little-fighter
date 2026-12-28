// Fire, kept as pictures, one after the other, never bent: `blazes` for the burning night (burning.ts), worked out dot by dot, and `flames` for every other fire that stands somewhere, drawn.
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

/** The colours of a flame that has been painted, from its heart to where it goes out. */
const FIRE = ['#fff3d0', '#ffc868', '#f58a2c', '#d8462a', '#8c1a1c'] as const;
/** The same, as long as it is his blood that burns. */
export const BLOOD = ['#ffe2cf', '#ff8a5e', '#e0332c', '#9c1522', '#520c1a'] as const;
/** For how many ticks one sees each of its pictures. */
export const LICK = 3;
type Box = readonly [x: number, y: number, w: number, h: number, ax: number, ay: number];
/** Fires as they are drawn on the sheet of whatever bursts: tongues that lick up, tear off and go out, a long row of pictures for each of the names, and the last leads into the first. Each picture stands with its foot in the middle of its lower edge. */
export const flames = ({ img: { fx: sheet }, frames: { fx } }: { img: Record<string, CanvasImageSource>; frames: { fx: Record<string, readonly number[]> } }, names: readonly string[], tones: readonly string[] = FIRE): HTMLCanvasElement[][] => names.map(name => {
  const l: Box[] = []; for (let b; (b = fx[`${name}.${l.length}`] as unknown as Box | undefined);) l.push(b); const wide = Math.max(...l.map(b => Math.max(b[4], b[2] - b[4]))), high = Math.max(...l.map(b => b[5])), of = tones.map(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)));
  return l.map(b => {
    const c = document.createElement('canvas'); c.width = wide * 2; c.height = high; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(sheet, b[0], b[1], b[2], b[3], wide - b[4], high - b[5], b[2], b[3]); const d = g.getImageData(0, 0, c.width, high), p = d.data;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3]) p.set(of[Math.max(0, Math.min(4, 5 - Math.round(p[i] / 50)))], i); g.putImageData(d, 0, 0); return c;
  });
});
/** The picture of a fire that one sees now. */
export const licks = (fire: readonly HTMLCanvasElement[], time: number) => fire[Math.floor(time / LICK) % fire.length];
/** What stands behind a fire, brighter and warmer the nearer it is to it, in steps. A picture of its own that lies over that piece, so that only what is there gets the light, and no disc hangs in the air. `at`, `low`: the fire's foot in the picture, `far`: how far its light reaches. */
export const lit = (im: CanvasImageSource & { width: number; height: number }, fine: number, at: number, low: number, far: number, grain: (x: number, y: number) => number): HTMLCanvasElement => {
  const c = document.createElement('canvas'), w = far * 2; c.width = c.height = w; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(im, far - at, far - low, im.width / fine, im.height / fine); const d = g.getImageData(0, 0, w, w), p = d.data;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!p[i + 3]) continue; const r = Math.hypot(x - far, (y - far) * 1.1) / far + (grain(Math.floor(x / 3) * 1.7, Math.floor(y / 2) * 2.3) - .5) * .16, k = Math.ceil(Math.max(0, 1 - r) * 5) / 5; if (!k) { p[i + 3] = 0; continue; }
    const v = (p[i] * .5 + p[i + 1] * .35 + p[i + 2] * .15) / 255, q = k ** 1.4; p[i] = Math.min(255, p[i] * (1 + q * 1.5) + q * v * 300 + q * 9); p[i + 1] = Math.min(230, p[i + 1] * (1 + q * .8) + q * v * 120 + q * 2); p[i + 2] = Math.min(190, p[i + 2] * (1 + q * .1)); }
  g.putImageData(d, 0, 0); return c;
};
