// The great crucible in the smith's hall. It hangs on one chain as long as the hall is high, right between the two of them, and it is full.
// Whoever strikes it sends it at the other. It spills where it turns. Under it one can only roll.
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** Half as wide as it is, how high, how far over the ground its foot hangs, how far it swings at most, and how many ticks it needs from one side to the other. */
export const BOWL = { half: 40, high: 66, hangs: 24, most: 218, slow: 58, rope: 620 } as const;
/** What a blow of his gives it, what a hard one, and what one of the smith's. How fast it has to be before it hurts, and what stays of its swing in a tick. */
const PUSH = { light: 5, hard: 9, smith: 9.5 } as const, FAST = 3.2, STAYS = .9965;
const MAN: Hit = { dmg: 13, from: 0, to: 0, depth: 0, push: 6, lift: 4, stop: 7, shake: 7, breaks: true }, SMITH: Hit = { ...MAN, dmg: 26, push: 3, lift: 0 };

export class Bowl {
  /** How far it is out of its middle and how fast it goes. Ticks since it was struck, since it spilled, and who struck it last. */ sway = 0; v = 0; hit = 99; spilt = 99; by: 'none' | 'hero' | 'smith' = 'none'; private blow = ''; private smote = ''; private readonly met = new Map<number, number>(); t = 0;
  constructor(readonly x: number, readonly at: number) {}
  get mid() { return this.x + this.sway; }
  /** How high its foot is there. */ get foot() { return this.at + BOWL.hangs + this.sway ** 2 / (2 * BOWL.rope); }
  private sends(w: World, dir: number, v: number, by: 'hero' | 'smith') { this.v = dir * Math.max(v, Math.abs(this.v) * .5 + v * .7); this.hit = 0; this.by = by; this.met.clear(); w.cue('dclang', this.mid, .55); w.cue('cband', this.mid, 1.1, .4); w.shake(5); w.say({ k: 'own', what: 'bowl', x: this.mid - dir * BOWL.half, z: -this.foot, y: 30, n: by === 'hero' ? 1 : 2 }); }
  strikes(w: World, h: Actor, hit: Hit | undefined, cuts: (x: number, at: number) => boolean): boolean {
    const key = h.move + w.beat(h); if (!hit) { this.blow = ''; return false; } if (h.freeze > 0 || key === this.blow) return false; const to = this.mid - h.face * BOWL.half * .6; if (!cuts(to, this.foot + 14) && !cuts(to, this.foot + 50)) return false;
    this.blow = key; h.freeze = Math.max(h.freeze, 4); this.sends(w, h.face, hit.breaks ? PUSH.hard : PUSH.light, 'hero'); return true;
  }
  tick(w: World, still: boolean) {
    this.t++; this.hit++; this.spilt++; const was = this.sway, k = (Math.PI / BOWL.slow) ** 2; this.v = (this.v - k * this.sway) * (still ? .97 : STAYS); this.sway += this.v; if (Math.abs(this.sway) > BOWL.most) { this.sway = Math.sign(this.sway) * BOWL.most; this.v *= -.2; }
    if (was * this.sway < 0 && Math.abs(this.v) > 1.5) w.say({ k: 'cue', name: 'gheave', x: this.mid, pitch: .7, level: Math.min(.7, Math.abs(this.v) * .08) }); if (still) return; const h = w.hero, a = w.sevrin;
    if (Math.abs(this.sway) > 110 && Math.abs(this.v) < .55 && this.spilt > 40) { const s = Math.sign(this.sway), x = this.mid + s * (BOWL.half - 4); this.spilt = 0; w.cue('cpour', x, 1.2, .7); w.cue('lsplash', x, .9, .8); w.slag.burn(x, -this.at, 20, 150); w.slag.burn(x + s * 24, -this.at, 14, 120); w.say({ k: 'own', what: 'spills', x, z: -this.foot, y: 40, n: s }); }
    if (a && a.hp > 0) { const s = w.now(a).hit, key = a.move + a.step; if (s && key !== this.smote && a.freeze <= 0 && (this.mid - a.x) * a.face > 0 && (this.mid - a.x) * a.face - BOWL.half < s.to) { this.smote = key; this.sends(w, a.face, PUSH.smith, 'smith'); } else if (!s) this.smote = ''; }
    if (Math.abs(this.v) < FAST) return; for (const q of [h, a]) {
      if (!q || q.hp <= 0 || w.scene || w.great || this.t - (this.met.get(q.id) ?? -99) < 40) continue; if (this.by === (q === h ? 'hero' : 'smith') && this.hit < 26) continue; const side = q === h ? 10 : 26, tall = q === h ? 50 : 104, d = q.x - this.mid; if (Math.abs(d) > BOWL.half + side - 8 || d * this.v < -BOWL.half * Math.abs(this.v) || q.at! + q.y > this.foot + BOWL.high || q.at! + q.y + tall < this.foot + 6) continue;
      if (q === h && w.now(h).safe) continue; if (q !== h && /^(catch|bow|watch|away)$/.test(q.move)) continue; const dir = this.v > 0 ? 1 : -1; if (!w.hurt(q, q === h ? MAN : SMITH, { ...q, id: -1, who: 'ram', move: 'idle', struck: [], x: q.x - dir * 30 }, dir)) continue; this.met.set(q.id, this.t); this.v *= .55; w.cue('uclank', q.x, .6); w.cue('dclang', q.x, .5); w.shake(9);
      if (q !== h) q.poise += 40;
    }
  }
}
