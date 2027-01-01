// What he sees of himself in the corner: a stick the sea has worn smooth, bound to a glass float in a net, and smaller floats that hang from it by cords, as on what he once made for her. Glass fills with light from below; what is full can be let go. Everything swings when he is struck or takes something else in his hand.
// The pieces lie in buoy.webp, one pixel for each dot.
import type { View } from './view';

/** Where each piece lies: x, y, width, height. */
const AT = {
  big: [0, 0, 41, 54], shine: [42, 0, 35, 35], dull: [78, 0, 25, 33], warm: [104, 0, 25, 33], lit: [130, 0, 25, 33], cool: [156, 0, 25, 33], glint: [182, 0, 23, 23], i_harpoons: [206, 0, 15, 16], i_undertow: [222, 0, 15, 16], i_beast: [238, 0, 15, 16],
  bind: [0, 55, 5, 15], tip: [6, 55, 6, 13], life: [0, 71, 250, 12], bindS: [251, 71, 5, 10], rage: [0, 84, 120, 8], tipS: [121, 84, 6, 8],
} as const;
export type Bit = keyof typeof AT;
export const isBit = (s: string): s is Bit => s in AT;
/** In the small ones the glass begins so many dots below the top and is so high; its middle; and the middle of the large one. */
const BALL = { top: 7, high: 21, mid: 17 } as const, HEART = 28;
/** One dot is so many pixels. */
const D = 2;
/** For how long a float still shines after it has filled, and for how long they swing. */
const FULL = 16, SWINGS = 70;

/** One of the small ones: what is in it, how full it is, and since when it has been. */
export interface Float { sign: string; part: number; ready: boolean; /** Light of another kind: it isn't what burns in him that fills it. */ pale?: boolean; /** Just taken in his hand, so many ticks ago. */ taken?: number; /** Asked for, and there wasn't enough. */ lacks?: boolean }

export class Buoys {
  private full = new Map<string, number>(); private swing = 99; private way = 1; private t = 0;
  constructor(private readonly v: View) {}
  fresh() { this.full.clear(); this.swing = 99; this.t = 0; }
  /** Something has shaken the whole of it. */
  knocks(way = 1) { this.swing = 0; this.way = way; }
  tick() { this.t++; this.swing++; for (const [k, n] of this.full) this.full.set(k, n + 1); }
  /** One of them is full. At the very beginning nobody makes anything of it. */
  private fills(of: string) { const n = this.t < 40 ? 99 : 0; this.full.set(of, n); return n; }
  /** How far something hangs to the side at this moment, in whole dots, so far below where it is tied. */
  private sways(n: number, deep: number) { const s = this.swing < SWINGS ? this.way * 3.4 * Math.exp(-this.swing / 24) * Math.sin((this.swing - n * 3) / 6.5) : 0; return Math.round((s + .55 * Math.sin(this.t / 46 + n * 1.9)) * deep) * D; }
  /** A piece, or a part of it, with its upper left corner at x, y in pixels. */
  bit(c: CanvasRenderingContext2D, name: Bit, x: number, y: number, [l, t, w, h]: readonly [number, number, number, number] = [0, 0, AT[name][2], AT[name][3]]) { if (w > 0 && h > 0) c.drawImage(this.v.img.buoy, AT[name][0] + l, AT[name][1] + t, w, h, x + l * D, y + t * D, w * D, h * D); }
  icon(c: CanvasRenderingContext2D, name: Bit, x: number, y: number, times = 1) { const [X, Y, w, h] = AT[name]; c.drawImage(this.v.img.buoy, X, Y, w, h, Math.round(x - w * times), Math.round(y - h * times), w * D * times, h * D * times); }
  /** What he has in his hand. x: its middle. */
  large(c: CanvasRenderingContext2D, x: number, y: number, sign: string, taken = 99) {
    const o = this.sways(0, .7); this.bit(c, 'big', x - 41 + o, y); this.v.hud.icon(c, sign, x + o, y + HEART * D, taken < 5 ? 1.5 : 1); this.bit(c, 'shine', x - 35 + o, y + 11 * D);
  }
  /** The stick with the groove in it, so many pixels of groove, its left end at x. What fills the groove comes after this. */
  stick(c: CanvasRenderingContext2D, which: 'life' | 'rage', x: number, y: number, wide: number) { const n = Math.round(wide / D); this.bit(c, which, x, y, [0, 0, n, AT[which][3]]); this.bit(c, which === 'life' ? 'tip' : 'tipS', x + n * D, y); }
  /** And the rope round both its ends. */
  binds(c: CanvasRenderingContext2D, which: 'life' | 'rage', x: number, y: number, wide: number) { const b = which === 'life' ? 'bind' : 'bindS'; this.bit(c, b, x - 4, y - D); this.bit(c, b, x + Math.round(wide / D) * D - 6, y - D); }
  /** Only the glass, without a cord, its middle at x, y, and something in it. 0: blind, 1: he looks at it, 2: it glows. */
  glass(c: CanvasRenderingContext2D, x: number, y: number, sign: string, lit: 0 | 1 | 2) { this.bit(c, lit > 1 ? 'lit' : lit ? 'cool' : 'dull', x - 25, y - BALL.mid * D - D, [0, 5, 25, 25]); this.v.hud.icon(c, sign, x, y); this.bit(c, 'glint', x - 23, y - 12 * D + D); }
  /** One of the small ones, tied at x, y with a cord of so many dots. Says where its foot is. */
  small(c: CanvasRenderingContext2D, x: number, y: number, n: number, cord: number, f: Float) {
    const since = f.ready ? this.full.get(f.sign) ?? this.fills(f.sign) : (this.full.delete(f.sign), 99), o = this.sways(n + 1, 1), half = Math.round(o / 2 / D) * D, X = x - 25 + o, Y = y + cord * D; if (f.taken === 0) this.knocks(1);
    for (let i = 0; i < cord + 1; i++) { const q = i > cord / 2 ? o : half; c.fillStyle = i % 3 ? '#c0935e' : '#5a3d36'; c.fillRect(x - D + q, y + i * D, D, D); c.fillStyle = i % 3 ? '#5a3d36' : '#33222a'; c.fillRect(x + q, y + i * D, D, D); }
    this.bit(c, f.ready ? f.pale ? 'cool' : 'lit' : 'dull', X, Y); if (!f.ready) { const h = Math.round(BALL.high * Math.max(0, Math.min(1, f.part))), top = BALL.top + BALL.high - h; if (h > 0) { this.bit(c, f.pale ? 'cool' : 'warm', X, Y, [2, top, 21, h]); c.fillStyle = f.pale ? '#a9dccb' : '#ffd069'; const w = Math.round(Math.sqrt(Math.max(0, 100 - (top - BALL.mid) ** 2))) - 1; if (h < BALL.high - 1 && w > 0) c.fillRect(X + (12 - w) * D, Y + top * D, (w * 2 + 1) * D, D); } }
    const a = c.globalAlpha; if (!f.ready) c.globalAlpha = a * (f.lacks && this.t % 8 < 4 ? 1 : .6); this.v.hud.icon(c, f.sign, X + 25, Y + (BALL.mid + 1) * D); c.globalAlpha = a; this.bit(c, 'glint', X + D, Y + 6 * D);
    if (since < FULL) this.flares(c, X + 25, Y + BALL.mid * D + D, since); return Y + 33 * D;
  }
  /** It has just become full: a ring of sparks runs off the glass. */
  private flares(c: CanvasRenderingContext2D, x: number, y: number, t: number) { c.fillStyle = t < 4 ? '#fffbe2' : t < 9 ? '#ffd069' : '#dd7a20'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26, r = (12 + t * .8) * D, l = t < 5 ? 3 : t < 10 ? 2 : 1; for (let k = 0; k < l; k++) c.fillRect(Math.round((x + Math.cos(a) * (r - k * D)) / D) * D, Math.round((y + Math.sin(a) * (r - k * D)) / D) * D, D, D); } }
}
