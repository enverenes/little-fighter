// Pixel-art effects layer: every combat effect is rasterised by hand into a buffer whose pixel is
// one fighter sprite pixel, with hard edges and an ordered-dither fade instead of alpha, then blown
// up with nearest-neighbour. Nothing here is anti-aliased, so effects sit on the same grid as the art.
/** One sprite pixel, in world units: 1 / VIEW_SCALE in render.ts (kept literal so this module stays light). */
export const TEXEL = 6 / 5;

// 4x4 Bayer thresholds: a pixel at alpha a is drawn when its cell's threshold is below a
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const colorCache = new Map<string, [number, number]>();
/** '#rgb', '#rrggbb' or 'rgba(r,g,b,a)' -> [packed opaque pixel, alpha 0..1]. */
export function px(css: string): [number, number] {
  let hit = colorCache.get(css);
  if (hit) return hit;
  let r = 255, g = 255, b = 255, a = 1;
  const m = /rgba?\(([^)]+)\)/.exec(css);
  if (m) { const p = m[1].split(',').map(Number); [r, g, b] = p; a = p[3] ?? 1; }
  else {
    let h = css.replace('#', '');
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255;
  }
  const packed = little ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
  hit = [packed, a];
  colorCache.set(css, hit);
  return hit;
}

export const INK = '#0b0b0e';

export class PixelLayer {
  private cv: HTMLCanvasElement | null = null;
  private cx: CanvasRenderingContext2D | null = null;
  private img: ImageData | null = null;
  private buf = new Uint32Array(0);
  private cw = 0; private ch = 0;      // allocated size
  private w = 0; private h = 0;        // size in use this pass
  private ox = 0; private oy = 0;      // drawing-space position of texel (0, 0)
  // Dirty boxes in texels: what this pass touched, and what the canvas still holds from the last put
  private x0 = Infinity; private y0 = Infinity; private x1 = -Infinity; private y1 = -Infinity;
  private shown: [number, number, number, number] | null = null;

  /** Start a pass covering the drawing-space rectangle (left, top) - (right, bottom). */
  begin(left: number, top: number, right: number, bottom: number) {
    this.ox = Math.floor(left / TEXEL) * TEXEL;
    this.oy = Math.floor(top / TEXEL) * TEXEL;
    this.w = Math.ceil((right - this.ox) / TEXEL) + 1;
    this.h = Math.ceil((bottom - this.oy) / TEXEL) + 1;
    if (this.w > this.cw || this.h > this.ch || !this.cv) {
      this.cw = Math.max(this.cw, this.w); this.ch = Math.max(this.ch, this.h);
      this.cv = document.createElement('canvas');
      this.cv.width = this.cw; this.cv.height = this.ch;
      this.cx = this.cv.getContext('2d')!;
      this.img = this.cx.createImageData(this.cw, this.ch);
      this.buf = new Uint32Array(this.img.data.buffer);
      this.shown = null;
    }
  }

  private touch(a: number, b: number, c: number, d: number) {
    if (a < this.x0) this.x0 = a; if (b < this.y0) this.y0 = b;
    if (c > this.x1) this.x1 = c; if (d > this.y1) this.y1 = d;
  }

  /** Fill texel row iy from texel ix0 to ix1 inclusive. */
  private span(iy: number, ix0: number, ix1: number, c: number, a: number) {
    if (iy < 0 || iy >= this.h) return;
    if (ix0 < 0) ix0 = 0; if (ix1 >= this.w) ix1 = this.w - 1;
    if (ix1 < ix0) return;
    const row = iy * this.cw, by = (iy & 3) * 4;
    if (a >= 1) this.buf.fill(c, row + ix0, row + ix1 + 1);
    else for (let ix = ix0; ix <= ix1; ix++) if (BAYER[by + (ix & 3)] < a) this.buf[row + ix] = c;
    this.touch(ix0, iy, ix1, iy);
  }

  private tx(x: number) { return Math.floor((x - this.ox) / TEXEL); }
  private ty(y: number) { return Math.floor((y - this.oy) / TEXEL); }
  /** Drawing-space centre of texel row / column. */
  private cxOf(ix: number) { return this.ox + (ix + 0.5) * TEXEL; }
  private cyOf(iy: number) { return this.oy + (iy + 0.5) * TEXEL; }

  rect(x: number, y: number, w: number, h: number, css: string, alpha = 1) {
    const [c, ca] = px(css); const a = alpha * ca;
    if (a <= 0) return;
    const ix0 = this.tx(x), ix1 = this.tx(x + w - 0.001), iy0 = this.ty(y), iy1 = this.ty(y + h - 0.001);
    for (let iy = iy0; iy <= iy1; iy++) this.span(iy, ix0, ix1, c, a);
  }

  /** A square of n texels centred on (x, y). */
  dot(x: number, y: number, n: number, css: string, alpha = 1) {
    const [c, ca] = px(css); const a = alpha * ca;
    if (a <= 0 || n < 1) return;
    const ix0 = this.tx(x) - Math.floor((n - 1) / 2), iy0 = this.ty(y) - Math.floor((n - 1) / 2);
    for (let iy = iy0; iy < iy0 + n; iy++) this.span(iy, ix0, ix0 + n - 1, c, a);
  }

  /** Filled convex polygon (scanline; cost is its area). */
  poly(pts: number[], css: string, alpha = 1) {
    const [c, ca] = px(css); const a = alpha * ca;
    if (a <= 0) return;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < pts.length; i += 2) { if (pts[i] < minY) minY = pts[i]; if (pts[i] > maxY) maxY = pts[i]; }
    const iy0 = Math.max(0, this.ty(minY)), iy1 = Math.min(this.h - 1, this.ty(maxY));
    const n = pts.length / 2;
    for (let iy = iy0; iy <= iy1; iy++) {
      const y = this.cyOf(iy);
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], by = pts[((i + 1) % n) * 2 + 1];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          const x = ax + (y - ay) / (by - ay) * (bx - ax);
          if (x < lo) lo = x; if (x > hi) hi = x;
        }
      }
      if (lo <= hi) this.span(iy, Math.round((lo - this.ox) / TEXEL), Math.round((hi - this.ox) / TEXEL) - 1, c, a);
    }
  }

  /** A thick segment as a quad. */
  line(ax: number, ay: number, bx: number, by: number, width: number, css: string, alpha = 1) {
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / l * width / 2, ny = (bx - ax) / l * width / 2;
    this.poly([ax + nx, ay + ny, bx + nx, by + ny, bx - nx, by - ny, ax - nx, ay - ny], css, alpha);
  }

  /** Filled ellipse, or a ring when inner > 0 (inner as a fraction of the radii). */
  ellipse(cx: number, cy: number, rx: number, ry: number, css: string, alpha = 1, inner = 0) {
    const [c, ca] = px(css); const a = alpha * ca;
    if (a <= 0 || rx <= 0 || ry <= 0) return;
    const iy0 = Math.max(0, this.ty(cy - ry)), iy1 = Math.min(this.h - 1, this.ty(cy + ry));
    const irx = rx * inner, iry = ry * inner;
    for (let iy = iy0; iy <= iy1; iy++) {
      const dy = this.cyOf(iy) - cy;
      const q = 1 - (dy * dy) / (ry * ry);
      if (q < 0) continue;
      const half = rx * Math.sqrt(q);
      const l = Math.round((cx - half - this.ox) / TEXEL), r = Math.round((cx + half - this.ox) / TEXEL) - 1;
      const qi = inner > 0 ? 1 - (dy * dy) / (iry * iry) : -1;
      if (qi <= 0) { this.span(iy, l, r, c, a); continue; }
      const ih = irx * Math.sqrt(qi);
      this.span(iy, l, Math.round((cx - ih - this.ox) / TEXEL) - 1, c, a);
      this.span(iy, Math.round((cx + ih - this.ox) / TEXEL), r, c, a);
    }
  }

  /**
   * Arbitrary shape over a bounding box: sample(x, y) returns an index into `colors` (or -1) for
   * the texel centred there. Used for curved forms like slash crescents.
   */
  shape(left: number, top: number, right: number, bottom: number, sample: (x: number, y: number) => number, colors: string[], alpha = 1, ring?: { x: number; y: number; r0: number; r1: number }) {
    if (alpha <= 0) return;
    const cs = colors.map(px);
    const ix0 = Math.max(0, this.tx(left)), ix1 = Math.min(this.w - 1, this.tx(right));
    const iy0 = Math.max(0, this.ty(top)), iy1 = Math.min(this.h - 1, this.ty(bottom));
    const run = (iy: number, y: number, a: number, b: number) => {
      const row = iy * this.cw, by = (iy & 3) * 4;
      let touched = false;
      for (let ix = Math.max(ix0, a); ix <= Math.min(ix1, b); ix++) {
        const k = sample(this.cxOf(ix), y);
        if (k < 0) continue;
        const [c, ca] = cs[k];
        if (ca * alpha >= 1 || BAYER[by + (ix & 3)] < ca * alpha) { this.buf[row + ix] = c; touched = true; }
      }
      if (touched) this.touch(Math.max(ix0, a), iy, Math.min(ix1, b), iy);
    };
    for (let iy = iy0; iy <= iy1; iy++) {
      const y = this.cyOf(iy);
      if (!ring) { run(iy, y, ix0, ix1); continue; }
      // Only visit the annulus r0..r1 around the ring's centre: one or two spans per row
      const dy2 = (y - ring.y) ** 2;
      if (dy2 > ring.r1 * ring.r1) continue;
      const o = Math.sqrt(ring.r1 * ring.r1 - dy2), i = dy2 < ring.r0 * ring.r0 ? Math.sqrt(ring.r0 * ring.r0 - dy2) : 0;
      const l0 = this.tx(ring.x - o), r1 = this.tx(ring.x + o);
      if (i === 0) { run(iy, y, l0, r1); continue; }
      run(iy, y, l0, this.tx(ring.x - i) + 1);
      run(iy, y, this.tx(ring.x + i) - 1, r1);
    }
  }

  /** Upload what this pass drew and draw it under the current transform; clears for the next pass. */
  flush(ctx: CanvasRenderingContext2D) {
    if (!this.cv || !this.cx || !this.img) return;
    const has = this.x1 >= this.x0;
    const box: [number, number, number, number] | null = has ? [this.x0, this.y0, this.x1, this.y1] : null;
    const up = box && this.shown ? [Math.min(box[0], this.shown[0]), Math.min(box[1], this.shown[1]), Math.max(box[2], this.shown[2]), Math.max(box[3], this.shown[3])] : box ?? this.shown;
    if (up) this.cx.putImageData(this.img, 0, 0, up[0], up[1], up[2] - up[0] + 1, up[3] - up[1] + 1);
    this.shown = box;
    if (box) {
      const [a, b, c, d] = box, bw = c - a + 1, bh = d - b + 1;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.cv, a, b, bw, bh, this.ox + a * TEXEL, this.oy + b * TEXEL, bw * TEXEL, bh * TEXEL);
      ctx.restore();
      for (let iy = b; iy <= d; iy++) this.buf.fill(0, iy * this.cw + a, iy * this.cw + c + 1);
    }
    this.x0 = this.y0 = Infinity; this.x1 = this.y1 = -Infinity;
  }
}
