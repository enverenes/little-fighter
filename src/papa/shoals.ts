// The harpoons and the storm (tides.ts), as they are seen. Every drawing was made beforehand, with a hard edge and a few flat tones, and nothing soft is laid over it. The storm goes the way such things go: the place grows dark, the air runs together around him, a bolt goes into his blade and for a moment there is nothing of him but light; then the blade goes into the ground, and it strikes all around.
import { cast } from './glow';
import { SPEAR, STORM, type Bolt, type Spear } from './tides';
import type { View } from './view';
import { STREET, type World } from './world';

/** The sheets: how large a drawing is, how many lie side by side, and where in it the middle is or the ground. */
const SHEET = { harpoon: [128, 128, 16, 64, 64], gather: [112, 112, 9, 56, 56], bolt: [90, 276, 8, 45, 270], slam: [136, 116, 8, 67, 106], star: [119, 119, 4, 59, 59], winds: [136, 116, 4, 67, 106] } as const;
/** When the harpoons leave his hand, and where it is then. In the sheet they do so at its twelfth drawing. */
const HAND = { at: 10, x: 33, up: 42 } as const, LETS = 12, GATHERS = 26;
/** Ticks since he called the storm: when the bolt shows itself over him, when it is in his blade, until when he is one dark shape in it and then one bright one, and when his blade is in the ground. Where its point is until then. */
const CALL = { bolt: 9, hits: 13, dark: 16, bright: 20, falls: 24, x: -19, up: 84 } as const, FLAT = ['#17687a', '#f7fff8'] as const;
/** From which tick on each of the drawings is seen, and with the last number nothing any more. Of the wind and of the blow the half in front of him lies as many further on. */
const GATHER = [0, 4, 7, 10, 14], BOLT = [0, 2, 4, 7, 10, 13, 16, 20, 24], BURST = [0, 2, 4, 7, 10, 13, 16, 20, 24], SLAM = [0, 2, 4, 7, 10, 14, 18, 23, 28];
const WHITE = [0, 1, 2, 3, 5, 7, 9, 12], OPENS = [0, 1, 2, 4, 6, 8, 10, 13];
const frame = (l: readonly number[], t: number) => { let i = 0; while (i < l.length - 1 && l[i + 1] <= t) i++; return i; };
/** Turned so far, as it lies in the sheet: how far from straight up, and whether to the left. */
const lies = (a: number) => { const r = a * Math.PI / 180; return [Math.atan2(Math.sin(r), Math.abs(Math.cos(r))) * 180 / Math.PI + 90, Math.cos(r) < 0] as const; };

export class Shoals {
  private ends: { k: 'hit' | 'breaks'; x: number; s: number; a: number; t: number }[] = []; private calls = -1; private move = ''; private at: [number, number] = [0, 0]; private face = 1; /** Since when he calls the storm, and where he stood. */ private call = -1; private stood: [number, number] = [0, 0];
  constructor(private v: View) {}
  fresh() { this.ends = []; this.calls = this.call = -1; this.move = ''; }
  /** How dark the place behind them is to be: only while it is being drawn together, and until it strikes. */
  get dusk() { return this.call >= 0 && this.call < CALL.falls ? .58 : this.call >= 0 && this.call < 52 ? .3 : this.calls >= 0 && this.calls < 46 ? .42 : 0; }
  tick(w: World) {
    const h = w.hero; for (const q of this.ends) q.t++; this.ends = this.ends.filter(q => q.t < 16); for (const q of w.lent.tides.ends) this.ends.push({ ...q, t: 0 });
    if (h.move === 'lent1' && this.move !== 'lent1') { this.calls = LETS - HAND.at; this.face = h.face; } else if (this.calls > -99) this.calls++; if (this.calls > 90) this.calls = -99; if (h.move === 'lent1') this.at = [h.x + h.face * HAND.x, h.z - h.y - HAND.up];
    if (h.move === 'lent2' && this.move !== 'lent2') { this.call = 0; this.stood = [h.x, h.z - h.y]; this.face = h.face; } else if (this.call >= 0) this.call = h.move !== 'lent2' && this.call < CALL.hits || this.call > 60 ? -1 : this.call + (h.freeze > 0 ? 0 : 1); this.move = h.move;
  }
  private pic(name: keyof typeof SHEET, i: number, x: number, s: number, left = false, top = 999, /** So much of it below is left out. */ foot = 0) {
    const [w, tall, n, ax, ay] = SHEET[name], h = tall - foot, cut = Math.max(0, ay - top), c = this.v.g; c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(x), Math.round(STREET.top + s)); if (left) c.scale(-1, 1); c.drawImage(this.v.img[name], i % n * w, Math.floor(i / n) * tall + cut, w, h - cut, -ax, -ay + cut, w, h - cut); c.restore();
  }
  /** Which of its drawings it is after so many ticks. */
  private seen(name: keyof typeof SHEET, l: readonly number[], t: number, x: number, s: number, left: boolean, half = 0, top = 999, foot = 0) { if (t >= 0 && t < l[l.length - 1]) this.pic(name, half + frame(l, t), x, s, left, top, foot); }
  behind(w: World) {
    const q = w.lent.tides.from, t = this.call; if (t >= 0) this.seen('winds', GATHER, t, this.stood[0] - w.cam, this.stood[1], this.face < 0);
    if (q) this.seen('slam', SLAM, q.t, q.x - w.cam, q.s, q.dir < 0);
  }
  before(_: World) { return false; }
  over(w: World) {
    const c = this.v.g, cam = w.cam, h = w.hero, t = this.call, from = w.lent.tides.from, [hx, hs] = this.stood; for (const q of w.lent.tides.spears) if (q.t >= 0) this.spear(w, q);
    for (const q of this.ends) { const x = q.x - cam, [a, left] = lies(q.a); if (q.k === 'hit') { if (q.t < 5) cast(c, 'cold', x, STREET.top + q.s, 46, 46, .9 - q.t * .15); this.pic('harpoon', 136 + Math.max(0, Math.min(8, Math.round(a / 22.5))) * 8 + frame(WHITE, q.t), x, q.s, left); } else this.pic('harpoon', 208 + frame(OPENS, q.t), x, q.s); }
    if (this.calls >= 0 && this.calls < GATHERS) { const [x, s] = this.at; cast(c, 'cold', x - cam, STREET.top + s, 40, 40, this.calls < LETS ? .2 + this.calls * .05 : Math.max(0, .9 - (this.calls - LETS) * .09)); this.pic('gather', this.calls, x - cam, s, this.face < 0); }
    if (t >= 0) {
      const tx = hx + this.face * CALL.x - cam, ts = hs - CALL.up; if (t >= CALL.hits && t < CALL.bright && h.move === 'lent2') this.v.sprite('hero', this.v.shows(h, w), h.x - cam, STREET.top + h.z - h.y, h.face, FLAT[t < CALL.dark ? 0 : 1]);
      this.seen('winds', GATHER, t, hx - cam, hs, this.face < 0, 4); this.seen('bolt', BOLT, t - CALL.bolt, tx, ts, this.face < 0, 0, w.land ? this.room(w, hx + this.face * CALL.x, ts) : 999, 36);
      this.seen('star', BURST, t - CALL.hits, tx, ts, this.face < 0);
    }
    if (from) this.seen('slam', SLAM, from.t, from.x - cam, from.s, from.dir < 0, 8); for (const b of w.lent.tides.bolts) if (b.t >= 0) this.bolt(w, b);
  }
  /** How much room there is over a place. */
  private room(w: World, x: number, s: number) { let u = 0; while (u < STORM.tall && !w.land!.stone(x, -s + u)) u += 6; return u + 4; }
  private bolt(w: World, b: Bolt) { this.seen('bolt', BOLT, b.t, b.x - w.cam, b.s, b.n % 2 > 0, 0, b.top); }
  private spear(w: World, q: Spear) {
    const [a, left] = lies(q.a), i = Math.max(0, Math.min(16, Math.round(a / 11.25))), x = q.x - w.cam; cast(this.v.g, 'cold', x, STREET.top + q.s, 34, 26, q.st === 'flies' ? .7 : .4);
    const n = q.st === 'flies' ? 119 + i : q.st === 'sticks' ? q.u < 3 || q.u > SPEAR.sticks - 3 ? 34 + i : 51 + i * 4 + (q.u >> 1) % 4 : q.t < 2 ? i * 2 : q.t < 4 ? i * 2 + 1 : q.t < SPEAR.grows ? 34 + i : 51 + i * 4 + (q.t >> 2) % 4; this.pic('harpoon', n, x, q.s, left);
  }
  shines(w: World): [x: number, s: number, r: number, m: number][] {
    const { spears, bolts, from } = w.lent.tides, out: [number, number, number, number][] = spears.filter(q => q.t >= 0).map(q => [q.x, q.s, 48, .85]), t = this.call; for (const q of this.ends) out.push([q.x, q.s, 60, 1 - q.t / 16]);
    if (this.calls >= 0 && this.calls < GATHERS) out.push([this.at[0], this.at[1], 56, .9]); if (t >= 0 && t < CALL.hits + 20) out.push([this.stood[0], this.stood[1] - 50, t < CALL.hits ? 70 : 130, t < CALL.hits ? .6 : 1 - (t - CALL.hits) / 20]); if (from && from.t < 30) out.push([from.x, from.s - 20, 140, 1 - from.t / 30]);
    for (const b of bolts) { const u = b.t - STORM.strikes; if (u >= 0 && u < 16) out.push([b.x, b.s - 20, 90, 1 - u / 16], [b.x, b.s - 110, 70, 1 - u / 16]); } return out;
  }
}
