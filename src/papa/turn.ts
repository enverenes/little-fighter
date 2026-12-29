// Something that goes over: every dot of its drawing is turned by itself around its foot, so that none of them gets another size (the chimney in eaves.ts, the tree and the tall reeds in fen.ts).
import { sheet, type Box } from './scape';

/** In so many steps from standing up to lying flat. */
const STEPS = 220;
/** How it lies there now: the picture, and where its foot is in it. */
export interface Turn { readonly im: HTMLCanvasElement; readonly x: number; readonly y: number }

export class Turned {
  private from: ImageData | null = null; private was: { a: number; at: Turn } | null = null;
  /** `box`: the piece of the sheet, `foot`: the dot of it that stays where it is, `fine`: how many pixels of the sheet are one dot. */
  constructor(private readonly of: () => CanvasImageSource, private readonly box: Box, private readonly foot: readonly [x: number, y: number], private readonly fine = 1) {}
  /** It leans over by so much, to the right if that is more than nothing. */
  at(lean: number): Turn {
    const a = Math.round(lean / (Math.PI / 2) * STEPS) / STEPS * Math.PI / 2; if (this.was?.a === a) return this.was.at; const [bx, by, bw, bh] = this.box, w = Math.ceil(bw / this.fine), h = Math.ceil(bh / this.fine), [fx, fy] = this.foot;
    if (!this.from) { const g = sheet(w, h); g.drawImage(this.of(), bx, by, bw, bh, 0, 0, bw / this.fine, bh / this.fine); this.from = g.getImageData(0, 0, w, h); } const q = this.from.data, cos = Math.cos(a), sin = Math.sin(a);
    const all = [[-fx, -fy], [w - fx, -fy], [-fx, h - fy], [w - fx, h - fy]].map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]), x0 = Math.floor(Math.min(...all.map(p => p[0]))) - 1, x1 = Math.ceil(Math.max(...all.map(p => p[0]))) + 1, y0 = Math.floor(Math.min(...all.map(p => p[1]))) - 1, y1 = Math.ceil(Math.max(...all.map(p => p[1]))) + 1;
    const wide = x1 - x0, g = sheet(wide, y1 - y0), d = g.createImageData(wide, y1 - y0), p = d.data;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const u = Math.round(x * cos + y * sin + fx), v = Math.round(-x * sin + y * cos + fy); if (u < 0 || v < 0 || u >= w || v >= h) continue; const i = (v * w + u) * 4; if (!q[i + 3]) continue; const o = ((y - y0) * wide + x - x0) * 4; p[o] = q[i]; p[o + 1] = q[i + 1]; p[o + 2] = q[i + 2]; p[o + 3] = 255; }
    g.putImageData(d, 0, 0); const at = { im: g.canvas, x: -x0, y: -y0 }; this.was = { a, at }; return at;
  }
}
