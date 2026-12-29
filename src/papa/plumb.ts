// The way down: a floor of planks on four chains in a shaft as deep as the mountain is high. The iron face has torn the first chain when it went past.
// On the galleries others wait until he comes by, and from above falls what was cast up there and never opened. Then the chains break one after the other, everything slides to the low side, and there is only the brake left.
// Whoever strikes it hard and often enough comes down alive. What it looks like is in lode.ts.
import { CELL, type Land, type Slab } from './land';
import type { Hit, Small } from './moves';
import type { Actor, World } from './world';

/** Where the floor hangs, how wide it is, how thick, where it begins and where it ends, and where its brake stands. */
export const LIFT = { x: 301.5 * CELL, w: 320, thick: 16, from: 146 * CELL, to: 12 * CELL + 16, brake: 301.5 * CELL + 44 } as const;
/** How fast it goes by itself and how softly it begins. From which height on each chain breaks. How fast it falls, how much one blow on the brake takes away, how slow it has to be to come down softly, and what it costs if it isn't. */
export const SINKS = { pace: 1.25, eases: .02, snaps: [92 * CELL, 80 * CELL, 74 * CELL], pull: .16, most: 11.5, brakes: 3.4, holds: 9, soft: 3.4, dmg: 3.6 } as const;
/** How far everything slides in a tick where it hangs low, for each chain that is gone. */
const SLIDES = [0, 0, .5, .9, 0] as const;
/** Who waits on the galleries, and at which height iron falls from above. */
export const GALLERIES: readonly { readonly who: Small; readonly x: number; readonly y: number; readonly face: 1 | -1 }[] = [{ who: 'jailer', x: 290.8, y: 128, face: 1 }, { who: 'ladler', x: 316.4, y: 117, face: -1 }, { who: 'jailer', x: 316.2, y: 100, face: -1 }];
export const MOULDS = [{ at: 136 * CELL, x: 302 }, { at: 109 * CELL, x: 299 }] as const;
/** For how long its shadow lies there before it comes, how fast it falls, how wide it is, and how long until somebody gets out. */
export const MOULD = { warns: 64, falls: 9, half: 21, opens: 46 } as const;
const CRUSH: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 5, lift: 3, stop: 8, shake: 6, breaks: true }, HOP = { long: 24, high: 26 } as const;

export interface Mould { readonly x: number; readonly at: number; t: number; y: number; s: 'waits' | 'warns' | 'falls' | 'stands' | 'open' }
interface Waits { readonly a: Actor; t: number; readonly from: readonly [number, number]; done: boolean }

export class Plumb {
  s: 'hangs' | 'sinks' | 'falls' | 'lies' = 'hangs'; t = 0; v = 0; /** How many of its chains are gone, and since when each of them. */ readonly broke = [-1, -1, -1, -1]; /** How crooked it hangs, from 0 to 1, and ticks since the brake was struck last. */ lean = 0; bites = 99; blows = 0;
  readonly moulds: Mould[] = MOULDS.map(m => ({ x: m.x * CELL, at: m.at, t: 0, y: 0, s: 'waits' })); private waits: Waits[] = []; private blow = '';
  constructor(readonly slab: Slab, private readonly land: Land) {}
  /** It has come down long ago. */
  lies() { this.s = 'lies'; this.slab.top = LIFT.to; this.broke.fill(999); for (const m of this.moulds) { m.s = 'open'; m.t = 999; } }
  get gone() { return this.broke.filter(t => t >= 0).length; }
  get top() { return this.slab.top; }
  posts(w: World, life: (who: Small) => number) { for (const q of GALLERIES) { const a = w.person(q.who, q.x * CELL, 0, q.face, life(q.who)); w.actors.push(a); this.land.stands(a, q.x * CELL, q.y * CELL); w.set(a, 'stand'); this.waits.push({ a, t: -1, from: [q.x * CELL, q.y * CELL], done: false }); } }
  has(a: Actor) { return this.waits.some(q => q.a === a && !q.done); }
  /** A chain is torn. `n`: which one. */
  snaps(w: World, n: number) { if (this.broke[n] >= 0) return; this.broke[n] = 0; const x = n > 1 ? this.slab.x + this.slab.w : this.slab.x; w.cue('chainsnap', x, .8); w.cue('chainbreak', x, .9); w.shake(9); w.say({ k: 'own', what: 'snap', x, z: -this.top, y: 90, n }); }
  bears(a: Actor) { return a.y <= 0 && !a.grip && !a.taken && a.at === this.slab.top && a.x > this.slab.x - 9 && a.x < this.slab.x + this.slab.w + 9; }

  tick(w: World, moves: (s: Slab, x: number, top: number) => void) {
    this.t++; this.bites++; const h = w.hero, s = this.slab; for (const [i, b] of this.broke.entries()) if (b >= 0) this.broke[i]++; this.lean += ([0, .28, .62, 1, 1][this.gone] * (this.s === 'lies' ? 0 : 1) - this.lean) * .06;
    if (this.s === 'hangs' || this.s === 'lies') { this.open(w); return; } const on = w.actors.filter(a => a !== h && this.bears(a));
    if (this.s === 'sinks') { this.v += (SINKS.pace - this.v) * SINKS.eases; if (this.t % 58 === 0) w.say({ k: 'cue', name: 'gheave', x: s.x + 60, pitch: .7, level: .5 }); for (const [i, y] of SINKS.snaps.entries()) if (this.top < y && this.top + this.v >= y) { this.snaps(w, i + 1); this.v = Math.min(3, this.v + 1.2); } if (this.gone > 3) { this.s = 'falls'; this.t = 0; this.v = 2; w.cue('gwheel', s.x, 1.6); } }
    else { this.v = Math.min(SINKS.most, this.v + SINKS.pull * (this.blows >= SINKS.holds ? 0 : 1)); if (this.blows >= SINKS.holds) this.v += (2 - this.v) * .06; if (this.t % 7 === 0) w.shake(Math.min(5, this.v * .5)); if (this.t % 12 === 0) w.say({ k: 'cue', name: 'gwheel', x: h.x, pitch: 1 + this.v * .08, level: .3 + this.v * .05 }); }
    const to = Math.max(LIFT.to, this.top - this.v); moves(s, s.x, to); for (const a of on) { a.at = to; a.z = a.pz = -to; }
    const slide = SLIDES[this.gone] * (this.s === 'sinks' ? 1 : 0); if (slide) for (const a of [h, ...on]) if (this.bears(a) && a.hp > 0) { a.x -= slide * (a === h ? .8 : 1); a.lx = a.x; a.px = (a.px ?? a.x) - slide; }
    this.hops(w); this.falls(w, h); this.open(w); if (to > LIFT.to) return; const v = this.v; this.s = 'lies'; this.t = 0; this.v = 0; this.land.safe = { x: h.x, at: to }; w.cue('ground', s.x + 150, .7, Math.min(1, .4 + v * .06)); w.cue('pcrash', s.x + 150, .7, Math.min(1, .3 + v * .07)); w.shake(5 + v); w.say({ k: 'own', what: 'down', x: s.x + s.w / 2, z: -to, y: 0, n: v });
    if (v > SINKS.soft && h.hp > 0) for (const a of w.actors) if (this.bears(a)) w.hurt(a, { ...CRUSH, push: 0, lift: 4, dmg: a === h ? Math.round((v - SINKS.soft) * SINKS.dmg) : 30 }, { ...a, id: -1, who: 'ram', struck: [] }, a.face);
  }
  /** His blade on the brake, once with every blow. */
  strikes(w: World, h: Actor, hit: Hit | undefined, cuts: (x: number, at: number) => boolean): boolean {
    const key = h.move + w.beat(h); if (!hit) { this.blow = ''; return false; } if (h.freeze > 0 || key === this.blow || !cuts(LIFT.brake, this.top + 14)) return false;
    if (this.s === 'hangs') { this.s = 'sinks'; this.t = 0; w.cue('dclang', LIFT.brake, .8); w.cue('gchain', LIFT.brake, .8); w.say({ k: 'own', what: 'brake', x: LIFT.brake, z: -this.top, y: 30, n: 0 }); } else if (this.s === 'falls') { this.blows++; this.bites = 0; this.v = Math.max(1.6, this.v - SINKS.brakes); w.cue('liftbrake', LIFT.brake, .9 + this.blows * .05); w.shake(5); w.say({ k: 'own', what: 'brake', x: LIFT.brake, z: -this.top, y: 30, n: 1 }); } else return false;
    this.blow = key; h.freeze = Math.max(h.freeze, 3); return true;
  }
  /** They leap over from the galleries when it goes by. */
  private hops(w: World) {
    for (const q of this.waits) { const a = q.a; if (q.done) continue; if (a.gone || a.hp <= 0) { q.done = true; a.taken = undefined; continue; } if (q.t < 0) { a.face = w.hero.x > a.x ? 1 : -1; if (this.top > q.from[1] - 6) continue; q.t = 0; a.taken = true; w.cue('cloth', a.x, .7); }
      const u = ++q.t / HOP.long, side = q.from[0] < LIFT.x ? -1 : 1, to = LIFT.x + side * (LIFT.w / 2 - 44); a.x = a.lx = a.px = q.from[0] + (to - q.from[0]) * u; const y = q.from[1] + (this.top - q.from[1]) * u * u + 4 * HOP.high * u * (1 - u); a.at = this.top; a.y = Math.max(.1, y - this.top); a.z = -this.top; a.vx = a.vy = 0;
      if (u >= 1) { q.done = true; a.taken = undefined; a.y = 0; a.pz = a.z; a.wait = 30; w.set(a, 'stand'); w.cue('body', a.x, 1.1, .6); w.shake(3); w.say({ k: 'own', what: 'lands', x: a.x, z: -this.top, y: 0, n: 0 }); }
    }
  }
  /** Iron from above. Its shadow is there before it is. */
  private falls(w: World, h: Actor) {
    for (const m of this.moulds) {
      if (m.s === 'waits') { if (this.top < m.at) { m.s = 'warns'; m.t = 0; (m as { x: number }).x = Math.max(this.slab.x + 40, Math.min(this.slab.x + this.slab.w - 40, h.x)); w.cue('gchain', m.x, .6); } }
      else if (m.s === 'warns') { if (++m.t >= MOULD.warns) { m.s = 'falls'; m.y = this.top + 380; } }
      else if (m.s === 'falls') { m.y -= MOULD.falls + SINKS.pace; if (m.y > this.top) continue; m.s = 'stands'; m.t = 0; w.cue('cslam', m.x, 1.1); w.cue('dclang', m.x, .6); w.shake(10); w.say({ k: 'own', what: 'mould', x: m.x, z: -this.top, y: 0, n: 0 }); for (const a of w.actors) if (a.y < 60 && a.hp > 0 && Math.abs(a.x - m.x) < MOULD.half + 6 && Math.abs(a.at! - this.top) < 4) w.hurt(a, a === h ? CRUSH : { ...CRUSH, dmg: 40 }, { ...a, id: -1, who: 'ram', struck: [] }, a.x < m.x ? -1 : 1); }
    }
  }
  /** What stands in there gets out. */
  private open(w: World) { for (const m of this.moulds) if (m.s === 'stands' && ++m.t >= MOULD.opens) { m.s = 'open'; m.t = 0; const a = w.person('husk', m.x, 0, w.hero.x > m.x ? 1 : -1, 52); w.actors.push(a); a.at = this.top; a.y = 0; a.z = a.pz = -this.top; a.lx = a.px = a.x; w.set(a, 'open'); w.cue('uclank', m.x, .7); w.cue('ugroan', m.x, .9); w.say({ k: 'own', what: 'mould', x: m.x, z: -this.top, y: 0, n: 1 }); } else if (m.s === 'open') m.t++; }
}
