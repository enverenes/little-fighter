// What the sea lends him. None of it is his: every time he pays for it out of what burns in him, and then it comes out of the water to where he stands. Three small lights, a breaker, and what carries the lantern down there. What it looks like is in spectres.ts.
import { isSmall, type Hit } from './moves';
import { Tides } from './tides';
import type { Actor, World } from './world';

export const LOANS = ['lights', 'breaker', 'beast'] as const;
export type Loan = typeof LOANS[number];
/** What each of them costs of his bar, which move of his calls it, its sign, and what the board by the fire calls it. */
export const LENT: Readonly<Record<Loan, { price: number; move: string; sign: string; name: string }>> = {
  lights: { price: 28, move: 'lent1', sign: 'i_lights', name: 'LITTLE LIGHTS' }, breaker: { price: 40, move: 'lent2', sign: 'i_breaker', name: 'BREAKER' }, beast: { price: 68, move: 'lent3', sign: 'i_beast', name: 'THE ANGLER' },
};
/** LIGHTS: how many, how many ticks one leaves his hand after the other, for how long each of them only drifts, how fast it swims then, how sharply it turns, how far away it still finds somebody and how high above or below him, and how long it looks for them. */
export const LIGHTS = { n: 3, each: 5, drifts: 13, fast: 9.2, turns: .15, far: 340, high: 170, lasts: 110, hit: { dmg: 9, from: 0, to: 0, depth: 0, push: 1.6, stop: 3, shake: 3 } as Hit } as const;
/** BREAKER: where it rises ahead of him, in how many ticks, for how many more and how fast it rolls, how wide it is, and for how long it falls apart. Where its lip comes down, so long after it has begun to fall, it strikes once more. What it is worth on whoever stands in its way. */
export const BREAKER = { ahead: 50, rises: 15, rolls: 26, fast: 6.6, back: 46, front: 44, falls: 30, lands: 5, reach: 104, step: 24, hit: { dmg: 21, from: 0, to: 0, depth: 0, push: 7, lift: 3.8, stop: 4, shake: 6, breaks: true } as Hit } as const;
/** BEAST: after so many ticks its jaws close. So far ahead of him they reach, so far up and down, and for how long it is still to be seen. */
export const BEAST = { bites: 33, from: -4, to: 176, up: 120, down: 34, lasts: 76, hit: { dmg: 64, from: 0, to: 0, depth: 0, push: 4.6, lift: 4.6, stop: 13, shake: 13, breaks: true } as Hit } as const;
/** Whoever keeps a place comes from down there himself: the sea does that much to him of what it does to others. */
export const KEEPERS = .7;
/** For so many ticks his bar shows that there isn't enough in it. */
const LACKS = 26;

/** Up and down is counted from the edge of the street, as in the picture: `s` is smaller the higher it is. */
export interface Light { x: number; s: number; vx: number; vs: number; t: number; wait: number; foe: number; seed: number; way: [number, number][] }
export interface Breaker { x: number; s: number; dir: 1 | -1; t: number; /** When it began to fall apart. */ broke: number; /** Whether it was a wall or an edge that made it fall. */ cut?: boolean; struck: number[] }
export interface Beast { x: number; s: number; dir: 1 | -1; t: number }

export class Lent {
  lights: Light[] = []; breaker: Breaker | null = null; beast: Beast | null = null; /** How long ago he asked for more than he has. */ lack = 99; /** And for the next one. */ turned = 99; /** How often he has called for one. */ calls = 0;
  /** In which shape each of them comes: 0 as it always was, the others in tides.ts. */ readonly kinds = { lights: 0, breaker: 0 }; readonly tides = new Tides(this);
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
    w.rage -= l.price; this.calls++; if (this.loan === 'lights') w.say({ k: 'lent', what: 'palm', x: w.hero.x, s: 0 }); w.cue(this.loan === 'lights' ? 'lentlight' : this.loan === 'breaker' ? 'lentwave' : 'lentbeast', w.hero.x); return l.move;
  }
  /** The next one. */
  next(w: World, by = 1) { if (this.all.length < 2) return; this.loan = this.all[(this.all.indexOf(this.loan!) + by + this.all.length) % this.all.length]; this.turned = 0; w.cue('lentnext', w.hero.x, .94 + this.all.indexOf(this.loan) * .12); w.say({ k: 'loan', of: this.loan }); }
  /** His hand is open, or his blade is in the stones, or he has bent down far enough: now it comes. */
  comes(w: World, a: Actor) {
    const s = a.z - a.y, dir = a.face; if (a.move === LENT.lights.move && this.kinds.lights > 1) this.tides.lights(w, a, this.kinds.lights); else if (a.move === LENT.breaker.move && this.kinds.breaker) { this.tides.wave(w, a, this.kinds.breaker); w.shake(5); }
    else if (a.move === LENT.lights.move) { for (let i = 0; i < LIGHTS.n; i++) this.lights.push({ x: a.x + dir * 33, s: s - 40, vx: dir * [5.4, -.6, -5.2][i], vs: [-2.6, -6.2, -4.4][i], t: 0, wait: i * LIGHTS.each, foe: 0, seed: w.tick + i * 31, way: [] }); }
    else if (a.move === LENT.breaker.move) { this.breaker = { x: a.x + dir * BREAKER.ahead, s: a.z, dir, t: 0, broke: 0, struck: [] }; w.shake(7); }
    else if (a.move === LENT.beast.move) this.beast = { x: a.x, s: a.z, dir, t: 0 };
  }
  strikes(w: World, b: Actor, hit: Hit, dir: number) { const h = w.hero, still = h.freeze; this.own = true; this.soaked.set(b.id, w.tick); const did = w.hurt(b, isSmall(b.who) ? hit : { ...hit, dmg: hit.dmg * KEEPERS }, h, dir); this.own = false; if (!hit.lift || hit.stop < 9) h.freeze = still; return did; }
  /** Where the middle of somebody is. */
  middle(w: World, f: Actor): [number, number] { return [f.x, f.z - f.y - w.tall(f) * .5]; }
  /** Those it can find, the nearest first. */
  private finds(w: World, x: number, s: number, far: number) { return w.foes().filter(f => f.hp > 0 && f.move !== 'dying' && !w.now(f).gone).map(f => { const [u, v] = this.middle(w, f); return { f, d: Math.hypot(u - x, v - s), v: Math.abs(v - s), u }; }).filter(q => q.d < far && q.v < LIGHTS.high).sort((a, b) => a.d - b.d); }

  tick(w: World) {
    this.lack++; this.turned++; if (this.lights.length) this.swim(w); if (this.breaker) this.rolls(w, this.breaker); if (this.beast) this.bites(w, this.beast); this.tides.tick(w);
  }
  private swim(w: World) {
    const taken = this.lights.map(l => l.foe);
    for (const l of this.lights) {
      if (l.wait-- > 0) continue; l.t++; l.way.unshift([l.x, l.s]); if (l.way.length > 13) l.way.pop();
      if (l.t > LIGHTS.drifts) {
        let f = w.foes().find(f => f.id === l.foe && f.hp > 0 && f.move !== 'dying'); if (!f) { const near = this.finds(w, l.x, l.s, LIGHTS.far), own = near.find(q => !taken.includes(q.f.id)) ?? near[0]; f = own?.f; l.foe = f?.id ?? 0; taken.push(l.foe); }
        const [x, s] = f ? this.middle(w, f) : [l.x + w.hero.face * 120, l.s + Math.sin(l.t / 7 + l.seed) * 60], d = Math.hypot(x - l.x, s - l.s) || 1, v = Math.min(LIGHTS.fast, 3.2 + (l.t - LIGHTS.drifts) * .28), k = Math.min(.5, LIGHTS.turns + (l.t - LIGHTS.drifts) * .006);
        l.vx += ((x - l.x) / d * v - l.vx) * k; l.vs += ((s - l.s) / d * v - l.vs) * k;
        if (f && Math.abs(x - l.x) < w.half(f) * .7 + 5 && Math.abs(s - l.s) < w.tall(f) * .5 + 4) { this.bursts(w, l, f); continue; }
      } else { l.vx *= .93; l.vs = l.vs * .9 + .02; }
      l.x += l.vx; l.s += l.vs; if (l.t > LIGHTS.lasts) this.bursts(w, l, null);
    }
    this.lights = this.lights.filter(l => l.t < 900);
  }
  private bursts(w: World, l: Light, f: Actor | null) { l.t = 999; w.say({ k: 'lent', what: 'burst', x: l.x, s: l.s, vx: l.vx, vs: l.vs }); w.cue('lentburst', l.x, .94 + w.rand() * .14, f ? 1 : .5); if (f) this.strikes(w, f, LIGHTS.hit, Math.sign(l.vx) || w.hero.face); }
  /** What it stands on, so many steps further on: nothing if the ground ends there or a wall begins. */
  ground(w: World, b: { s: number }, x: number): number | null {
    if (!w.land) return x < 20 || x > w.wide - 20 ? null : b.s; const at = w.land.under(x, -b.s + BREAKER.step, 6); return at < -b.s - BREAKER.step * 1.6 || w.land.stone(x, at + 30) ? null : -at;
  }
  private rolls(w: World, b: Breaker) {
    b.t++; if (b.t - b.broke > BREAKER.falls && b.broke) { this.breaker = null; return; } const u = b.broke ? b.t - b.broke : 0; if (u === BREAKER.lands) { w.cue('lentcrash', b.x + b.dir * 60); w.shake(9); w.say({ k: 'lent', what: 'crash', x: b.x + b.dir * (b.cut ? 34 : 76), s: b.s }); }
    if (b.t > BREAKER.rises && !u) { const x = b.x + b.dir * BREAKER.fast, s = this.ground(w, b, x + b.dir * 30); if (s === null || b.t > BREAKER.rises + BREAKER.rolls) { b.broke = b.t; b.cut = s === null; } else { b.x = x; b.s += Math.max(-4, Math.min(5, s - b.s)); } }
    if (b.t < BREAKER.rises - 6 || u && (u < BREAKER.lands || u > BREAKER.lands + 8)) return; const back = u ? 0 : BREAKER.back, front = u ? b.cut ? 50 : BREAKER.reach : BREAKER.front;
    for (const f of w.foes()) { if (b.struck.includes(f.id) || f.hp <= 0 || f.move === 'dying') continue; const d = (f.x - b.x) * b.dir, half = w.half(f); if (d < -back - half || d > front + half || f.z - f.y > b.s + 30 || f.z - f.y < b.s - 104 || !w.land && Math.abs(f.z - b.s) > 34) continue; if (this.strikes(w, f, BREAKER.hit, b.dir)) { b.struck.push(f.id); w.cue('splash', f.x, 1, .6); } }
  }
  private bites(w: World, b: Beast) {
    b.t++; if (b.t === BEAST.bites) {
      w.cue('lentbite', b.x + b.dir * 90); w.shake(13); w.kick(b.dir, 6); w.say({ k: 'lent', what: 'bite', x: b.x + b.dir * 96, s: b.s });
      for (const f of w.foes()) { const d = (f.x - b.x) * b.dir, half = w.half(f), s = f.z - f.y; if (f.hp <= 0 || f.move === 'dying' || d < BEAST.from - half || d > BEAST.to + half || s > b.s + BEAST.down || s < b.s - BEAST.up || !w.land && Math.abs(f.z - b.s) > 60) continue; this.strikes(w, f, BEAST.hit, b.dir); }
    }
    if (b.t > BEAST.lasts) this.beast = null;
  }
}
