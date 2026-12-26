// How it comes over him and leaves him again: what he has in front of his eyes goes out dot by dot, from where he stands to the edge of the world, and there it is evening. Going back it closes in on him, and the last of it to go is what he held in his arms.
// And what one sees with one's eyes closed against a low sun (hide.ts). Which memories there are is in past.ts.
import { FINE, grain } from './ink';
import type { View } from './view';

/** One dot of it is one dot of the picture. */
const CELL = FINE, W = 640, H = 360;
/** In how many ticks, and how ragged the edge is: a part of the whole way. */
const LONG = { opens: 84, closes: 128 } as const, RAGGED = .24;
/** The edge burns: a thin line of light, a wider one behind it, and then what is about to go turns dark. How far in each of them reaches, a part of the whole way. */
const BURNS = [.0045, .013, .034] as const;
/** Its colours on the way there, on the way back, and where nothing is left of it. */
const EDGE = { opens: ['#fff0c8', '#e0a04e', '#3a1c0e'], closes: ['#ffe2a8', '#d9803a', '#2c130b'], lost: ['#dcebee', '#7d9eab', '#17212b'] } as const;
/** Lids from inside. */
const LID = ['#0d0504', '#1c0a07', '#34130b'];
/** What is left of the light behind them, in steps: how far out each of them goes. */
const SHINE: readonly (readonly [number, string])[] = [[.34, '#5a2110'], [.56, '#44180d'], [.8, '#2f110a'], [1, '#1c0a07']];

export class Recall {
  private old: CanvasRenderingContext2D | null = null; private far = new Float32Array(W * H); private t = -1; private long = 1; private edge: readonly number[] = [];
  private mask: CanvasRenderingContext2D | null = null; private glow: CanvasRenderingContext2D | null = null;
  constructor(private v: View) {}
  /** From now on what was to be seen until now goes away: from x, y outward, or toward it from everywhere. */
  melts(x: number, y: number, closes: boolean, lost = false) {
    const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d')!; }, from = this.v.canvas;
    this.old ??= sheet(from.width, from.height); this.mask ??= sheet(W, H); this.glow ??= sheet(W, H); this.old.globalCompositeOperation = 'copy'; this.old.drawImage(from, 0, 0); this.old.imageSmoothingEnabled = false;
    const cx = x * FINE / CELL, cy = y * FINE / CELL, most = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
    for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) { const d = Math.hypot(k - cx, j - cy) / most; this.far[i] = (closes ? 1 - d : d) * (1 - RAGGED) + (grain(k * .031, j * .043) * .66 + grain(k * .11, j * .16) * .24 + grain(k * .43, j * .5) * .1) * RAGGED; }
    this.t = 0; this.long = closes ? LONG.closes : LONG.opens; this.edge = EDGE[lost ? 'lost' : closes ? 'closes' : 'opens'].map((c, n) => ((n > 1 ? 190 : 255) << 24 | parseInt(c.slice(5), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0);
  }
  get melting() { return this.t >= 0; }
  /** None of it is left. */
  fresh() { this.t = -1; }
  tick() { if (this.t >= 0 && ++this.t > this.long) this.t = -1; }
  /** Over everything else: what is still there of what was. */
  over() {
    if (this.t < 0) return; const p = this.t / this.long, [thin, wide, dark] = BURNS, k = p * p * (3 - 2 * p) * (1 + dark * 2) - dark, c = this.v.ctx, m = this.mask!, g = this.glow!, a = m.createImageData(W, H), b = g.createImageData(W, H), gone = new Uint32Array(a.data.buffer), burns = new Uint32Array(b.data.buffer), [lit, hot, char] = this.edge;
    for (let i = 0; i < W * H; i++) { const d = this.far[i] - k; if (d < 0) gone[i] = 0xff000000; else if (d < dark) burns[i] = d < thin ? lit : d < wide ? hot : char; }
    m.putImageData(a, 0, 0); g.putImageData(b, 0, 0); const o = this.old!; o.globalCompositeOperation = 'destination-out'; o.drawImage(m.canvas, 0, 0, W * CELL, H * CELL);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.drawImage(o.canvas, 0, 0); c.drawImage(g.canvas, 0, 0, W * CELL, H * CELL); c.restore();
  }

  /** His lids come down, `shut` 0 to 1. The sun shines red through them. */
  lids(shut: number) {
    if (shut <= 0) return; const c = this.v.g, open = Math.max(0, 1 - shut * 1.04); c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1;
    for (let x = 0; x < 640; x += 4) {
      const d = (x + 2 - 320) / 560, tall = 236 * open * Math.sqrt(1 - d * d), top = Math.round((188 - tall) / 2) * 2, low = Math.round((188 + tall * .92) / 2) * 2;
      c.fillStyle = LID[0]; c.fillRect(x, 0, 4, Math.max(0, top)); c.fillRect(x, low, 4, Math.max(0, 360 - low)); if (open <= 0) continue; const lash = x / 4 % 2 ? 2 : 0; c.fillStyle = LID[2]; c.fillRect(x, top, 4, 2); c.fillStyle = LID[1]; c.fillRect(x, top - 2, 4, 2); c.fillStyle = LID[0]; c.fillRect(x, top + 2, 2, lash); c.fillStyle = LID[1]; c.fillRect(x, low - 2, 4, 2);
    }
    if (shut >= .96) { this.red ??= this.shines(); c.imageSmoothingEnabled = false; c.drawImage(this.red[Math.floor(this.v.time / 34) % 2], 0, 0, 640, 360); }
  }
  private red: HTMLCanvasElement[] | null = null;
  /** The sun through his lids, in a few flat rings, and it beats a little. */
  private shines() {
    return [1, 1.05].map(size => {
      const m = document.createElement('canvas'), g = (m.width = W, m.height = H, m.getContext('2d')!); g.fillStyle = LID[0]; g.fillRect(0, 0, W, H);
      for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { const d = Math.hypot((k - W * .58) / 300, (j - H * .5) / 148) / size + (grain(k * .0225, j * .04) - .5) * .1, s = SHINE.find(q => d < q[0]); if (s) { g.fillStyle = s[1]; g.fillRect(k, j, 1, 1); } }
      return m;
    });
  }
}
