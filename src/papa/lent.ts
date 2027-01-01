// What the sea lends him. None of it is his: every time he pays for it out of what burns in him, and then it comes out of the water to where he stands. Three harpoons, a ball of the deep (both in tides.ts), and what carries the lantern down there. What it looks like is in shoals.ts and spectres.ts.
import { isSmall, type Hit } from './moves';
import { Tides } from './tides';
import type { Actor, World } from './world';

export const LOANS = ['harpoons', 'undertow', 'beast'] as const;
export type Loan = typeof LOANS[number];
/** What each of them costs of his bar, which move of his calls it, its sign, and what the board by the fire calls it. */
export const LENT: Readonly<Record<Loan, { price: number; move: string; sign: string; name: string }>> = {
  harpoons: { price: 28, move: 'lent1', sign: 'i_harpoons', name: 'HARPOONS' }, undertow: { price: 40, move: 'lent2', sign: 'i_undertow', name: 'UNDERTOW' }, beast: { price: 68, move: 'lent3', sign: 'i_beast', name: 'THE ANGLER' },
};
/** BEAST: after so many ticks its jaws close. So far ahead of him they reach, so far up and down, and for how long it is still to be seen. */
export const BEAST = { bites: 33, from: -4, to: 176, up: 120, down: 34, lasts: 76, hit: { dmg: 64, from: 0, to: 0, depth: 0, push: 4.6, lift: 4.6, stop: 13, shake: 13, breaks: true } as Hit } as const;
/** Whoever keeps a place comes from down there himself: the sea does that much to him of what it does to others. */
export const KEEPERS = .7;
/** For so many ticks his bar shows that there isn't enough in it. */
const LACKS = 26;

/** Up and down is counted from the edge of the street, as in the picture: `s` is smaller the higher it is. */
export interface Beast { x: number; s: number; dir: 1 | -1; t: number }

export class Lent {
  beast: Beast | null = null; readonly tides = new Tides(this); /** How long ago he asked for more than he has. */ lack = 99; /** And for the next one. */ turned = 99; /** How often he has called for one. */ calls = 0;
  /** What is happening just now is its doing and not that of his arm. */ own = false; private soaked = new Map<number, number>();
  loan: Loan | null;
  constructor(readonly all: readonly Loan[] = [], loan?: Loan | null) { this.loan = loan && all.includes(loan) ? loan : all[0] ?? null; }
  /** What it costs him, or more than anybody has. */
  get price() { return this.loan ? LENT[this.loan].price : 999; }
  /** Whether the sea has touched somebody only just now. */
  wet(w: World, a: Actor) { return w.tick - (this.soaked.get(a.id) ?? -99) < 4; }
  /** Whether it has any place here at all: below in the well he has nothing. */
  here(w: World) { return !!this.loan && w.place !== 'pit'; }
  may(w: World) { return this.here(w) && !w.quiet && !w.great; }
  /** He calls. Nothing: there isn't enough in him. */
  calling(w: World): string | null {
    const l = LENT[this.loan!]; if (w.rage < l.price) { this.lack = 0; w.cue('fizz', w.hero.x, .7, .7); return null; }
    w.rage -= l.price; this.calls++; w.cue(this.loan === 'harpoons' ? 'lentcall' : this.loan === 'undertow' ? 'lentcast' : 'lentbeast', w.hero.x); return l.move;
  }
  /** The next one. */
  next(w: World, by = 1) { if (this.all.length < 2) return; this.loan = this.all[(this.all.indexOf(this.loan!) + by + this.all.length) % this.all.length]; this.turned = 0; w.cue('lentnext', w.hero.x, .94 + this.all.indexOf(this.loan) * .12); w.say({ k: 'loan', of: this.loan }); }
  /** His hand is open, or his blade has come down, or he has bent down far enough: now it comes. */
  comes(a: Actor) { if (a.move === LENT.harpoons.move) this.tides.calls(a); else if (a.move === LENT.undertow.move) this.tides.throws(a); else if (a.move === LENT.beast.move) this.beast = { x: a.x, s: a.z, dir: a.face, t: 0 }; }
  /** `clean`: nothing went into him, so no blood comes out. */
  strikes(w: World, b: Actor, hit: Hit, dir: number, clean = false) { const h = w.hero, still = h.freeze, n = w.beats.length; this.own = true; this.soaked.set(b.id, w.tick); const did = w.hurt(b, isSmall(b.who) ? hit : { ...hit, dmg: hit.dmg * KEEPERS }, h, dir); this.own = false; if (clean) for (const q of w.beats.slice(n)) if (q.k === 'spark' && q.kind === 'blood') q.kind = 'water'; if (!hit.lift || hit.stop < 9) h.freeze = still; return did; }
  /** Where the middle of somebody is. */
  middle(w: World, f: Actor): [number, number] { return [f.x, f.z - f.y - w.tall(f) * .5]; }
  tick(w: World) { this.lack++; this.turned++; if (this.beast) this.bites(w, this.beast); this.tides.tick(w); }
  private bites(w: World, b: Beast) {
    b.t++; if (b.t === BEAST.bites) {
      w.cue('lentbite', b.x + b.dir * 90); w.shake(13); w.kick(b.dir, 6); w.say({ k: 'lent', what: 'bite', x: b.x + b.dir * 96, s: b.s });
      for (const f of w.foes()) { const d = (f.x - b.x) * b.dir, half = w.half(f), s = f.z - f.y; if (f.hp <= 0 || f.move === 'dying' || d < BEAST.from - half || d > BEAST.to + half || s > b.s + BEAST.down || s < b.s - BEAST.up || !w.land && Math.abs(f.z - b.s) > 60) continue; this.strikes(w, f, BEAST.hit, b.dir); }
    }
    if (b.t > BEAST.lasts) this.beast = null;
  }
}
