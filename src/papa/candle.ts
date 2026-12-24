// Her cell and his, side by side, with the wall between them (wait.ts). What there is to see of it is what the light falls on: a candle that gets shorter, and a patch of moon that goes over the wall from night to night until it has left.
// The same room is there three times, in the dark, by the candle and by the moon (hers-cold, hers-warm, hers-moon), and once as he finds it in the end (hers-after). Which of them one sees is decided dot by dot; nothing is blurred.
import { open, shed } from './glow';
import type { View } from './view';
import { DRAWN } from './wait';
import { STREET, type World } from './world';

const W = 640, H = 360, ROOM = 280;
/** Which dot of four by four gives way first. */
const EVEN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
/** Where the candle stands. How high it still is and how far it shines, by how long it is. */
const CANDLE = { x: 475, y: 243, high: [0, 2, 4, 6, 9, 12], far: [0, 66, 92, 118, 146, 172] } as const;
/** The three heights of its flame, how far each of them reaches, and which comes after which. */
const FLAME = { reach: [1, .93, 1.05], order: [0, 1, 0, 2, 0, 0, 1, 2, 1, 0, 2, 0], ticks: 8 } as const;
/** The window: where, and how far the patch of it on the wall wanders, in how many steps. */
const PANE = { x: 455, y: 53, wide: 56, high: 78, top: 150, from: 520, to: 296, steps: 60, bars: 4 } as const;
/** Her drawings, in hers-chalk.webp, in pixels, and where they are on the wall, in units. The same again further down, by the moon and in the dark. */
const CHALK = { father: { x: 0, y: 0, w: 36, h: 72, at: [403, 186] }, child: { x: 40, y: 2, w: 38, h: 68, at: [441, 188] } } as const;
const CUT = { wide: 196, high: 720, at: [231, 597] } as const;
const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** Is this dot lit, if the light here is as strong as this? */
const lit = (v: number, x: number, y: number) => v > EVEN[(y & 3) * 4 + (x & 3)];

export class Candle {
  /** What the light falls on, and the dark that is left around it, for everybody who stands in it. Once for every height of the flame, and painted again only when something else has changed. */
  private sets: { key: string; room: HTMLCanvasElement; dark: HTMLCanvasElement }[] = []; private now: { key: string; room: HTMLCanvasElement; dark: HTMLCanvasElement } | null = null; private warm: HTMLCanvasElement | null = null; private moon: HTMLCanvasElement | null = null;
  constructor(private v: View) {}
  private get flame() { return FLAME.order[Math.floor(this.v.time / FLAME.ticks) % FLAME.order.length]; }

  /** Which dots are lit by what. The numbers only ever change in steps. */
  private paint(long: number, flame: number, at: number, shine: number, comes: number, drawn: readonly [father: number, child: number]) {
    const key = [long, flame, at, shine, comes, drawn].join(); const set = this.now = this.sets[flame] ??= { key: '', room: board(W * 2, H * 2), dark: board(W, H) }; if (key === set.key) return; set.key = key;
    this.warm ??= board(W, H); this.moon ??= board(W, H);
    const im = this.v.img, wg = this.warm.getContext('2d')!, mg = this.moon.getContext('2d')!, dg = set.dark.getContext('2d')!, a = wg.createImageData(W, H), m = mg.createImageData(W, H), d = dg.createImageData(W, H);
    const r = CANDLE.far[long] * FLAME.reach[flame], cy = CANDLE.y - 14, left = PANE.from + (PANE.to - PANE.from) * at / PANE.steps, power = shine / 6, falls = comes / 12;
    for (let y = 0; y < H; y++) for (let x = ROOM; x < W; x++) {
      const i = (y * W + x) * 4, ax = (x - CANDLE.x) / (r || 1), ay = (y - cy) / (r * .82 || 1), far = r ? Math.sqrt(ax * ax + ay * ay) : 9, w = far < 1 ? Math.min(1, (1 - far) * 2.1) : 0; if (lit(w, x, y)) a.data[i + 3] = 255;
      let p = 0; const high = y - PANE.top; if (high >= 0 && high < PANE.high + 34) { const u = x - left + high * .34; if (u >= 0 && u < PANE.wide) { const bar = u % (PANE.wide / PANE.bars) < 2.5 || Math.abs(high - 40) < 2; p = bar ? .1 : .95 * Math.min(1, (PANE.high + 34 - high) / 40); } }
      p *= power; if (falls) { const half = 20 + Math.max(0, y - 90) * .16, off = Math.abs(x - PANE.x) / half; if (off < 1.5) p = Math.max(p, falls * Math.min(1, (1.5 - off) * 1.6)); const px = (x - PANE.x) / 92, py = (y - 258) / 26, pool = Math.sqrt(px * px + py * py); if (pool < 1) p = Math.max(p, falls * (1.2 - pool)); }
      if (lit(p, x, y)) m.data[i + 3] = 255; const out = .84 - Math.max(w, p) * .84; d.data[i] = 4; d.data[i + 1] = 7; d.data[i + 2] = 15; d.data[i + 3] = lit(out, x, y) ? (long ? 128 : 158) : lit(out + .3, x, y) ? 52 : 0;
    }
    wg.putImageData(a, 0, 0); mg.putImageData(m, 0, 0); dg.putImageData(d, 0, 0);
    const g = set.room.getContext('2d')!; g.imageSmoothingEnabled = false; const chalk = (to: CanvasRenderingContext2D, row: number) => (['father', 'child'] as const).forEach((who, k) => { const q = CHALK[who], h = Math.round(q.h * drawn[k] / DRAWN[who].of / 2) * 2; if (h) to.drawImage(im['hers-chalk'], q.x, q.y + row * 72, q.w, h, q.at[0] * 2, q.at[1] * 2, q.w, h); }); const layer = (mask: HTMLCanvasElement, of: string, row: number) => { g.globalCompositeOperation = 'source-over'; const l = this.sheet ??= board(W * 2, H * 2), lg = l.getContext('2d')!; lg.imageSmoothingEnabled = false; lg.globalCompositeOperation = 'copy'; lg.drawImage(mask, 0, 0, W * 2, H * 2); lg.globalCompositeOperation = 'source-in'; lg.drawImage(im[of], 0, 0); lg.globalCompositeOperation = 'source-atop'; chalk(lg, row); g.drawImage(l, 0, 0); };
    g.globalCompositeOperation = 'source-over'; g.drawImage(im['hers-cold'], 0, 0); chalk(g, 2); if (shine || comes) layer(this.moon, 'hers-moon', 1); if (long) layer(this.warm, 'hers-warm', 0);
  }
  private sheet: HTMLCanvasElement | null = null;

  /** Both rooms, and what she has drawn. */
  under(w: World) {
    const s = w.wait!, c = this.v.g, im = this.v.img; if (s.part === 'cell' || s.part === 'over') { c.drawImage(im['hers-after'], 0, 0, W, H); return; }
    this.paint(s.candle, this.flame, Math.round(s.moon * PANE.steps), Math.round(s.shine * 6), Math.round(s.comes * 12), [s.father, s.child]); c.drawImage(this.now!.room, 0, 0, W, H);
    if (s.open) c.drawImage(im['hers-after'], 0, 0, ROOM * 2, H * 2, 0, 0, ROOM, H);
    if (s.below > .02) { const k = Math.round(s.below * 6) / 6, beat = this.v.time % 22 < 11 ? 1 : .86; shed(c, 'violet', 48, 246, 150 * beat, 60 * beat, k); shed(c, 'violet', 48, 250, 70, 24, k); }
    if (s.candle) this.stands(s.candle);
  }
  /** What is left of it, and its flame. */
  private stands(long: number) {
    const c = this.v.g, { x, y } = CANDLE, h = CANDLE.high[long], f = this.flame; c.fillStyle = '#7a5426'; c.fillRect(x - 5, y - 1, 10, 2); c.fillStyle = '#d9b978'; c.fillRect(x - 3, y - 1 - h, 5, h); c.fillStyle = '#fff0c8'; c.fillRect(x - 3, y - 1 - h, 2, h); c.fillStyle = '#a5762f'; c.fillRect(x + 1, y - h, 1, h - 1);
    const top = y - 2 - h; c.fillStyle = '#e2701c'; c.fillRect(x - 2, top - 4 - f, 3, 5 + f); c.fillStyle = '#ffc24a'; c.fillRect(x - 2, top - 2 - f, 3, 3 + f); c.fillStyle = '#fff6d2'; c.fillRect(x - 1, top - 2, 1, 3); shed(c, 'fire', x, top - 2, 26 + f * 4, 22 + f * 4, .75);
  }

  /** The dark, and a little less of it where she is: one has to see whom one plays. */
  private thinner(w: World) {
    const m = this.thin ??= board(W, H), g = m.getContext('2d')!, h = w.hero; g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(this.now!.dark, 0, 0); g.globalCompositeOperation = 'destination-out'; open(g, h.x - w.cam, STREET.top + h.z - h.y - 16, 34, .85, 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return m;
  }
  private thin: HTMLCanvasElement | null = null;

  /** The wall stands in front of everybody, and whoever isn't in a light is hardly there. */
  over(w: World) {
    const s = w.wait!, c = this.v.g, im = this.v.img, cell = s.part === 'cell' || s.part === 'over'; if (!cell) { if (this.now) c.drawImage(this.thinner(w), 0, 0); if (s.comes > .02) { const k = Math.round(s.comes * 8) / 8; shed(c, 'cold', PANE.x, PANE.y, 96, 78, k); shed(c, 'cold', PANE.x, 250, 110, 34, k * .8); } }
    for (const x of CUT.at) c.drawImage(im['den-wall'], 0, 0, CUT.wide, CUT.high, x, 0, CUT.wide / 2, H);
    if (s.veil > 0) { const k = Math.round(s.veil * 8) / 8; c.fillStyle = k >= 1 ? '#020306' : `rgba(2,3,6,${k})`; c.fillRect(-12, -12, W + 24, H + 24); }
  }
}
