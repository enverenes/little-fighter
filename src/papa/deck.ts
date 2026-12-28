// The deck of the stranded ship, board by board. Before a barrel breaks loose its weight works in the wood: the boards it is going to roll over come up out of their bed one after another and clap down again, from where it stands to where it will go, and every time they do it reaches further and lifts them higher. That is all that says where it will come along.
// A board is a piece of the painted deck itself, so many dots higher: with its edge in the moonlight, its thickness under it, and nothing below. The rules are in heel.ts.
import { CASK, ROLL, type Cask, type Heel } from './heel';
import { FINE, grain, LONG, TONES } from './ink';
import type { View } from './view';
import { STREET } from './world';

/** Between these rows of the painting her planks lie (in dots under the far edge of the deck), and about so long is one board. */
export const SEAMS = [40, 50, 62, 74, 86, 102, 117, 134] as const, BOARD = 108;
/** On this tick of the leaning the wood begins to work, every so many ticks it runs through it again, so many units a tick, so far it gets each time (in widths of the screen), and so high it lifts them. */
export const WORKS = { from: 14, again: 16, fast: 34, far: [.42, .8, 1.2, 1.2, 1.2], high: [2, 4, 5, 5, 5] } as const;
/** A board's way up and down again: it stands up at once, hangs there, and claps down. */
const CLAPS = [.6, 1, 1, .9, .7, .4, .2], W = 640, LINE = 226;
/** Under a board there is nothing, and this is how thick one is. The water that stands in the joints, and what lies in it. */
const BELOW = '#04060a', THICK = '#1a202b', WET = [...TONES.sea.slice(1, 4), '#575053'];

export interface Board { row: number; y: number; high: number; x: number; wide: number }
/** Every board of her once, as the deck repeats along the street. No board ends where the one beside it ends. */
export function boards(): Board[] {
  const all: Board[] = [], n = LONG / BOARD;
  for (let row = 0; row < SEAMS.length - 1; row++) {
    const cuts = Array.from({ length: n }, (_, k) => Math.round((k + row % 2 * .5 + (grain(k * 3.1, row * 7.7) - .5) * .56 + .3) * BOARD) % LONG).sort((a, b) => a - b);
    for (let k = 0; k < n; k++) all.push({ row, y: SEAMS[row], high: SEAMS[row + 1] - SEAMS[row], x: cuts[k], wide: (k + 1 < n ? cuts[k + 1] : cuts[0] + LONG) - cuts[k] });
  }
  return all;
}
/** So many dots a board stands up. `off`: how far it is from the side the barrel comes from, `age`: ticks since the wood began to work. */
export function rises(off: number, age: number): number {
  let up = 0; if (off < 0) off = 0;
  for (let n = 0; n < WORKS.far.length && n * WORKS.again <= age; n++) { const own = Math.floor(age - n * WORKS.again - off / WORKS.fast); if (own >= 0 && own < CLAPS.length && off < WORKS.far[n] * W) up = Math.max(up, Math.ceil(CLAPS[own] * WORKS.high[n])); }
  return up;
}
/** Whether a barrel that rolls along `z` goes over a board: over at least a third of it. */
export const under = (b: Board, z: number) => { const at = STREET.top - LINE + z, over = Math.min(b.y + b.high, at + CASK.deep) - Math.max(b.y, at - CASK.deep); return over * 3 >= b.high; };
/** How high a board stands now, or that it gives way under a barrel that is just rolling over it. `x`: where it begins in the world. */
export function stands(b: Board, x: number, q: Cask, h: Heel, cam: number): number {
  if (q.gone || q.sent || !under(b, q.z)) return 0; if (q.tied > 0) { const age = h.t - WORKS.from, mid = x + b.wide / 2 - cam; return age < 0 ? 0 : rises(q.dir > 0 ? mid : W - mid, age); }
  return q.x > x - 6 && q.x < x + b.wide + 6 ? -1 : 0;
}

export class Deck {
  private all: Board[] = []; private edges: HTMLCanvasElement | null = null; private stood = new Map<string, number>();
  constructor(private v: View) {}
  fresh() { this.stood.clear(); }
  /** Every board that is not where it belongs, with where it begins in the world. */
  private *loose(h: Heel, cam: number): Generator<[Board, number, number]> {
    if (!h.t || !h.casks.length) return; if (!this.all.length) this.all = boards();
    for (const b of this.all) for (let x = Math.floor((cam - b.x) / LONG) * LONG + b.x; x < cam + W; x += LONG) { if (x + b.wide < cam) continue; let up = 0; for (const q of h.casks) { const s = stands(b, x, q, h, cam); if (Math.abs(s) > Math.abs(up)) up = s; } if (up) yield [b, x, up]; }
  }
  /** Where a board claps down, what stood in its joints jumps out. */
  tick(h: Heel, cam: number) {
    const now = new Map<string, number>(); for (const [b, x, up] of this.loose(h, cam)) now.set(b.row + ' ' + x, up);
    for (const [key, up] of this.stood) if (up > 0 && !now.has(key)) { const [row, x] = key.split(' ').map(Number), b = this.all.find(o => o.row === row && (x - o.x) % LONG === 0)!; const mid = Math.random(); for (let n = 0; n < 3 + up; n++) { const at = x + 3 + (n % 3 ? Math.max(0, Math.min(1, mid + (Math.random() - .5) * .3)) : Math.random()) * (b.wide - 6); if (at > cam - 4 && at < cam + W + 4) this.v.bit(at, LINE + b.y + b.high - 1, (Math.random() - .5) * .9, -.6 - Math.random() * (.5 + up * .3), 20, WET[n % 4], .1); } }
    this.stood = now;
  }
  /** The upper edge of every row of boards, a step lighter than the wood: that is what the moon finds first when one of them stands up. */
  private lit(floor: HTMLCanvasElement | HTMLImageElement) {
    if (this.edges) return this.edges; const m = document.createElement('canvas'); m.width = LONG; m.height = floor.height / FINE; const g = m.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(floor, 0, 0, LONG, m.height);
    const p = g.getImageData(0, 0, LONG, m.height), n = new Uint32Array(p.data.buffer), lum = (c: number) => (c & 255) * .3 + (c >> 8 & 255) * .59 + (c >> 16 & 255) * .11, tones = [...new Set(n)].sort((a, b) => lum(a) - lum(b)), next = new Map(tones.map(c => [c, tones.find(o => lum(o) > lum(c) * 1.5 + 26) ?? tones[tones.length - 1]]));
    const out = new Uint32Array(n.length); for (const y of SEAMS.slice(0, -1)) for (let x = 0; x < LONG; x++) { let best = n[(y + 1) * LONG + x]; for (const k of [2, 3]) { const c = n[(y + k) * LONG + x]; if (lum(c) > lum(best)) best = c; } out[y * LONG + x] = next.get(best)!; }
    g.putImageData(new ImageData(new Uint8ClampedArray(out.buffer), LONG, m.height), 0, 0); return this.edges = m;
  }
  /** Before anything stands or lies on them. */
  paint(h: Heel, cam: number, floor: HTMLCanvasElement | HTMLImageElement) {
    const c = this.v.g; for (const [b, x, up] of this.loose(h, cam)) {
      const at = Math.round(x - cam), y = LINE + b.y; let from = ((x % LONG) + LONG) % LONG, dx = at, left = b.wide;
      while (left > 0) { const run = Math.min(left, LONG - from); c.drawImage(floor, from * FINE, b.y * FINE, run * FINE, b.high * FINE, dx, y - up, run, b.high); if (up > 0) c.drawImage(this.lit(floor), from, b.y, run, 1, dx, y - up, run, 1); dx += run; left -= run; from = 0; }
      c.fillStyle = BELOW; if (up < 0) { c.fillRect(at, y, b.wide, 1); continue; } c.fillRect(at, y + b.high - up, b.wide, up); c.fillRect(at - 1, y - up, 1, b.high); c.fillRect(at + b.wide, y - up, 1, b.high); if (up > 1) { c.fillStyle = THICK; c.fillRect(at, y + b.high - up, b.wide, 1); }
    }
  }
}
