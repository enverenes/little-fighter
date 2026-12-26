// The lightning out of a drawn sheet: one bolt in eight pictures, from the first spark in the sky to the last smoke on the ground, and five of them once more on their side, for the way he goes himself.
// A dot of the picture is a dot of the game. Along a slanting way every dot is looked up where it falls: nothing is turned or stretched, so everything stays whole.
import type { View } from './view';

type Spot = readonly [x: number, y: number];
/** Light to dark, the tones of the sheet itself: for the rim of whoever stands against it, and for what is left of him. */
export const SKY = ['#ffffff', '#c4f7ff', '#6be6f7', '#4a62d8', '#26356f'] as const;
/** Where each lies on the sheet, how wide and high it is, and where in it the ground is struck. */
export const STANDS = [[0, 0, 37, 163, 16, 157], [38, 0, 46, 305, 23, 335], [85, 0, 63, 337, 33, 335], [149, 0, 73, 346, 37, 335], [223, 0, 64, 332, 33, 335], [288, 0, 57, 328, 29, 329], [346, 0, 53, 132, 27, 137], [400, 0, 32, 60, 14, 54]] as const;
/** On its side, from the second to the sixth: the same, and where in it he comes out. */
export const LIES = [[0, 347, 570, 46, 600, 22], [0, 394, 602, 63, 600, 29], [0, 458, 611, 73, 600, 35], [0, 532, 597, 64, 600, 30], [0, 597, 599, 57, 600, 27]] as const;
/** Which picture, and for how many ticks. The way he goes: it is there at once, flickers, and falls to pieces. From the sky: into whoever he has been through once, and into whoever has been cut more often. */
export const ROWS = { way: [[1, 1], [2, 3], [1, 1], [2, 2], [3, 5], [4, 6]], once: [[1, 1], [2, 4], [4, 4], [5, 5], [6, 6], [7, 6]], more: [[2, 1], [3, 5], [2, 1], [4, 5], [5, 5], [6, 6], [7, 6]] } as const;
type Row = readonly (readonly [pic: number, ticks: number])[];
export const lasts = (r: Row): number => r.reduce((n, p) => n + p[1], 0);
const at = (r: Row, t: number): number => { let k = 0; while (k < r.length - 1 && t >= r[k][1]) t -= r[k++][1]; return r[k][0]; };

export class Smite {
  private dots: Uint32Array | null = null; private wide = 0;
  constructor(private v: View) {}
  /** The sheet as numbers, read once. */
  private read(): Uint32Array | null {
    const im = this.v.img.smite; if (this.dots || !im?.complete || !im.width) return this.dots; const c = document.createElement('canvas'); c.width = this.wide = im.width; c.height = im.height;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); return this.dots = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
  }
  /** Along the way he went, its foot where he comes out. Where he left it begins with a point. `turned`: the other side up, so that no two look the same. */
  way(a: Spot, b: Spot, cam: number, age: number, turned: boolean) {
    const px = this.read(); if (!px || age >= lasts(ROWS.way)) return; const [x0, y0, w, h, fx, fy] = LIES[at(ROWS.way, age)], i = this.v.ink, dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy) || 1, ux = dx / long, uy = dy / long, over = w - fx, m = Math.max(fy, h - fy), W = this.wide;
    const ex = Math.abs(uy) * m, ey = Math.abs(ux) * m, tip = [b[0] + ux * over, b[1] + uy * over], l = Math.max(0, Math.floor(Math.min(a[0], tip[0]) - ex - cam)), r = Math.min(639, Math.ceil(Math.max(a[0], tip[0]) + ex - cam)), t = Math.max(0, Math.floor(Math.min(a[1], tip[1]) - ey)), f = Math.min(359, Math.ceil(Math.max(a[1], tip[1]) + ey));
    for (let y = t; y <= f; y++) for (let x = l; x <= r; x++) {
      const p = x + cam - a[0], q = y - a[1], s = p * ux + q * uy, side = q * ux - p * uy; if (s < 0 || Math.abs(side) > 1 + s * .9) continue;
      const u = Math.round(fx - long + s), v = Math.round(fy + (turned ? -side : side)); if (u < 0 || u >= w || v < 0 || v >= h) continue; const c = px[(y0 + v) * W + x0 + u]; if (c >>> 24) i.dot(x, y, c);
    }
  }
  /** Out of the sky. */
  falls(c: CanvasRenderingContext2D, x: number, y: number, row: Row, age: number, turned: boolean) { if (age < lasts(row)) this.stands(c, x, y, at(row, age), turned); }
  /** The first spark, high above whoever it is going to strike. */
  stands(c: CanvasRenderingContext2D, x: number, y: number, k: number, turned: boolean) {
    const im = this.v.img.smite, [sx, sy, w, h, fx, fy] = STANDS[k]; if (!im || x < -80 || x > 720) return; c.save(); c.translate(Math.round(x), Math.round(y)); if (turned) c.scale(-1, 1); c.drawImage(im, sx, sy, w, h, -fx, -fy, w, h); c.restore();
  }
}
