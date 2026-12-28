// The light of those who search: it lies on the stones themselves, one after the other, and whatever stands in it throws a shadow. In that shadow the two of them crouch.
// Red runs out from the lantern along the ground while somebody begins to see them. The rules are in night.ts.
import { grain } from './ink';
import { LIGHT, type Cover, type Shape } from './night';
import { stones, type Slabs } from './slabs';
import { STREET } from './world';

/** One round of the ground, in units. How large its stones are at most. */
const ROUND = 1080, STONE = { wide: 13, high: 8, unit: 1 } as const;
/** From a joint that is hardly lit to a wet edge right under the lantern: as long as they only search, and once they have seen somebody. */
const CALM = ['#070b0f', '#0c161b', '#122329', '#1b3539', '#28494b', '#3d6764', '#64918a', '#9bc2b5', '#dbf1e2'], SEEN = ['#120404', '#240907', '#3a0e09', '#5a160e', '#842513', '#b0401d', '#dc6a2e', '#f3a04e', '#ffdc94'];
/** Where one tone of the ground ends and the next begins. */
const TONES = [10, 15, 21, 28, 40, 60];
/** How far to either side something shades the ground that one can crouch in front of. */
const HALF: Readonly<Record<Shape, number>> = { boat: 60, cart: 54, kegs: 53, rack: 62, chest: 52, wall: 58 };
/** The lantern hangs so far ahead of whoever carries it. */
const AHEAD = 21;
export interface Lamp { x: number; z: number; face: number; /** How sure they are, 0 to 1. */ sure: number; dim: boolean }

/** How brightly it falls on a point of the ground, 0 to 3: `u` ahead of whoever carries it, `v` to the side. */
export function falls(u: number, v: number, rough = 0) { if (u < -LIGHT.back || u > LIGHT.long) return 0; const wide = u < 108 ? 15 + 27 * Math.sqrt((u + LIGHT.back) / 120) : 42 * Math.sqrt(1 - ((u - 108) / 61) ** 2); if (Math.abs(v) > wide) return 0; const d = Math.hypot(u - AHEAD - 8, v * 2) + rough * 14; return d < 40 ? 3 : d < 92 ? 2 : 1; }
/** Does something large stand between a lantern and that point? */
export const shaded = (lx: number, lz: number, x: number, z: number, covers: readonly Cover[]) => covers.some(q => { const t = (q.z - lz) / (z - lz); return t > 0 && t < 1 && Math.abs(lx + (x - lx) * t - q.x) < HALF[q.shape]; });
const abgr = (c: string) => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0;
const COLD = CALM.map(abgr), HOT = SEEN.map(abgr);

export class Search {
  private map: { tone: Uint8Array; at: Slabs; h: number } | null = null; private c: HTMLCanvasElement | null = null; private d: ImageData | null = null; private best = new Uint8Array(0);
  /** The ground dot by dot: how bright each one is, and which stone it belongs to. */
  private read(floor: CanvasImageSource, h: number) {
    const c = document.createElement('canvas'); c.width = ROUND * 2; c.height = h * 2; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(floor, 0, 0); const s = g.getImageData(0, 0, ROUND * 2, h * 2).data, tone = new Uint8Array(ROUND * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < ROUND; x++) { const i = (y * ROUND * 4 + x * 2) * 4, l = s[i] * .3 + s[i + 1] * .59 + s[i + 2] * .11; tone[y * ROUND + x] = TONES.filter(t => l >= t).length; } return { tone, h, at: stones((x, y) => tone[y * ROUND + x] < 2, { across: ROUND, down: h, foot: 0, ...STONE }) };
  }
  /** `line`: where the ground begins in the picture, `cam`: what is at its left edge. */
  paint(to: CanvasRenderingContext2D, floor: CanvasImageSource, line: number, cam: number, W: number, H: number, lamps: readonly Lamp[], covers: readonly Cover[]) {
    if (!lamps.length) return; const h = H - line, m = this.map ??= this.read(floor, h), w = W + 1, left = Math.floor(cam); if (!this.c) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.best = new Uint8Array(w * h); }
    const g = this.c.getContext('2d')!, d = this.d ??= g.createImageData(w, h), out = new Uint32Array(d.data.buffer); out.fill(0); this.best.fill(0);
    for (const l of lamps) {
      const a = l.x - LIGHT.back - 26, b = l.x + LIGHT.long + 26, x0 = Math.max(0, Math.floor(l.face > 0 ? a : 2 * l.x - b) - left), x1 = Math.min(w, Math.ceil(l.face > 0 ? b : 2 * l.x - a) - left), lx = l.x + l.face * AHEAD, own = covers.filter(q => Math.abs(q.x - l.x) < 260);
      for (let y = 0, z = line - STREET.top; y < h; y++, z++) { if (Math.abs(z - l.z) > 72) continue; for (let x = x0; x < x1; x++) { const q = y * ROUND + ((left + x) % ROUND + ROUND) % ROUND, X = left + x + m.at.x[q], Z = z + m.at.y[q], u = (X - l.x) * l.face, k = Math.min(l.dim ? 1 : 3, falls(u, Z - l.z - 8, grain(X, Z))), p = y * w + x; if (k <= this.best[p] || shaded(lx, l.z, X, Z, own)) continue; this.best[p] = k; out[p] = (u < l.sure * LIGHT.long ? HOT : COLD)[m.tone[q] + k - 1]; } }
    }
    g.putImageData(d, 0, 0); to.imageSmoothingEnabled = false; to.drawImage(this.c, Math.round((left - cam) * 2) / 2, line);
  }
}
