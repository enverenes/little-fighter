// A gun of the raiders. Its rope still holds it, and the deck slopes. Whoever cuts the rope only needs to get out of its way, or on top of it.
import type { Land, Slab } from './land';
import type { Hit } from './moves';
import type { World } from './world';

/** Where its middle stands, the deck, its bulkhead, and where it comes to rest, in units. */
export interface Bore { x: number; at: number; wall: number; ends: number }
/** How wide and how high it is where one can stand on it, where its rope is, how it gets faster and how fast it is at most; how far before it somebody is met. */
export const GUN = { w: 60, top: 32, rope: 42, more: .085, most: 6.2, nose: 48, tail: 26, loses: .62, ropes: 14 } as const;
const RUNS: Hit = { /* a shield is no help against it */ dmg: 200, from: 0, to: 0, depth: 0, push: 7, lift: 4.4, stop: 5, shake: 6, breaks: true }, HIS: Hit = { ...RUNS, dmg: 14, push: 5 };

export class Gun {
  part: 'waits' | 'rolls' | 'rests' = 'waits'; t = 0; x: number; v = 0; /** How far its wheels have turned, in units of way. */ way = 0; /** Ticks since the bulkhead broke, -1: it still stands there. */ broken = -1; private met: number[] = [];
  constructor(readonly q: Bore, readonly slab: Slab, readonly wall: Slab, done: boolean) { this.x = q.x; if (done) { this.part = 'rests'; this.x = q.ends; this.broken = 999; wall.on = false; } this.lies(); }
  /** Where its rope is lashed. */
  get rope() { return { x: this.q.x + GUN.rope, y: this.q.at + 20 }; }
  private lies() { const s = this.slab; s.x = Math.round(this.x) - GUN.w / 2; s.top = this.q.at + GUN.top; }
  tick(w: World, l: Land, moves: (s: Slab, x: number, top: number) => void, cuts: (x: number, at: number) => boolean) {
    const q = this.q, g = GUN; this.t++; if (this.broken >= 0) this.broken++;
    if (this.part === 'waits') { const r = this.rope; if (cuts(r.x, r.y)) { this.part = 'rolls'; this.t = 0; w.cue('snap', r.x); w.cue('qrope', r.x, .7); w.cue('gheave', this.x, .8); w.shake(5); w.say({ k: 'own', what: 'ropes', x: r.x, z: -q.at, y: r.y - q.at, n: 1 }); } return; }
    if (this.part === 'rests') return;
    if (this.t < 10) return; this.v = Math.min(g.most, this.v + g.more); this.way += this.v; const x = this.x - this.v; if (this.t % 12 === 0) { w.cue('gdrag', x, .9 + this.v * .06, Math.min(1, .3 + this.v * .12)); w.shake(1 + this.v * .3); w.say({ k: 'own', what: 'rolls', x: x + g.tail, z: -q.at, y: 0, n: Math.round(this.v) }); }
    this.x = x; moves(this.slab, Math.round(x) - g.w / 2, q.at + g.top);
    for (const a of w.actors) { const d = x - a.x; if (this.met.includes(a.id) || a.hp <= 0 || d < -6 || d > g.nose || a.at! !== q.at || a.y > 26) continue; if (a === w.hero && w.now(a).safe) continue; this.met.push(a.id); w.hurt(a, a === w.hero ? HIS : RUNS, w.hero, -1); w.cue('bslam', x, 1.2, .8); }
    if (this.broken < 0 && x - g.nose < q.wall + 20) { this.broken = 0; this.wall.on = false; this.v *= g.loses; w.cue('pcrash', q.wall); w.cue('wood', q.wall, .6); w.cue('heavy', q.wall); w.shake(12); w.flash(.2); w.say({ k: 'own', what: 'bursts', x: q.wall + 10, z: -q.at, y: 40, n: 1 }); }
    if (x <= q.ends) { this.part = 'rests'; this.t = 0; this.v = 0; w.cue('heavy', x, .8); w.cue('bslam', x, .7); w.shake(9); w.say({ k: 'own', what: 'stops', x: x - 30, z: -q.at, y: 0, n: 1 }); }
  }
}
