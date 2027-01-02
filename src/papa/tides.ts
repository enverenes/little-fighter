// What he throws of what the sea lends him (lent.ts): three harpoons that find their way by themselves, and a storm that strikes down around him. What they look like is in shoals.ts.
import type { Hit } from './moves';
import type { Lent } from './lent';
import type { Actor, World } from './world';

const blow = (dmg: number, push: number, lift: number, stop: number, shake: number, breaks = false): Hit => ({ dmg, from: 0, to: 0, depth: 0, push, ...(lift ? { lift } : {}), stop, shake, ...(breaks ? { breaks } : {}) }) as Hit;
/** THE HARPOONS: where they hang over him, when the first goes and how long after it the next, how fast, how long they stick, and how far they see. */
export const SPEAR = { at: [[-34, -98], [-4, -118], [28, -104]], each: 4, grows: 7, goes: 25, then: 6, fast: 21, sticks: 15, far: 360, high: 220, hit: blow(9, 1.4, 0, 4, 4) } as const;
/** THE STORM: how far ahead of him his blade goes into the ground, when after that the first bolt comes down and how long after it the next, how many at most are meant for somebody, and how far around he sees them. In between it strikes the bare ground, so far from him to both sides. A bolt is announced, and after so many ticks it strikes, so wide; and for so long it is to be seen. */
export const STORM = { ahead: 46, first: 5, each: 5, most: 5, far: 270, high: 150, ground: [84, 158, 232], apart: 46, strikes: 4, wide: 22, lasts: 24, tall: 262, hit: blow(24, 3.4, 2.4, 6, 9, true) } as const;

/** `s` is smaller the higher it is, as in lent.ts. `a`: how far it is turned, in degrees. `st`: what it is doing just now, and `u` since when. */
export interface Spear { x: number; s: number; dir: 1 | -1; /** Less than 0: not yet. */ t: number; n: number; vx: number; vs: number; a: number; foe: number; st: 'waits' | 'flies' | 'sticks'; u: number; dx: number; ds: number }
/** `t` less than 0: not yet. `top`: how much of it there is room for. `who`: for whom it is, or 0. */
export interface Bolt { x: number; s: number; t: number; n: number; who: number; top: number }

export class Tides {
  spears: Spear[] = []; bolts: Bolt[] = []; /** Where his blade went in just now. */ from: { x: number; s: number; dir: 1 | -1; t: number } | null = null; private struck = new Set<number>();
  /** What came to an end just now, for whoever draws it. */ ends: { k: 'hit' | 'breaks'; x: number; s: number; a: number }[] = [];
  constructor(private lent: Lent) {}
  get any() { return this.spears.length > 0 || !!this.from; }
  storms(a: Actor) { this.from = { x: a.x + a.face * STORM.ahead, s: a.z, dir: a.face, t: 0 }; this.bolts = []; this.struck.clear(); }
  calls(a: Actor) { for (let i = 0; i < SPEAR.at.length; i++) this.spears.push({ x: a.x + a.face * 33, s: a.z - a.y - 42, dir: a.face, t: -i * SPEAR.each, n: i, vx: 0, vs: 0, a: 0, foe: 0, st: 'waits', u: 0, dx: 0, ds: 0 }); }

  tick(w: World) { this.ends = []; for (const q of this.spears) if (q.t++ >= 0) this.spear(w, q); this.spears = this.spears.filter(q => q.t < 900); this.thunder(w); }

  /** Whom it strikes, the nearest first, and the bare ground between them. */
  private looks(w: World) {
    const h = w.hero, l = w.foes().filter(f => f.hp > 0 && f.move !== 'dying' && !w.now(f).gone && Math.abs(f.x - h.x) < STORM.far && Math.abs(f.z - f.y - h.z) < STORM.high && this.sees(w, h.x, h.z - h.y - 44, f)).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)).slice(0, STORM.most).map(f => ({ x: f.x, who: f.id }));
    for (const d of STORM.ground) for (const k of [1, -1]) { const x = h.x + k * d; if (l.every(q => Math.abs(q.x - x) > STORM.apart) && (!w.land || w.land.clear(h.x, 44 - h.z, x, 44 - h.z))) l.push({ x, who: 0 }); }
    let last = -99, n = -1; for (const q of l.sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))) { const d = Math.abs(q.x - h.x); if (d - last > 9) n++; last = d; const b: Bolt = { x: q.x, s: h.z, t: -STORM.first - n * STORM.each, n: this.bolts.length, who: q.who, top: STORM.tall }; if (this.stands(w, b, h.z)) this.bolts.push(b); }
  }
  /** Where it comes down to, and from how high. Nothing: there is no ground. */
  private stands(w: World, b: Bolt, s: number) { if (!w.land) return true; const at = w.land.under(b.x, -s + 30, 6); if (!Number.isFinite(at) || Math.abs(at + s) > STORM.high) return false; b.s = -at; let u = 44; while (u < STORM.tall && !w.land.stone(b.x, at + u)) u += 6; b.top = Math.min(u + 4, STORM.tall); return true; }
  private thunder(w: World) {
    const q = this.from; if (!q) return; if (q.t++ === 0) { w.cue('lentslam', q.x); w.shake(10); this.looks(w); }
    for (const b of this.bolts) {
      b.t++; const f = b.who ? w.foes().find(o => o.id === b.who) : undefined; if (f && f.hp > 0 && b.t <= STORM.strikes) { b.x = f.x; this.stands(w, b, f.z - f.y); } if (b.t !== STORM.strikes) continue; w.cue('lentbolt', b.x, .94 + b.n % 3 * .06, b.who ? 1 : .6); w.shake(b.who ? 8 : 4);
      for (const o of w.foes()) { if (o.hp <= 0 || o.move === 'dying' || w.now(o).gone || this.struck.has(o.id)) continue; const s = o.z - o.y; if (Math.abs(o.x - b.x) > STORM.wide + w.half(o) * .6 || s - w.tall(o) > b.s + 8 || s < b.s - b.top || !w.land && !b.who && Math.abs(o.z - b.s) > 40) continue; this.struck.add(o.id); this.lent.strikes(w, o, STORM.hit, Math.sign(o.x - w.hero.x) || q.dir, true); }
    }
    this.bolts = this.bolts.filter(b => b.t < STORM.lasts); if (q.t > 34 && !this.bolts.length) this.from = null;
  }

  private sees(w: World, x0: number, s0: number, f: Actor) { const [x, s] = this.lent.middle(w, f); return !w.land || w.land.clear(x0, -s0, x, -s); }
  /** Whom it is meant for: everybody gets one before anybody gets two. */
  private whom(w: World, q: Spear): Actor | undefined {
    const l = w.foes().filter(f => f.hp > 0 && f.move !== 'dying' && !w.now(f).gone && Math.abs(f.x - w.hero.x) < SPEAR.far && Math.abs(f.z - f.y - q.s) < SPEAR.high + 60 && (q.st === 'flies' || this.sees(w, q.x, q.s, f))), had = l.find(f => f.id === q.foe); if (had) return had; const n = (f: Actor) => this.spears.filter(o => o !== q && o.foe === f.id).length; return l.sort((a, b) => n(a) - n(b) || Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x))[0];
  }
  /** Where it hangs over him. Under a low ceiling it is nearer to him. */
  private hangs(w: World, q: Spear): [number, number] {
    const h = w.hero, [dx, up] = SPEAR.at[q.n], s = h.z - h.y; for (let k = 1; ; k -= .15) { const x = h.x + q.dir * dx * k, y = s - 40 + (up + 40) * k; if (k < .2 || !w.land || w.land.clear(h.x, 40 - s, x, 8 - y) && !w.land.stone(x, 8 - y)) return [x, y]; }
  }
  private aims(w: World, q: Spear): [number, number, Actor | undefined] { const f = this.whom(w, q); q.foe = f?.id ?? 0; if (!f) return [q.x + q.dir * 160, q.s + 70, f]; const [x, s] = this.lent.middle(w, f); return [x, s + [-8, 4, -2][q.n], f]; }
  private lands(w: World, q: Spear, f: Actor) { this.ends.push({ k: 'hit', x: q.x, s: q.s, a: Math.atan2(q.vs, q.vx) * 180 / Math.PI }); w.cue('lentburst', q.x, .94 + q.n * .07); this.lent.strikes(w, f, SPEAR.hit, Math.sign(q.vx) || q.dir); }
  private spear(w: World, q: Spear) {
    if (q.st === 'waits') {
      const [x, s] = this.hangs(w, q), [tx, ts] = this.aims(w, q), a = Math.atan2(ts - s, tx - x), back = q.t > SPEAR.goes - 6 ? Math.min(7, q.t - SPEAR.goes + 6) * 1.5 : 0; if (q.t === 1) w.cue('lentring', x, 1 + q.n * .12, .8); q.x = x - Math.cos(a) * back; q.s = s - Math.sin(a) * back + Math.round(Math.sin((q.t + q.n * 9) / 7) * 1.6); q.a = a * 180 / Math.PI; q.dir = Math.cos(a) < 0 ? -1 : 1;
      if (q.t >= SPEAR.goes + q.n * (SPEAR.then - SPEAR.each)) { q.st = 'flies'; q.u = 0; q.vx = Math.cos(a) * SPEAR.fast; q.vs = Math.sin(a) * SPEAR.fast; w.cue('lentshot', q.x, .95 + q.n * .06); } return;
    }
    q.u++; const f = w.foes().find(o => o.id === q.foe);
    if (q.st === 'flies') {
      if (f && f.hp > 0) { const [x, s] = this.aims(w, q), d = Math.hypot(x - q.x, s - q.s); if (d <= SPEAR.fast + 6) { const k = Math.max(0, d - 16) / (d || 1); q.x += (x - q.x) * k; q.s += (s - q.s) * k; q.st = 'sticks'; q.u = 0; q.dx = q.x - f.x; q.ds = q.s - (f.z - f.y); this.lands(w, q, f); return; } const a = Math.atan2(s - q.s, x - q.x); q.vx = Math.cos(a) * SPEAR.fast; q.vs = Math.sin(a) * SPEAR.fast; q.a = a * 180 / Math.PI; }
      q.x += q.vx; q.s += q.vs; if (w.land && (w.land.stone(q.x, -q.s) || !f && w.land.under(q.x, -q.s + 12, 2) > -q.s - 4) || !w.land && q.s > w.hero.z) { q.st = 'sticks'; q.u = 0; q.foe = 0; w.cue('clink', q.x, 1.1, .7); } else if (q.u > 40) q.t = 999; return;
    }
    if (f) { q.x = f.x + q.dx; q.s = f.z - f.y + q.ds; } if (q.u > SPEAR.sticks) { this.ends.push({ k: 'breaks', x: q.x, s: q.s, a: 0 }); w.cue('splash', q.x, 1.3, .5); q.t = 999; }
  }
}
