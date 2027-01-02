// What comes when he calls (lent.ts), as it is seen: the beast, of which only the lantern is still warm, the water under his boots when he leaps out of the air, and the iron when he meets a blow. The harpoons and the storm are in shoals.ts. All of it has the colours of deep water, so that one always knows what is his and what is lent.
import { cast } from './glow';
import { BEAST, type Beast } from './lent';
import { Shoals } from './shoals';
import type { View } from './view';
import { STREET, type World } from './world';

/** The sheets: how large a drawing is, how many lie side by side, and where in it the ground is. */
const GHOST = { w: 236, h: 212, cols: 7, x: 108, foot: 190 } as const, CELL = 128, HOOP = { x: 64, y: 59, lasts: 22 } as const, MET = { x: 64, y: 64, lasts: 27, /** From his hands up to where the iron meets. */ up: 20 } as const;
/** From which tick on each of their eight drawings is seen. */
const RUNS = [0, 2, 4, 7, 10, 13, 16, 19], RINGS = [0, 2, 5, 8, 11, 15, 19, 23], nth = (l: readonly number[], t: number) => { let i = 0; while (i < l.length - 1 && l[i + 1] <= t) i++; return i; };
/** The beast, drawing by drawing, and for how many ticks each. Before the white one it opens its jaws, after it it comes apart. */
const SEEN = [4, 3, 3, 3, 3, 3, 2, 2, 3, 7, 2, 3, 4, 5, 4, 4, 4, 4, 4, 4, 4], BITTEN = 10;
const TONES = ['#eafcf6', '#9fe3dc', '#4fb0b6', '#24798c'] as const;

export class Spectres {
  /** What came up under his boots when he leapt out of the air. */ private hoops: { x: number; s: number; t: number }[] = []; /** Where he met a blow. */ private met: { x: number; s: number; t: number; face: number }[] = [];
  /** How dark it gets behind everybody while the beast is there. */ dark = 0;
  /** The iron he has just met is all the light there is on his blade. */ rings = false;
  private shoals: Shoals;
  constructor(private v: View) { this.shoals = new Shoals(v); }
  fresh() { this.shoals.fresh(); this.hoops = []; this.met = []; this.rings = false; this.dark = 0; }
  meets(x: number, s: number, face: number) { this.met.push({ x, s: s - MET.up, t: -1, face }); }
  says(what: 'bite' | 'hoop', x: number, s: number) {
    const v = this.v, y = STREET.top + s;
    if (what === 'hoop') { this.hoops.push({ x, s, t: -1 }); for (let i = 0; i < 9; i++) v.bit(x + (Math.random() - .5) * 26, y + 3, (Math.random() - .5) * 3.4, .6 + Math.random() * 1.8, 18 + Math.random() * 18, TONES[i % 3], .12); return; }
    for (let i = 0; i < 26; i++) v.bit(x + (Math.random() - .5) * 90, y - 20 - Math.random() * 70, (Math.random() - .5) * 4.5, -Math.random() * 3, 26 + Math.random() * 26, TONES[i % 4], .07);
  }
  tick(w: World) {
    const b = w.lent.beast; for (const q of this.hoops) q.t++; this.hoops = this.hoops.filter(q => q.t < HOOP.lasts); for (const q of this.met) q.t++; this.met = this.met.filter(q => q.t < MET.lasts); this.rings = this.met.length > 0 && w.hero.move === 'block'; this.shoals.tick(w); const want = b && b.t < BEAST.bites ? .5 : this.shoals.dusk; this.dark += Math.max(-.09, Math.min(.05, want - this.dark));
  }
  /** How it is drawn so many ticks after he called: which drawing, and how far it has come. */
  private beast(b: Beast): [pic: number, ahead: number, up: number] {
    let i = 0, t = b.t; while (i < SEEN.length - 1 && t >= SEEN[i]) t -= SEEN[i++]; const near = Math.min(1, b.t / 19), back = i === 9 ? -7 * Math.min(1, t / 4) : 0, leaps = i >= BITTEN ? 1 : 0, rest = i > BITTEN ? 1 - (1 - Math.min(1, (b.t - BEAST.bites) / 12)) ** 2 : 0;
    return [i, -46 + 52 * (1 - (1 - near) ** 2) + back + leaps * 44 + rest * 10, i < 5 ? Math.round((1 - near) * 12) : 0];
  }
  private ghost(w: World, b: Beast) {
    const c = this.v.g, [i, ahead, down] = this.beast(b), x = Math.round(b.x - w.cam + b.dir * ahead), y = Math.round(STREET.top + b.s + down); if (b.t < 1) return; const lx = x + b.dir * 84, ly = y - 166;
    if (i < BITTEN + 4) cast(c, 'fire', lx, ly + (i > 7 ? 2 : 0), 46 + Math.floor(this.v.time / 4) % 3 * 3, 46, i < 2 ? .9 : .6); if (i > 2 && i < 16) cast(c, 'cold', x + b.dir * 20, y - 70, 120, 90, i === BITTEN ? 1 : .35);
    c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); if (b.dir < 0) c.scale(-1, 1); c.drawImage(this.v.img.beast, i % GHOST.cols * GHOST.w, Math.floor(i / GHOST.cols) * GHOST.h, GHOST.w, GHOST.h, -GHOST.x, -GHOST.foot, GHOST.w, GHOST.h); c.restore();
  }
  /** The far side of the water runs behind him and the near one in front. */
  private hoop(w: World, q: { x: number; s: number; t: number }, from: number, to: number) { const c = this.v.g, i = nth(RUNS, q.t); c.imageSmoothingEnabled = false; c.drawImage(this.v.img.hoop, i % 4 * CELL, (i >> 2) * CELL + from, CELL, to - from, Math.round(q.x - w.cam) - HOOP.x, Math.round(STREET.top + q.s) - HOOP.y + from, CELL, to - from); }
  /** Behind everybody: the beast until it bites. */
  behind(w: World) {
    this.shoals.behind(w);
    for (const q of this.hoops) this.hoop(w, q, 0, HOOP.y);
    const b = w.lent.beast; if (b && this.beast(b)[0] < BITTEN) this.ghost(w, b);
  }
  /** In front of whoever it is for, and behind him. Says whether there was anything, because then he has to be drawn once more. */
  before(w: World) { const b = w.lent.beast, any = !!b && this.beast(b)[0] >= BITTEN; if (any) this.ghost(w, b); return this.shoals.before(w) || any; }
  /** Where it is dark what comes to him is the only light beside his own: where it is, how wide and how bright it shines. */
  shines(w: World): [x: number, s: number, r: number, m: number][] {
    const b = w.lent.beast, out: [number, number, number, number][] = this.hoops.map(q => [q.x, q.s, 52, .8 * (1 - Math.max(0, q.t) / HOOP.lasts)]); for (const q of this.met) out.push([q.x, q.s, 90, 1 - Math.max(0, q.t) / MET.lasts]); if (b) { const [i, ahead] = this.beast(b), m = Math.min(1, b.t / 12) * Math.max(0, Math.min(1, (BEAST.lasts - b.t) / 22)); out.push([b.x + b.dir * (ahead + 84), b.s - 166, 80, m], [b.x + b.dir * (ahead + 20), b.s - 70, i > 2 ? 128 : 70, m]); } return [...out, ...this.shoals.shines(w)];
  }
  /** In front of everybody. */
  over(w: World) {
    this.shoals.over(w); for (const q of this.hoops) this.hoop(w, q, HOOP.y, CELL);
    for (const q of this.met) { const c = this.v.g, i = nth(RINGS, q.t); c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(q.x - w.cam), Math.round(STREET.top + q.s)); if (q.face < 0) c.scale(-1, 1); c.drawImage(this.v.img.parry, i % 4 * CELL, (i >> 2) * CELL, CELL, CELL, -MET.x, -MET.y, CELL, CELL); c.restore(); }
  }
}
