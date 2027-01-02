// The drawings of everybody, dot by dot, and a place on somebody's skin that is found again in every other drawing of theirs. So whatever is done to them stays on them.
import { FINE } from './ink';
import type { Who } from './moves';
import type { Frame } from './view';

/** A drawing, one number for every dot, and which of them stands where its feet are. */
export interface Skin { readonly w: number; readonly h: number; readonly ax: number; readonly ay: number; readonly px: Uint32Array }
/** A column and a row of it. */
export type Dot = readonly [col: number, row: number];
/** So many drawings are kept; so far a place is looked for from one to the next; and so much what is around it may differ there. */
const KEPT = 70, FAR = 20, ALIKE = 46;
export const lum = (p: number) => ((p & 255) * 3 + (p >> 8 & 255) * 6 + (p >> 16 & 255)) / 10;

/** Whether there is anything of them there. */
export const solid = (s: Skin, c: number, r: number): boolean => c >= 0 && r >= 0 && c < s.w && r < s.h && s.px[r * s.w + c] >>> 24 > 127;
/** Where their skin begins in this column, seen from above, as near to a row as can be. */
export function edge(s: Skin, c: number, near: number, far = 9): number | null { for (let d = 0; d <= far; d++) for (const r of d ? [near - d, near + d] : [near]) if (solid(s, c, r) && !solid(s, c, r - 1)) return r; return null; }

/** What somebody holds out farthest to this side of a drawing: the outermost dot of theirs that isn't one of their feet. */
export function reach(s: Skin, right: boolean): Dot | null { for (let i = 0; i < s.w; i++) { const c = right ? s.w - 1 - i : i; for (let r = 0; r < s.ay - 8; r++) if (solid(s, c, r)) return [c, r]; } return null; }

export class Skins {
  private readonly all = new Map<string, Skin>(); private readonly pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  constructor(private frame: (who: Who, pic: string) => Frame | undefined, private leaf: (who: Who, f: Frame) => CanvasImageSource) {}
  fresh() { this.all.clear(); }
  get(who: Who, pic: string): Skin | null {
    const key = who + pic, old = this.all.get(key); if (old) return old; const f = this.frame(who, pic); if (!f) return null; const w = Math.ceil(f[2] / FINE), h = Math.ceil(f[3] / FINE), g = this.pen, c = g.canvas; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
    g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(this.leaf(who, f), f[0], f[1], f[2], f[3], 0, 0, f[2] / FINE, f[3] / FINE); const s = { w, h, ax: Math.round(f[4] / FINE), ay: Math.round(f[5] / FINE), px: new Uint32Array(g.getImageData(0, 0, w, h).data.buffer) };
    if (this.all.size > KEPT) this.all.delete(this.all.keys().next().value!); this.all.set(key, s); return s;
  }
}

/** One place on somebody, as they were drawn when it was made. In another drawing whatever is around it looks the same, only a little farther on: looked for from where it was seen last, and from where it was made. */
export class Spot {
  private readonly seen = new Map<string, Dot | null>(); /** In which drawing it was found last. */ last: string;
  constructor(private skins: Skins, readonly who: Who, readonly pic: string, readonly at: Dot) { this.seen.set(this.last = pic, at); }
  /** Where it is in this drawing, or nothing if nothing there looks like it. */
  in(pic: string): Dot | null {
    const known = this.seen.get(pic); if (known !== undefined) { if (known) this.last = pic; return known; } const q = this.skins.get(this.who, pic); if (!q) return null;
    let [found, best] = this.like(this.last, q); if (this.last !== this.pic && best > ALIKE / 2) { const [again, less] = this.like(this.pic, q); if (less < best) [found, best] = [again, less]; }
    const at = best < ALIKE ? found : null; this.seen.set(pic, at); if (at) this.last = pic; return at;
  }
  /** The dot in it that looks most like the place in a drawing where it is known, and how far they differ. It is always on their skin. */
  private like(pic: string, q: Skin): [Dot, number] {
    const from = this.seen.get(pic)!, p = this.skins.get(this.who, pic); let best = 1e9, at: Dot = from; if (!p) return [at, best]; const l: number[] = [];
    for (let v = -6; v <= 24; v += 2) for (let u = -16; u <= 16; u += 2) l.push(u, v, solid(p, from[0] + u, from[1] + v) ? lum(p.px[(from[1] + v) * p.w + from[0] + u]) : -1);
    const [ox, oy] = [q.ax - p.ax, q.ay - p.ay]; // from their feet on
    for (let dr = -FAR; dr <= FAR; dr++) for (let dc = -FAR; dc <= FAR; dc++) {
      const c0 = from[0] + ox + dc, r0 = from[1] + oy + dr; if (!solid(q, c0, r0)) continue; let sum = (Math.abs(dr) + Math.abs(dc)) * 30;
      for (let i = 0; i < l.length && sum < best; i += 3) { const c = c0 + l[i], r = r0 + l[i + 1], on = solid(q, c, r); sum += on === l[i + 2] >= 0 ? on ? Math.abs(lum(q.px[r * q.w + c]) - l[i + 2]) : 0 : 110; }
      if (sum < best) { best = sum; at = [c0, r0]; }
    }
    return [at, best / (l.length / 3)];
  }
  /** The same, but it stays where it was as long as nothing looks like it. */
  near(pic: string): Dot { return this.in(pic) ?? this.seen.get(this.last)!; }
}
