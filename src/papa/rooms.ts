// The three cells, seen from the side: what lies in the dark, what stands between them, and what is left of it once it has come down (den.ts).
import { DEN } from './kin';
import type { View } from './view';
import { STREET, type World } from './world';

/** The broken pillars behind everybody, in pixels: where they lie in den-gaps.webp, how wide they are, and where they belong in the painting. */
const GAPS = [{ from: 0, wide: 340, at: 560 }, { from: 344, wide: 334, at: 1296 }] as const;
/** His door once somebody has opened it, in the same picture. */
const DOOR = { from: 684, wide: 112, at: 1996 } as const;
/** The wall seen cut through, in den-wall.webp: six pictures of it as it breaks, one of what is left under the ceiling and on the ground, and the heap in front of it. */
const WALL = { wide: 196, high: 720, broken: 5, gone: 6 } as const, HEAP = { from: 1372, wide: 250, high: 90 } as const;
/** The front edge of the hole in the floor, and how far behind the street it lies. */
export const HOLE = { edge: 247, back: 18 } as const;
/** In how many steps the light comes into a room. */
const STEPS = 7, STONE = ['#4a5260', '#2c323e', '#6b7584', '#1a1e28'], LIME = ['#c9b691', '#8a7a5c', '#e8d9b4'];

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

  /** Behind everybody: where a wall is down, its pillar at the back is broken too. */
  under(w: World, seen: number) {
    if (seen <= 0) return; const d = w.den!, c = this.v.g, im = this.v.img['den-gaps']; c.globalAlpha = seen; if (/^(fight|free)$/.test(d.part)) c.drawImage(im, DOOR.from, 0, DOOR.wide, im.height, DOOR.at / 2 + this.v.pan, 0, DOOR.wide / 2, im.height / 2); for (const [i, g] of GAPS.entries()) if (d.open[i]) c.drawImage(im, g.from, 0, g.wide, im.height, g.at / 2 + this.v.pan, 0, g.wide / 2, im.height / 2); c.globalAlpha = 1;
  }
  /** Nothing lies on the dark outside, no colour and no mist. */
  shut(w: World) { const d = w.den!, c = this.v.g, from = Math.round(-w.cam), to = Math.round((d.open[0] ? d.open[1] ? DEN.wide : DEN.walls[1] + WALL.wide / 4 : DEN.walls[0] + WALL.wide / 4) - w.cam); c.fillStyle = '#020306'; if (from > 0) c.fillRect(0, 0, from, 360); if (to < 640) c.fillRect(to, 0, 640 - to, 360); }
  /** In front of everybody: the dark, and the walls. */
  over(w: World, seen: number) {
    if (seen <= 0) return; const d = w.den!, c = this.v.g, cam = w.cam, im = this.v.img['den-wall'], dark = (from: number, to: number, lit: number) => { const a = 1 - Math.round(lit * STEPS) / STEPS; if (a <= 0) return; c.fillStyle = `rgba(3,4,8,${a})`; c.fillRect(Math.round(from - cam), -12, Math.round(to - from), 384); };
    dark(-700, 0, 0); dark(DEN.wide, DEN.wide + 700, 0); dark(DEN.walls[0], d.open[0] ? DEN.walls[1] : DEN.wide, d.lit[1]); if (d.open[0]) dark(DEN.walls[1], DEN.wide, d.lit[2]);
    for (const i of [0, 1] as const) {
      if (i && !d.open[0]) continue; const shake = this.hit[i] < 5 && !d.open[i] ? (this.hit[i] % 2 ? 1 : -1) : 0, x = DEN.walls[i] - cam - WALL.wide / 4 + shake, state = d.open[i] ? WALL.gone : Math.min(WALL.broken, Math.ceil(d.blows[i] * WALL.broken / d.most(i)));
      if (x > 640 || x < -100) continue; c.globalAlpha = seen; c.drawImage(im, state * WALL.wide, 0, WALL.wide, WALL.high, x, 0, WALL.wide / 2, 360); if (d.open[i]) c.drawImage(im, HEAP.from, WALL.high - HEAP.high, HEAP.wide, HEAP.high, DEN.walls[i] - cam - HEAP.wide / 4 - 6, 360 - HEAP.high / 2 + 14, HEAP.wide / 2, HEAP.high / 2); c.globalAlpha = 1;
    }
  }
}
