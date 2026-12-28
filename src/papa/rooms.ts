// The three cells, seen from the side: what lies in the dark, what stands between them, and what is left of it once it has come down (den.ts).
import { DEN } from './kin';
import type { View } from './view';
import { STREET, type World } from './world';

/** The two broken pillars at the back and his door once somebody has opened it, in pixels: where they lie in den-gaps.webp, how wide they are, and where they belong in the painting. Only what has changed is in there. */
const GAPS = [{ from: 0, wide: 340, at: 560 }, { from: 340, wide: 334, at: 1296 }, { from: 674, wide: 160, at: 1960 }] as const;
/** The wall seen cut through, in den-wall.webp: six pictures of it as it breaks, what is left of each of the two under the ceiling, and the two heaps in front of them. */
const WALL = { wide: 196, high: 720, broken: 5, gone: 6 } as const, HEAP = { from: 1568, wide: 320, high: 96, low: 14 } as const;
/** The front edge of the hole in the floor, and how far behind the street it lies. */
export const HOLE = { edge: 247, back: 18 } as const;
/** In how many steps the light comes into a room, how dark each of them is, and how far it reaches at once when the wall bursts. The edge of the dark is torn, row by row. */
const STEPS = 7, SHADE = 'rgba(3,4,8,.44)', BURST = 62, ROW = 4, TORN = Array.from({ length: 97 }, (_, i) => Math.round(Math.sin(i * .31) * 9 + Math.sin(i * .83 + 2) * 6 + Math.sin(i * 2.7) * 4)), STONE = ['#4a5260', '#2c323e', '#6b7584', '#1a1e28'], LIME = ['#c9b691', '#8a7a5c', '#e8d9b4'];

export class Rooms {
  /** How long ago each wall was struck, in ticks. */
  private hit = [99, 99];
  constructor(private v: View) {}
  tick() { this.hit = this.hit.map(n => n + 1); }
  /** How much of each lamp is to be seen: the one in his cell, the hole over the boy's bed, the one at the way out. */
  lamps(w: World) { return w.den!.lit; }

  /** Dust runs down where somebody knocks, on whichever side of it he is. */
  knock(x: number, y: number, warm = false) { for (let i = 0; i < 5; i++) this.v.bit(x + (Math.random() - .5) * 8, y + Math.random() * 6, (Math.random() - .5) * .3, .3 + Math.random() * .4, 34, (warm ? LIME : STONE)[i % 3], .05); }
  struck(x: number) { this.hit[x < (DEN.walls[0] + DEN.walls[1]) / 2 ? 0 : 1] = 0; }
  /** The wall comes down, from the ceiling to the ground. */
  breach(x: number) {
    const v = this.v, y = STREET.top; for (let i = 0; i < 9; i++) { v.puff(x + (Math.random() - .5) * 110, y + 60 - i * 26, 50 + Math.random() * 40, 12 + Math.random() * 10, 'smoke', Math.random() * 6, (Math.random() - .5) * .9, -.15); }
    for (let i = 0; i < 6; i++) v.spray(x + (Math.random() - .5) * 60, 90 + i * 34, 22, STONE, (i % 2 ? 1 : -1) * .8, y + 10 + Math.random() * 70); v.flares.add('crush', x, y - 26, 3, 'smoke'); v.flares.add('land', x, y + 40, 3, 'smoke'); v.kick(x, y + 40, 1.4); v.kick(x, y + 40, -1.4); v.hush = Math.max(v.hush, .5);
  }

  /** The painting as it is by now, its wall and its floor, and which of its pieces are broken in it. */
  private readonly made: HTMLCanvasElement[] = []; private broken = '';
  /** Which of the three has changed: where a wall is down, its pillar at the back is broken too. */
  now(w: World) { const d = w.den!; return [d.open[0], d.open[1], /^(fight|free)$/.test(d.part)].map(Number).join(''); }
  /** The wall at the back, or the floor before it. What broke is broken in the painting itself: the light, the mist and the flash meet it like every other stone. */
  painting(w: World, floor = false): HTMLCanvasElement {
    const now = this.now(w), im = this.v.img['den-gaps'], all = [this.v.img['den-far'], this.v.img['den-floor']]; if (this.broken !== now) {
      this.broken = now; for (const [k, from] of all.entries()) { const m = this.made[k] ??= document.createElement('canvas'), g = m.getContext('2d')!; m.width = from.width; m.height = from.height; g.drawImage(from, 0, 0); for (const [i, p] of GAPS.entries()) if (now[i] === '1') g.drawImage(im, p.from, 0, p.wide, im.height, p.at, k ? -all[0].height : 0, p.wide, im.height); }
    }
    return this.made[+floor];
  }
  /** Nothing lies on the dark outside, no colour and no mist. */
  shut(w: World) { const d = w.den!, c = this.v.g, from = Math.round(-w.cam), to = Math.round((d.open[0] ? d.open[1] ? DEN.wide : DEN.walls[1] + WALL.wide / 4 : DEN.walls[0] + WALL.wide / 4) - w.cam); c.fillStyle = '#020306'; if (from > 0) c.fillRect(0, 0, from, 360); if (to < 640) c.fillRect(to, 0, 640 - to, 360); }
  /** The light runs in through the hole and drives the dark before it, one step after the other, each with a torn edge. */
  private flees(from: number, to: number, lit: number, gap = 12) {
    if (lit >= 1) return; const c = this.v.g, end = Math.min(652, to), k = 1 - (1 - lit) * (1 - lit); c.fillStyle = SHADE;
    for (let n = 0; n < STEPS; n++) { const x = from + BURST + k * (to - from) + n * (gap + lit * 40); if (x < end + 20) for (let y = 0; y < 360 / ROW; y++) { const at = Math.max(-12, Math.round(x + TORN[(y + n * 23) % TORN.length])); if (at < end) c.fillRect(at, y * ROW, end - at, ROW); } }
  }
  /** In front of everybody: the dark, and the walls. */
  over(w: World, seen: number) {
    if (seen <= 0) return; const d = w.den!, c = this.v.g, cam = w.cam, im = this.v.chill(w, this.v.img['den-wall']), dark = (from: number, to: number) => { c.fillStyle = '#030408'; c.fillRect(Math.round(from - cam), -12, Math.round(to - from), 384); };
    dark(-700, 0); dark(DEN.wide, DEN.wide + 700); for (const i of [0, 1] as const) if (!i || d.open[0]) { const to = i || !d.open[0] ? DEN.wide : DEN.walls[1]; if (d.open[i]) this.flees(DEN.walls[i] - cam, to - cam, d.lit[i + 1]); else if (d.blows[i]) this.flees(DEN.walls[i] - BURST - 26 - cam, to - cam, 0, 7); else dark(DEN.walls[i], to); } // through the first hole one sees nothing but the dark behind it
    for (const i of [0, 1] as const) {
      if (i && !d.open[0]) continue; const shake = this.hit[i] < 5 && !d.open[i] ? (this.hit[i] % 2 ? 1 : -1) : 0, x = DEN.walls[i] - cam - WALL.wide / 4 + shake, state = d.open[i] ? WALL.gone + i : Math.min(WALL.broken, Math.ceil(d.blows[i] * WALL.broken / d.most(i)));
      if (x > 700 || x < -160) continue; c.globalAlpha = seen; c.drawImage(im, state * WALL.wide, 0, WALL.wide, WALL.high, x, 0, WALL.wide / 2, 360); if (d.open[i]) c.drawImage(im, HEAP.from + i * HEAP.wide, WALL.high - HEAP.high, HEAP.wide, HEAP.high, DEN.walls[i] - cam - HEAP.wide / 4 - 6, 360 - HEAP.high / 2 + HEAP.low, HEAP.wide / 2, HEAP.high / 2); c.globalAlpha = 1;
    }
  }
}
