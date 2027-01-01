// What somebody has left behind still breathes. A cold smoke rises out of it, curls and tears, so that one sees from far off that something lies there. When his hand closes on it the smoke is drawn in, and what it was hangs over him for a moment before it is his.
import { cast } from './glow';
import { STREET, type World } from './world';
import type { View } from './view';

/** The sheet: so large is a drawing of the smoke and how many there are, and of the smoke that is drawn into a hand. Where it comes out of the ground, in a drawing. */
export const WISP = { w: 42, h: 72, n: 24, cols: 12, foot: 70, each: 4, s: 54, m: 14, pace: 2 } as const;
/** How high over his feet it then hangs, how long it takes to get there, how long it stays and how long it takes to sink into him. */
export const HELD = { high: 74, comes: 16, stays: 44, sinks: 14 } as const;
/** From how near one hears it, and how long it then says nothing. */
const CALLS = { near: 130, rests: 420 } as const;

export class Wisps {
  private gathers: { x: number; y: number; t: number }[] = []; private held: { pic: string; t: number; x: number; y: number }[] = []; private said = new Map<number, number>();
  constructor(private v: View) {}
  /** Something hangs over him at this moment. */ get shows() { return this.held.length > 0; }
  fresh() { this.gathers = []; this.held = []; this.said.clear(); }
  /** One thing that breathes: `x` and `y` in the picture, `id` so that no two of them breathe alike. */
  rises(w: World, x: number, y: number, id: number) {
    const t = this.v.time, i = Math.floor(t / WISP.each + Math.abs(id) * 7) % WISP.n, X = Math.round(x - WISP.w / 2), Y = Math.round(y - WISP.foot), c = this.v.g, d = Math.abs(w.cam + x - w.hero.x);
    if (d < CALLS.near && !w.scene && t - (this.said.get(Math.round(id)) ?? -9999) > CALLS.rests) { this.said.set(Math.round(id), t); w.cue('wisp', w.cam + x); }
    cast(c, 'cold', x, y - 4, 30 + Math.floor(t / 10) % 4, 15, .55); cast(c, 'cold', x, y - 26, 22, 34, .3); c.imageSmoothingEnabled = false; c.drawImage(this.v.img.wisp, i % WISP.cols * WISP.w, Math.floor(i / WISP.cols) * WISP.h, WISP.w, WISP.h, X, Y, WISP.w, WISP.h);
    // now and then something of it gets away
    if (t % 17 === Math.abs(Math.round(id)) % 17) this.v.bit(w.cam + x + (Math.random() - .5) * 14, y - 14 - Math.random() * 22, (Math.random() - .5) * .3, -.35 - Math.random() * .4, 46, Math.random() < .5 ? '#e8f4e8' : '#68969e', -.003);
  }
  /** His hand has closed on it. */
  closes(pic: string, x: number, y: number) { this.gathers.push({ x, y: pic ? y - 9 : y, t: 0 }); if (pic) this.held.push({ pic, t: 0, x, y }); }
  tick(w: World) { for (const g of this.gathers) g.t++; for (const q of this.held) q.t++; this.gathers = this.gathers.filter(g => g.t < WISP.m * WISP.pace); this.held = this.held.filter(q => { if (q.t < HELD.comes + HELD.stays + HELD.sinks) return true; const h = w.hero; this.gathers.push({ x: h.x, y: STREET.top + h.z - 34, t: 0 }); return false; }); }
  /** In front of everybody. */
  front(w: World) {
    const c = this.v.g, h = w.hero, top = STREET.top; c.imageSmoothingEnabled = false;
    for (const q of this.held) {
      const u = Math.min(1, q.t / HELD.comes), e = 1 - (1 - u) ** 3, s = Math.max(0, q.t - HELD.comes - HELD.stays) / HELD.sinks, high = top + h.z - (h.y ?? 0) - HELD.high - Math.round(Math.sin(q.t / 13) * 1.5), f = this.v.frames.props[q.pic], tall = f ? f[3] / 2 : 20, x = q.x + (h.x - q.x) * e - w.cam, y = q.y + (high - q.y) * e + s * s * (tall / 2 + 40);
      cast(c, 'cold', x, y - tall / 2, 20 + tall / 2, 20 + tall / 2, .3 * (1 - s)); this.v.props.piece(q.pic, x, y);
    }
    for (const g of this.gathers) { const i = Math.floor(g.t / WISP.pace); cast(c, 'cold', g.x - w.cam, g.y, 30, 30, .3); c.drawImage(this.v.img.wisp, i * WISP.s, WISP.h * 2, WISP.s, WISP.s, Math.round(g.x - w.cam - WISP.s / 2), Math.round(g.y - WISP.s / 2), WISP.s, WISP.s); }
  }
}
