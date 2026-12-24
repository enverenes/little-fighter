// Whatever bursts, splashes, strikes or cries out: drawn by hand in six pictures each, kept in the sheet as five numbers and coloured by the place.
// A picture is held for a few ticks and stands on whole pixels. It is never turned, stretched or faded: when it is over it has fallen to pieces.
import { FINE, TONES, type Tone } from './ink';

/** A sword in flesh, blood, steel on steel, a heavy blow. On the ground: dust, water, lightning, iron, a step. Then fire, a cry, a spark that jumps, a ring on the water, steel that catches the light, and lightning from the sky. */
export type Flare = 'hit' | 'blood' | 'clash' | 'crush' | 'land' | 'crown' | 'shock' | 'melt' | 'dust' | 'flame' | 'howl' | 'spark' | 'ripple' | 'glint' | 'bolt';
/** For how many ticks each picture is seen. */
const HOLD: Record<Flare, readonly number[]> = {
  hit: [2, 2, 3, 3, 3, 3], blood: [2, 2, 3, 4, 4, 5], clash: [2, 2, 3, 3, 3, 3], crush: [2, 3, 3, 3, 4, 4], land: [2, 3, 3, 4, 4, 5], crown: [2, 3, 3, 4, 4, 5], shock: [2, 2, 3, 3, 3, 4], melt: [2, 3, 3, 4, 4, 5],
  dust: [3, 3, 4, 4, 5, 5], flame: [5, 5, 5, 5, 5, 5], howl: [2, 3, 3, 4, 4, 4], spark: [2, 2, 2, 2, 3, 3], ripple: [4, 4, 6, 7, 7, 6], glint: [2, 2, 4, 2, 2, 3], bolt: [2, 2, 3, 4],
};
/** How large it is seen: a small one and its finer drawing, both in the pixels of those who fight, and the same with its pixels doubled, for whatever is larger than a man. The largest is three of these beside each other. */
export type Size = 1 | 2 | 3 | 4;
const TIMES = [0, 1, 1, 2, 2];
/** Those that lie on the ground, behind whoever stands there. */
const LOW: ReadonlySet<Flare> = new Set(['land', 'dust', 'ripple']);

interface Seen { name: Flare; x: number; y: number; size: Size; tone: Tone; face: 1 | -1; flip: boolean; age: number; from: number; back: boolean }
type Box = readonly [x: number, y: number, w: number, h: number, ax: number, ay: number];

export class Flares {
  private all: Seen[] = []; private sheets = new Map<Tone, HTMLCanvasElement>();
  constructor(private sheet: () => HTMLImageElement, private box: (pic: string) => Box | undefined) {}
  fresh() { this.all = []; }
  /** Something happens at x, y, and runs to the right or to the left. `wait`: only after so many ticks. `back`: behind whoever stands there, so that he is seen against it. */
  add(name: Flare, x: number, y: number, size: Size, tone: Tone, face: 1 | -1 = 1, wait = 0, back = false) {
    if (size > 3) { const far = this.wide(name, 2, 3) * .42; this.add(name, x - far, y, 3, tone, -1, wait + 2, back); this.add(name, x + far, y, 3, tone, 1, wait + 2, back); size = 3; }
    const any = name === 'hit' || name === 'clash' || name === 'crush' || name === 'glint'; this.all.push({ name, x, y, size, tone, face: any && name !== 'hit' && Math.random() < .5 ? -1 : face, flip: any && Math.random() < .5, age: -wait, from: 0, back });
  }
  tick() { this.all = this.all.filter(f => at(f.name, ++f.age) >= 0); }
  draw(c: CanvasRenderingContext2D, cam: number, low: boolean) { for (const f of this.all) if (f.age >= 0 && (f.back || LOW.has(f.name)) === low) this.put(c, f.name, at(f.name, f.age), f.x - cam, f.y, f.size, f.tone, f.face, f.flip); }
  /** One picture with its middle, its foot or its root at x, y. */
  put(c: CanvasRenderingContext2D, name: Flare, pic: number, x: number, y: number, size: Size, tone: Tone, face: 1 | -1 = 1, flip = false) {
    const f = this.box(`${name}${pic}${size > 1 ? '+' : ''}`); if (!f) return; const m = TIMES[size] / FINE, px = Math.round(x * FINE) / FINE, py = Math.round(y * FINE) / FINE;
    c.save(); c.translate(px, py); if (face < 0 || flip) c.scale(face, flip ? -1 : 1); c.drawImage(this.toned(tone), f[0], f[1], f[2], f[3], -f[4] * m, -f[5] * m, f[2] * m, f[3] * m); c.restore();
  }
  /** How wide a picture is, in units. */
  wide(name: Flare, pic: number, size: Size) { const f = this.box(`${name}${pic}${size > 1 ? '+' : ''}`); return f ? f[2] * TIMES[size] / FINE : 0; }
  /** The sheet in one of the palettes. Each is painted when it is first needed. */
  private toned(tone: Tone) {
    const old = this.sheets.get(tone); if (old) return old; const im = this.sheet(), s = document.createElement('canvas'); s.width = im.width; s.height = im.height; const g = s.getContext('2d')!; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, s.width, s.height), p = new Uint32Array(d.data.buffer);
    const ink = TONES[tone].map(h => { const n = parseInt(h.slice(1), 16); return (0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; }); for (let i = 0; i < p.length; i++) p[i] = p[i] >>> 24 ? ink[Math.max(0, Math.min(4, 5 - Math.round((p[i] & 255) / 50)))] : 0; g.putImageData(d, 0, 0); this.sheets.set(tone, s); return s;
  }
}
/** Which picture is seen after so many ticks; -1 when it is over. */
export function at(name: Flare, age: number) { const h = HOLD[name]; for (let i = 0; i < h.length; i++) if ((age -= h[i]) < 0) return i; return -1; }
