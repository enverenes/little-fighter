// The needle that comes through the deck over his head. She sits up there and sews, and what walks under her she sews fast.
import type { Hit } from './moves';
import type { World } from './world';

/** Over which piece of the way she hears him, the floor under it and the planks over it, in units. */
export interface Under { from: number; to: number; at: number; top: number }
/** For how many ticks dust runs out of the planks before it comes, in how many it is down, how long it is stuck there, in how many it is drawn up again, and how long it is quiet after that. `half`: so far to either side it meets somebody. `ahead`: every third one waits where he will be. `hurt`: so many blows, and she lets it be. `flinch`: so long after one of them. */
export const NEEDLE = { warns: 34, falls: 4, sticks: 30, back: 14, rest: 16, half: 13, ahead: 3, hurt: 3, flinch: 80 } as const;
const STAB: Hit = { dmg: 12, from: 0, to: 0, depth: 0, push: 3.4, lift: 2.4, stop: 7, shake: 6 };

export class Needle {
  part: 'rests' | 'warns' | 'falls' | 'sticks' | 'back' | 'over' = 'rests'; t = -30; x = 0; private count = 0; private blows = 0; /** Where it has come through: light falls in there ever since. */ readonly holes: { x: number; t: number }[] = []; private struckAt = -99; private time = 0; private met: number[] = [];
  constructor(readonly under: Under) {}
  /** How far down its point is: 0 in the planks, 1 in the floor. */
  get down() { const n = NEEDLE; return this.part === 'falls' ? (this.t / n.falls) ** 2 : this.part === 'sticks' ? 1 : this.part === 'back' ? 1 - (this.t / n.back) ** 2 : 0; }
  tick(w: World, cuts: (x: number, at: number) => boolean) {
    const u = this.under, n = NEEDLE, h = w.hero; this.time++; for (const q of this.holes) q.t++; if (this.part === 'over') return; this.t++; const below = h.hp > 0 && h.x > u.from && h.x < u.to && h.at! + h.y > u.at - 1 && h.at! < u.top;
    if (this.part === 'rests') { if (!below || this.t < n.rest) return; this.count++; const v = this.count % n.ahead ? 0 : Math.max(-1, Math.min(1, w.held.x)) * 2.55 * (n.warns + n.falls) * .92; this.x = Math.max(u.from + 14, Math.min(u.to - 14, h.x + v)); this.goes('warns'); w.cue('plank', this.x, 1.3, .7); w.cue('mstick', this.x, .8, .6); return; }
    if (this.part === 'warns') { if (this.t % 9 === 0) w.say({ k: 'own', what: 'trickle', x: this.x, z: -u.top, y: 0, n: this.t }); if (this.t >= n.warns) { this.goes('falls'); this.met = []; w.cue('mthrust', this.x); w.cue('wood', this.x, 1.2, .7); this.holes.push({ x: this.x, t: 0 }); if (this.holes.length > 14) this.holes.shift(); w.say({ k: 'own', what: 'pierces', x: this.x, z: -u.top, y: 0, n: 1 }); } return; }
    if (this.part === 'falls') { this.meets(w); if (this.t >= n.falls) { this.goes('sticks'); w.cue('mfall', this.x); w.shake(5); w.say({ k: 'own', what: 'sticks', x: this.x, z: -u.at, y: 0, n: 1 }); } return; }
    if (this.part === 'sticks') {
      if (this.t < 3) this.meets(w); if (this.time - this.struckAt > 14 && cuts(this.x, u.at + 30)) { this.struckAt = this.time; w.cue('clack', this.x, 1.2); w.cue('mhurt', this.x, 1.1, .5); w.shake(5); w.say({ k: 'spark', x: this.x, z: -u.at, y: 34, dir: h.face, kind: 'iron', big: true }); w.rage = Math.min(100, w.rage + 6); if (++this.blows >= n.hurt) { w.cue('mwail', this.x, 1, .7); w.shake(7); this.goes('back'); this.count = -1; return; } this.goes('back'); this.t = 0; this.rests = n.flinch; return; }
      if (this.t >= n.sticks) { this.goes('back'); w.cue('mpull', this.x); } return;
    }
    if (this.t >= n.back) { if (this.count < 0) { this.goes('over'); return; } this.goes('rests'); this.t = -this.rests; this.rests = 0; }
  }
  private rests = 0;
  private goes(p: Needle['part']) { this.part = p; this.t = 0; }
  /** Whoever stands there, whoever it is. */
  private meets(w: World) { const u = this.under; for (const a of w.actors) { if (this.met.includes(a.id) || a.hp <= 0 || Math.abs(a.x - this.x) > NEEDLE.half + (a === w.hero ? 0 : 9) || a.at! + a.y < u.at - 1 || a.at! > u.top) continue; this.met.push(a.id); w.hurt(a, a === w.hero ? STAB : { ...STAB, dmg: 60 }, w.hero, a.x > this.x ? 1 : -1); } }
}
