// What a sound runs along under the shaft: the stones themselves. Each of them answers as a whole, a little sooner or later than the one beside it.
// And where some of them are missing: the edges they have left, the rock below, and the light that comes up out of it.
import { grain } from './ink';
import type { Pit } from './vein';

/** One dot of the dark is two units wide. So many of them once round the wall or the ground, and so many from the roof to the lower edge; above `FOOT` it is wall. */
export const ACROSS = 540, DOWN = 180, FOOT = 120;
/** Whatever is wider or higher than this is taken for several stones. By how many ticks the last one is late. */
const WIDE = 13, HIGH = 9, LATE = 3;
const MINE: Wall = { across: ACROSS, down: DOWN, foot: FOOT, wide: WIDE, high: HIGH, unit: 2 };
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** From each dot to the middle of its stone, in units, and how many ticks later than the sound that stone answers. */
export interface Slabs { readonly x: Int16Array; readonly y: Int16Array; readonly late: Float32Array }
/** How large a drawing of stones is, from which row on it is ground, how wide and high a stone can be, all in dots, and how many units a dot is. */
export interface Wall { across: number; down: number; foot: number; wide: number; high: number; unit: number }
/** `at(x, y)`: is there a joint? */
export function stones(at: (x: number, y: number) => boolean, { across: ACROSS, down: DOWN, foot: FOOT, wide: WIDE, high: HIGH, unit }: Wall = MINE): Slabs {
  const n = ACROSS * DOWN, id = new Int32Array(n), queue = new Int32Array(n), joint = new Uint8Array(n); for (let q = 0; q < n; q++) joint[q] = at(q % ACROSS, q / ACROSS | 0) ? 1 : 0; let last = 0;
  for (let q = 0; q < n; q++) {
    if (id[q] || joint[q]) continue; const x0 = q % ACROSS, y0 = q / ACROSS | 0, floor = y0 >= FOOT; id[q] = ++last; queue[0] = q; let end = 1;
    for (let k = 0; k < end; k++) { const p = queue[k], x = p % ACROSS, y = p / ACROSS | 0; for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (X < 0 || X >= ACROSS || Y < 0 || Y >= DOWN || Y >= FOOT !== floor || Math.hypot((X - x0) / WIDE, (Y - y0) / HIGH) + grain(X >> 1, Y >> 1) * .4 > 1.2) continue; const o = Y * ACROSS + X; if (!id[o] && !joint[o]) { id[o] = last; queue[end++] = o; } } }
  }
  // a joint belongs to the stone that is nearest
  let end = 0; for (let q = 0; q < n; q++) if (id[q]) queue[end++] = q; for (let k = 0; k < end; k++) { const p = queue[k], x = p % ACROSS, y = p / ACROSS | 0; for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (X < 0 || X >= ACROSS || Y < 0 || Y >= DOWN || Y >= FOOT !== y >= FOOT) continue; const o = Y * ACROSS + X; if (!id[o]) { id[o] = id[p]; queue[end++] = o; } } }
  const sx = new Float64Array(last + 1), sy = new Float64Array(last + 1), many = new Float64Array(last + 1); for (let q = 0; q < n; q++) { const k = id[q]; sx[k] += q % ACROSS; sy[k] += q / ACROSS | 0; many[k]++; }
  const x = new Int16Array(n), y = new Int16Array(n), late = new Float32Array(n); for (let q = 0; q < n; q++) { const k = id[q]; x[q] = Math.round((sx[k] / many[k] - q % ACROSS) * unit); y[q] = Math.round((sy[k] / many[k] - (q / ACROSS | 0)) * unit); late[q] = grain(k, 5) ** 2 * LATE; } return { x, y, late };
}
/** The stones as they are drawn. */
export function slabs(lines: CanvasImageSource): Slabs { const c = sheet(ACROSS * 2, DOWN * 2), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(lines, 0, 0); const s = g.getImageData(0, 0, ACROSS * 2, DOWN * 2).data, on = (x: number, y: number) => { const i = (y * ACROSS * 2 + x) * 4; return s[i + 3] > 127 && s[i] > 60; }; return stones((x, y) => on(x * 2, y * 2) || on(x * 2 + 1, y * 2) || on(x * 2, y * 2 + 1) || on(x * 2 + 1, y * 2 + 1)); }

/* ---------- where they are missing ---------- */
/** How wide and how deep one of the stones around a hole is, how much flatter the rock below is broken, how thick they are, and how far around it one sees that they have been moved. */
const STONE = [15, 9] as const, FLAT = [.62, 1.5] as const, THICK = 5, ROUND = 9, SIDE = 30, ABOVE = 16;
/** A hole. `x`, `z`: where its picture begins; `low`: in every column the first row in front of it. `black`: where nothing is; `edge`: what is left of the stones; `deep`: the rock below, in the light from down there. */
export interface Gap { readonly x: number; readonly z: number; readonly low: Int16Array; readonly black: HTMLCanvasElement; readonly edge: HTMLCanvasElement; readonly deep: HTMLCanvasElement }
/** Which stone a point of the ground belongs to: seen from where he stands they are flat. */
function near(x: number, z: number) { let best = 1e9, sx = 0, sz = 0; const i0 = Math.floor(x / STONE[0]), j0 = Math.floor(z / STONE[1]); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const X = (i + .5 + (grain(i, j) - .5) * .9) * STONE[0], Z = (j + .5 + (grain(j, i + 40) - .5) * .8) * STONE[1], d = (X - x) ** 2 + ((Z - z) * 1.6) ** 2; if (d < best) { best = d; sx = X; sz = Z; } } return [sx, sz] as const; }
/** Which rows and columns of a hole are open. */
export function open(p: Pit) { const w = p.half * 2 + SIDE * 2, h = p.z1 - p.z0 + ABOVE + 18, at = new Uint8Array(w * h), of = new Float32Array(w * h); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const [sx, sz] = near(p.x - p.half - SIDE + x + .5, p.z0 - ABOVE + z + .5); at[z * w + x] = Math.abs(sx - p.x) < p.half - 1 && sz > p.z0 + 1 && sz < p.z1 - 1 ? 1 : 0; of[z * w + x] = sx * 7 + sz; } return { w, h, at, of }; }
const RIM = '#d8f4f6', COLD = '#8fd6e2', DULL = '#5d7f8c', FAINT = '#28495a', FACE = '#142630';
/** From the slab down to where the light is. */
const DEPTH = ['#1c3038', '#33201c', '#5e2a14', '#a8481c', '#ff9a44', '#ffce7a'], HEAT = ['', '', '', '#0c0403', '#1d0905', '#3a1407'];
export function gap(p: Pit): Gap {
  const { w, h, at, of } = open(p), x = p.x - p.half - SIDE, z = p.z0 - ABOVE, low = new Int16Array(w).fill(-1), black = sheet(w, h), edge = sheet(w, h), deep = sheet(w, h), k = black.getContext('2d')!, e = edge.getContext('2d')!, d = deep.getContext('2d')!;
  const on = (X: number, Z: number) => X >= 0 && Z >= 0 && X < w && Z < h && at[Z * w + X] === 1, dot = (g: CanvasRenderingContext2D, X: number, Z: number, tone: string) => { g.fillStyle = tone; g.fillRect(X, Z, 1, 1); };
  for (let X = 0; X < w; X++) {
    let down = 0, tall = 0; for (let Z = 0; Z < h; Z++) if (on(X, Z)) { low[X] = Z + 1; tall++; }
    for (let Z = 0; Z < h; Z++) {
      const q = Z * w + X, n = grain(x + X, z + Z); if (on(X, Z)) {
        dot(k, X, Z, down < THICK ? FACE : '#010203'); const joint = X > 0 && Z >= down && of[(Z - down) * w + X] !== of[(Z - down) * w + X - 1];
        if (down < THICK) { if (down === THICK - 1 ? n > .3 : joint || n > .93) dot(e, X, Z, FAINT); }
        else { // broken rock: every piece in one tone, the edges that look down catch what comes from there
          const [sx, sz] = near((x + X) * FLAT[0], (z + Z) * FLAT[1]), own = grain(sx, sz), f = Math.max(0, (down - THICK + sz / FLAT[1] - z - Z) / Math.max(12, tall - THICK)), tone = Math.min(5, Math.floor(f ** 1.5 * 5.4 + own * 1.1)), same = (i: number, j: number) => { const o = near((x + X + i) * FLAT[0], (z + Z + j) * FLAT[1]); return o[0] === sx && o[1] === sz; };
          if (HEAT[tone]) dot(d, X, Z, HEAT[tone]); if (own > .3 && !same(0, 1)) dot(d, X, Z, DEPTH[tone]); else if (own > .62 && tone && !same(1, 0)) dot(d, X, Z, DEPTH[tone - 1]);
        } down++; continue;
      }
      down = 0; const below = on(X, Z + 1), above = on(X, Z - 1), beside = on(X - 1, Z) || on(X + 1, Z); if (below) dot(e, X, Z, n > .12 ? RIM : COLD); else if (beside) dot(e, X, Z, n > .2 ? COLD : DULL); else if (above) { dot(e, X, Z, n > .3 ? COLD : DULL); if (n > .24) dot(d, X, Z, n > .7 ? '#ff9a44' : '#a8481c'); }
      else { let far = 99; for (let j = -ROUND; j <= ROUND; j += 3) for (let i = -ROUND; i <= ROUND; i += 3) if (on(X + i, Z + j)) far = Math.min(far, Math.hypot(i, j * 1.5)); if (far < ROUND + n * 4 && (X > 0 && of[q] !== of[q - 1] || Z > 0 && of[q] !== of[q - w])) dot(e, X, Z, far < 5 ? COLD : n > .5 ? DULL : FAINT); }
    }
  }
  return { x, z, low, black, edge, deep };
}
