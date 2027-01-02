// Whoever waits is never quite still. A drawing that is held goes a little of the way to its nearest one and back again, dot by dot and in its own colours: his chest first, his head a moment later. His feet stay where they are.
import type { Frame } from './view';

/** So many drawings make one breath. */
export const PHASES = 20;
/** For one in so many dots it is known where they go (sway.webp: red is to the right, green is down), so many dots wide is the rim around a drawing, and so many steps of a colour are one dot. */
const GRID = 4, RIM = 4, STEP = 24;
/** By so much of a circle his head comes after his feet. */
const LATE = .9;

/** A drawing in dots, and for every dot, the rim included, where it goes by the end of the breath. */
export interface Held { readonly dots: Uint32Array; readonly wide: number; readonly high: number; readonly foot: number; readonly dx: Float32Array; readonly dy: Float32Array }
/** How many places are known for so many dots. */
export const places = (dots: number) => Math.floor((dots + RIM * 2 - 1) / GRID) + 2;
/** The drawing in one phase of the breath: every dot is fetched from where it comes from. The rim is part of it. */
export function sway({ dots, wide, high, foot, dx, dy }: Held, phase: number): Uint32Array {
  const w = wide + RIM * 2, h = high + RIM * 2, out = new Uint32Array(w * h), turn = phase / PHASES * Math.PI * 2;
  for (let y = 0, o = 0; y < h; y++) {
    const far = .5 - .5 * Math.cos(turn - LATE * Math.max(0, Math.min(1, (foot + RIM - y) / high)));
    for (let x = 0; x < w; x++, o++) {
      let i = o, u = x, v = y; for (let n = 0; n < 3; n++) { u = Math.max(0, Math.min(w - 1, Math.round(x - far * dx[i]))); v = Math.max(0, Math.min(h - 1, Math.round(y - far * dy[i]))); i = v * w + u; }
      u -= RIM; v -= RIM; if (u >= 0 && v >= 0 && u < wide && v < high) out[o] = dots[v * wide + u];
    }
  }
  return out;
}

type Where = Partial<Record<string, Record<string, readonly [x: number, y: number]>>>;
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true })!; };
/** So many drawings, and so many of their phases, are kept. */
const KEPT = 12;

export class Sway {
  /** Where the ways of each drawing lie in the picture of all of them. */
  where: Where = {}; private all: ImageData | null = null;
  private readonly of = new WeakMap<Frame, readonly [who: string, pic: string, phase: number]>(); private readonly held = new Map<string, Held>(); private readonly made = new Map<Frame, HTMLCanvasElement>();
  /** `leaf`: the sheet on which a drawing lies. */
  constructor(private drawn: (who: string) => Record<string, Frame>, private leaf: (who: string, f: Frame) => CanvasImageSource) {}

  /** The game doesn't wait for it: until it is there everybody holds as still as he is drawn. */
  async open(art: string) {
    const [where, im] = await Promise.all([fetch(art + 'sway.json').then(r => r.json() as Promise<Where>), fetch(art + 'sway.webp').then(r => r.blob()).then(b => createImageBitmap(b))]), g = sheet(im.width, im.height); g.drawImage(im, 0, 0); this.all = g.getImageData(0, 0, im.width, im.height); this.where = where; im.close();
  }
  has(who: string, pic: string): boolean { return !!this.where[who]?.[pic]; }
  /** What the drawing is called in this phase. */
  name(who: string, pic: string, phase: number): string {
    const l = this.drawn(who), n = `${pic}~${phase}`; if (l[n]) return n; const [, , w, h, ax, ay] = l[pic], ox = ax & 1, oy = ay & 1, f: Frame = [0, 0, ((w + ox + 1 >> 1) + RIM * 2) * 2, ((h + oy + 1 >> 1) + RIM * 2) * 2, ax + ox + RIM * 2, ay + oy + RIM * 2, 2];
    l[n] = f; this.of.set(f, [who, pic, phase]); return n;
  }
  private hold(who: string, pic: string): Held {
    const key = who + pic, old = this.held.get(key); if (old) return old; const f = this.drawn(who)[pic], [x, y, w, h, ax, ay] = f, ox = ax & 1, oy = ay & 1, wide = w + ox + 1 >> 1, high = h + oy + 1 >> 1, g = sheet(w, h); g.drawImage(this.leaf(who, f), x, y, w, h, 0, 0, w, h);
    const p = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), dots = new Uint32Array(wide * high); for (let v = 0, o = 0; v < high; v++) for (let u = 0; u < wide; u++, o++) { const c = p[Math.min(h - 1, Math.max(0, v * 2 - oy + 1)) * w + Math.min(w - 1, Math.max(0, u * 2 - ox + 1))]; if (c >>> 24 > 127) dots[o] = (c | 0xff000000) >>> 0; }
    const all = this.all!, [gx, gy] = this.where[who]![pic], many = wide + RIM * 2, rows = high + RIM * 2, dx = new Float32Array(many * rows), dy = new Float32Array(many * rows), at = (i: number, j: number, c: 0 | 1) => (all.data[((gy + j) * all.width + gx + i) * 4 + c] - 128) / STEP;
    for (let v = 0, o = 0; v < rows; v++) for (let u = 0; u < many; u++, o++) { const i = Math.floor(u / GRID), j = Math.floor(v / GRID), a = u / GRID - i, b = v / GRID - j; for (const [to, c] of [[dx, 0], [dy, 1]] as const) to[o] = (at(i, j, c) * (1 - a) + at(i + 1, j, c) * a) * (1 - b) + (at(i, j + 1, c) * (1 - a) + at(i + 1, j + 1, c) * a) * b; }
    const l = { dots, wide, high, foot: (ay + oy) / 2, dx, dy }; if (this.held.size >= KEPT) this.held.delete(this.held.keys().next().value!); this.held.set(key, l); return l;
  }
  /** The sheet for a drawing in the middle of a breath: there is nothing else on it. */
  draw(f: Frame): HTMLCanvasElement {
    const old = this.made.get(f); if (old) { this.made.delete(f); this.made.set(f, old); return old; } const [who, pic, phase] = this.of.get(f)!, l = this.hold(who, pic), dots = sway(l, phase), w = l.wide + RIM * 2, g = sheet(f[2], f[3]), im = g.createImageData(f[2], f[3]), p = new Uint32Array(im.data.buffer);
    for (let i = 0; i < p.length; i++) p[i] = dots[(i / f[2] >> 1) * w + (i % f[2] >> 1)]; g.putImageData(im, 0, 0); if (this.made.size >= KEPT) this.made.delete(this.made.keys().next().value!); this.made.set(f, g.canvas); return g.canvas;
  }
}
