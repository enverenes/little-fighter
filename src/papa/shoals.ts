// The harpoons and the ball of the deep (tides.ts), as they are seen. Every drawing was made beforehand: iron, wood and rope, dot by dot, and water that looks like water because somebody painted it. Whoever is in the ball is drawn between its two halves.
import { cast } from './glow';
import { ORB, SPEAR, type Orb, type Spear } from './tides';
import type { View } from './view';
import { STREET, type World } from './world';

/** The sheets: how large a drawing is, how many lie side by side, and where its middle is. */
const SHEET = { harpoon: [128, 128, 16, 64, 64], darts: [176, 176, 8, 88, 88], ball: [128, 128, 12, 64, 64], burst: [224, 200, 6, 112, 100], gather: [112, 112, 9, 56, 56] } as const;
/** When in each of his moves what has been drawn together turns white, and where it is then. In the sheet it does so at its twelfth drawing. */
const LEAVES: Readonly<Record<string, readonly [tick: number, x: number, up: number]>> = { lent1: [10, 33, 42], lent2: [10, 6, 82] }, LETS = 12, GATHERS = 26;
/** From when on the ball is over him, from when on his blade brings it down, and when it leaves. */
const HELD = { from: 11, falls: 18, goes: 24 } as const;
/** How many drawings there are of it while he holds it, while it swells, while it turns and while it closes, each for two ticks. So many further on lies its front half. */
const BALL = { held: 7, swells: 7, turns: 24, shuts: 4 } as const, FRONT = BALL.held + BALL.swells + BALL.turns + BALL.shuts;
/** Where in the harpoons' sheet each kind begins: how it comes to be, all white, hanging with its rope, going in, and breaking. Seventeen ways it can be turned, nine for the last two. */
const LIES = { born: 0, white: 51, hangs: 68, hit: 136, breaks: 208 } as const;
const HITS = [0, 1, 2, 3, 5, 7, 9, 12], BREAKS = [0, 1, 3, 5, 7, 10, 13, 16], BURSTS = [0, 2, 4, 6, 8, 10, 13, 16, 19, 22, 25, 28], DROPS = ['#bff0da', '#68cdbd', '#2f929a'];
const frame = (l: readonly number[], t: number) => { let i = 0; while (i < l.length - 1 && l[i + 1] <= t) i++; return i; };
/** Turned so far, as it lies in the sheet: how far from straight up, and whether to the left. */
const lies = (a: number) => { const r = a * Math.PI / 180; return [Math.atan2(Math.sin(r), Math.abs(Math.cos(r))) * 180 / Math.PI + 90, Math.cos(r) < -1e-6] as const; };

export class Shoals {
  private ends: { k: 'hit' | 'breaks' | 'bursts'; x: number; s: number; a: number; t: number }[] = []; private calls = -1; private move = ''; private at: [number, number] = [0, 0]; private face = 1; /** For how long he has held it. */ private held = -1;
  constructor(private v: View) {}
  fresh() { this.ends = []; this.calls = -1; this.move = ''; this.held = -1; }
  /** How dark the place behind them is to be: only while it is being drawn together, and until it strikes. */
  get dusk() { return this.calls >= 0 && this.calls < 46 ? .42 : 0; }
  tick(w: World) {
    const h = w.hero, l = LEAVES[h.move], q = w.lent.tides.orb; for (const e of this.ends) e.t++; this.ends = this.ends.filter(e => e.t < 32); for (const e of w.lent.tides.ends) { this.ends.push({ ...e, t: 0 }); if (e.k === 'bursts') this.sprays(e.x, e.s, 22, 5); }
    if (l && h.move !== this.move) { this.calls = LETS - l[0]; this.face = h.face; this.held = h.move === 'lent2' ? 0 : -1; } else { if (this.calls > -99) this.calls++; if (this.held >= 0) this.held = h.move === 'lent2' && this.held < HELD.goes - 1 ? this.held + 1 : -1; } this.move = h.move; if (this.calls > 90) this.calls = -99; if (l && this.calls < LETS + 4) this.at = [h.x + h.face * l[1], h.z - h.y - l[2]];
    if (q && q.t % 3 === 0 && q.st !== 'shuts') this.v.bit(q.x - q.dir * (q.r * .5 + Math.random() * 12), STREET.top + q.s + q.r * (.5 + Math.random() * .4), -q.dir * Math.random() * 1.2, .4 + Math.random(), 16 + Math.random() * 12, DROPS[q.t % 2 + 1], .16);
  }
  private sprays(x: number, s: number, n: number, v: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, d = v * (.5 + Math.random()); this.v.bit(x + Math.cos(a) * 24, STREET.top + s + Math.sin(a) * 20, Math.cos(a) * d, Math.sin(a) * d * .8 - 1.6, 26 + Math.random() * 24, DROPS[i % 3], .2); } }
  private pic(name: keyof typeof SHEET, i: number, x: number, s: number, left = false) {
    const [w, h, n, ax, ay] = SHEET[name], c = this.v.g; c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(x), Math.round(STREET.top + s)); if (left) c.scale(-1, 1); c.drawImage(this.v.img[name], i % n * w, Math.floor(i / n) * h, w, h, -ax, -ay, w, h); c.restore();
  }
  /** Which drawing of the ball it is that flies. */
  private turns(q: Orb) { return q.st === 'shuts' ? BALL.held + BALL.swells + BALL.turns + Math.min(BALL.shuts - 1, q.u >> 1) : q.t < ORB.swells ? BALL.held + Math.min(BALL.swells - 1, q.t >> 1) : BALL.held + BALL.swells + (q.t - ORB.swells >> 1) % BALL.turns; }
  /** While he holds it: which drawing, and where. It hangs at the point of his blade, and his blade brings it down. */
  private rests(w: World): [pic: number, x: number, s: number] | null {
    const h = w.hero, t = this.held; if (t < HELD.from) return null; const k = Math.max(0, (t - HELD.falls) / (HELD.goes - HELD.falls)), x = 6 + (ORB.ahead - 6) * k ** 1.3, up = 82 + (t - HELD.from) * .6 * (1 - k) + (ORB.up - 82) * k ** 2; return [Math.min(BALL.held - 1, t - HELD.from >> 1), h.x + h.face * x, h.z - h.y - up];
  }
  /** Its far half, with what turns in it: behind everybody. */
  behind(w: World) { const q = w.lent.tides.orb, r = this.rests(w); if (q) { cast(this.v.g, 'cold', q.x - w.cam, STREET.top + q.s, q.r * 1.7, q.r * 1.7, .5); this.pic('ball', this.turns(q), q.x - w.cam, q.s, q.dir < 0); } if (r) this.pic('ball', r[0], r[1] - w.cam, r[2], w.hero.face < 0); }
  /** Its near half: in front of whoever is in it, and behind him. */
  before(w: World) { const q = w.lent.tides.orb; if (q) this.pic('ball', FRONT + this.turns(q), q.x - w.cam, q.s, q.dir < 0); return !!q; }
  over(w: World) {
    const c = this.v.g, cam = w.cam, r = this.rests(w); if (r) this.pic('ball', FRONT + r[0], r[1] - cam, r[2], w.hero.face < 0); for (const q of w.lent.tides.spears) if (q.t >= 0) this.spear(w, q);
    for (const q of this.ends) {
      const x = q.x - cam, [a, left] = lies(q.a), i = Math.max(0, Math.min(8, Math.round(a / 22.5))) * 8;
      if (q.k === 'bursts') { if (q.t < 10) cast(c, 'cold', x, STREET.top + q.s, 110, 100, .9 - q.t * .09); if (q.t < BURSTS[11] + 3) this.pic('burst', frame(BURSTS, q.t), x, q.s, q.a < 0); }
      else if (q.k === 'hit') { if (q.t < 5) cast(c, 'cold', x, STREET.top + q.s, 46, 46, .9 - q.t * .15); if (q.t < 15) this.pic('harpoon', LIES.hit + i + frame(HITS, q.t), x, q.s, left); } else if (q.t < 19) this.pic('harpoon', LIES.breaks + i + frame(BREAKS, q.t), x, q.s, left);
    }
    if (this.calls >= 0 && this.calls < GATHERS) { const [x, s] = this.at; cast(c, 'cold', x - cam, STREET.top + s, 40, 40, this.calls < LETS ? .2 + this.calls * .05 : Math.max(0, .9 - (this.calls - LETS) * .09)); this.pic('gather', this.calls, x - cam, s, this.face < 0); }
  }
  private spear(w: World, q: Spear) {
    const [a, left] = lies(q.a), i = Math.max(0, Math.min(16, Math.round(a / 11.25))), x = q.x - w.cam; cast(this.v.g, 'cold', x, STREET.top + q.s, 42, 32, q.st === 'flies' ? .6 : .32);
    if (q.st === 'flies') this.pic('darts', i * 3 + (q.u >> 1) % 3, x, q.s, left); else if (q.st === 'sticks') this.pic('harpoon', q.u < 3 || q.u > SPEAR.sticks - 3 ? LIES.white + i : LIES.hangs + i * 4 + (q.u >> 1) % 4, x, q.s, left);
    else this.pic('harpoon', q.t < 6 ? LIES.born + i * 3 + (q.t >> 1) : q.t < SPEAR.grows + 1 ? LIES.white + i : LIES.hangs + i * 4 + (q.t >> 2) % 4, x, q.s, left);
  }
  shines(w: World): [x: number, s: number, r: number, m: number][] {
    const { spears, orb: o } = w.lent.tides, out: [number, number, number, number][] = spears.filter(q => q.t >= 0).map(q => [q.x, q.s, 48, .85]), r = this.rests(w); if (o) out.push([o.x, o.s, o.r * 2.2, 1]); if (r) out.push([r[1], r[2], 64, .9]);
    for (const q of this.ends) { const long = q.k === 'bursts' ? 30 : 16; if (q.t < long) out.push([q.x, q.s, q.k === 'bursts' ? 130 : 60, 1 - q.t / long]); } if (this.calls >= 0 && this.calls < GATHERS) out.push([this.at[0], this.at[1], 56, .9]); return out;
  }
}
