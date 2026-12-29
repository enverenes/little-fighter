// When one of the big ones staggers he doesn't stay at its feet. He goes up over it and comes down with the whole sword, drives it deeper as often as he can, and tears it out again.
import { isSmall, MOVES, type Hit } from './moves';
import type { Actor, World } from './world';

/** What somebody looks like who staggers. Every blow cuts deeper then. */
export const OPEN = /^(hurt|stuck|gasp|crash|shiver|winces)$/;
/** Where he comes down on them, by the picture in which they stagger: so far in front of its middle, and so high. Whoever is not here he can't get onto. While the beast at the raft only has its teeth in the wood he stays on the wood too. */
export const PERCH: Readonly<Record<string, readonly [front: number, up: number]>> = {
  b110: [2, 101], nb10: [4, 48], nb7: [-6, 53], oc9: [-10, 83], sc10: [2, 57], yc8: [-4, 41], qb5: [4, 75], qa10: [10, 79], qd5: [4, 50], qc9: [2, 60], fb11: [-4, 61], fc2: [12, 35],
  xd6: [-30, 101], xe11: [8, 117], xe9: [0, 130], xf5: [-12, 126], xf9: [-8, 125],
};
/** His own image is no taller than he is. It goes down under him. */
const UNDER = [0, 8] as const;
/** From how near he can begin. How far over the place he rises, and for how many ticks he crouches, rises, hangs there and falls. */
const REACH = { x: 78, z: 40 } as const, OVER = 56, UP = { crouch: 4, rise: 19, hang: 9, fall: 5 } as const;
/** What the first thrust does, every further one, and the tearing out. So many more there can be, so long he waits for each of them, and so long he raises the blade before it goes in again. */
export const DRIVE = { first: 26, more: 8, out: 16, most: 3, waits: 26, winds: 17 } as const;
const RIP: Hit = { dmg: DRIVE.out, from: 0, to: 0, depth: 0, push: 0, stop: 6, shake: 9 };
/** When he goes off again his drawing stands so far beside the place and so far under it (pierced.ts): he flies from there. How far from it he comes down again, and how much farther if there is more to come. After how many ticks it is on its feet again. */
const OFF = { back: 7, down: 21 } as const, BACK = { near: 62, far: 44 } as const, FALLS = .33; export const RISES = 34;

export interface Ride {
  b: Actor; part: 'up' | 'in' | 'out' | 'off'; t: number;
  /** How often he has driven it deeper. */
  deep: number;
  /** Where he came from, on which side of it that is, where it can be stood on, and what it does under him. */
  x: number; z: number; side: -1 | 1; at: readonly [number, number]; move: string;
  /** The way back: from where, to where, how long, and how fast he goes up at first. */
  from: readonly [x: number, y: number]; to: number; long: number; vy: number;
}

export class Mount {
  on: Ride | null = null;
  /** How often he has done it. */
  times = 0;
  /** Whoever he has just been on top of has to get up first. */
  private spent: Actor | null = null;

  /** In which picture of its stagger it would wait for him, or -1. */
  private step(w: World, b: Actor) {
    if (b.who === 'twin') return b.move === 'hurt' || b.move === 'open' ? b.step : -1; if (!OPEN.test(b.move)) return -1;
    const s = w.def(b).steps; for (let i = b.step; i < s.length; i++) if (PERCH[s[i].pic] && !s[i].hit && !s[i].safe) return i; return -1;
  }
  /** So far in front of its middle and so high. */
  spot(w: World, b: Actor) { const i = this.step(w, b); return b.who === 'twin' || i < 0 ? UNDER : PERCH[w.def(b).steps[i].pic]; }
  /** Onto whom he could leap right now. */
  ready(w: World): Actor | null {
    const h = w.hero; if (this.on || w.scene || w.great || w.over || h.hp <= 0 || h.y > 0) return null; let best: Actor | null = null, near: number = REACH.x;
    for (const b of w.foes()) { if (isSmall(b.who) || b === this.spent || b.y > 0 || this.step(w, b) < 0) continue; const d = Math.abs(b.x - h.x) - w.half(b); if (d < near && Math.abs(b.z - h.z) < REACH.z) { best = b; near = d; } }
    return best;
  }
  tick() { const b = this.spent; if (b && (b.hp <= 0 || !OPEN.test(b.move) && b.move !== 'pinned')) this.spent = null; }

  begin(w: World, b: Actor) {
    const h = w.hero, i = this.step(w, b), at = this.spot(w, b), side = h.x < b.x + b.face * at[0] ? -1 : 1; if (i !== b.step) w.stepTo(b, i);
    this.on = { b, part: 'up', t: 0, deep: 0, x: h.x, z: h.z, side, at, move: b.move, from: [h.x, 0], to: h.x, long: 1, vy: 0 }; this.times++;
    h.face = side < 0 ? 1 : -1; h.vx = h.vy = b.vx = 0; b.freeze = 2; w.set(h, 'mount');
  }
  /** One tick of it. Where he is and what he does is said here, and nowhere else. */
  carry(w: World, h: Actor) {
    const m = this.on!, b = m.b, t = ++m.t; if (m.part === 'off') { this.flies(w, h, m); return; }
    if (b.hp <= 0 || b.gone || b.move !== m.move) { m.part = 'off'; m.t = -1; return; } // something else has put an end to it
    const x = b.x + b.face * m.at[0], y = b.y + m.at[1], z = b.z + 1; b.freeze = Math.max(b.freeze, 2);
    if (m.part === 'up') {
      const top = y + OVER, u = Math.max(0, Math.min(1, (t - UP.crouch) / UP.rise)), v = Math.max(0, Math.min(1, (t - UP.crouch) / (UP.rise + UP.hang))), k = Math.min(1, (t - UP.crouch - UP.rise - UP.hang) / UP.fall);
      h.x = m.x + (x - m.x) * v * (2 - v); h.z = m.z + (z - m.z) * v; h.y = k > 0 ? top + (y - top) * k * k : top * u * (2 - u); if (t === UP.crouch + UP.rise) w.slow = Math.max(w.slow, 8);
      if (k < 1) return; m.part = 'in'; m.t = 0; if (b.who === 'twin') { m.move = 'pinned'; w.set(b, 'pinned'); w.stepTo(b, w.def(b).steps.findIndex(s => s.beat === 1)); } w.set(h, 'pierce'); this.cuts(w, h, m, DRIVE.first, 0); return;
    }
    h.x = x; h.y = y; h.z = z;
    if (m.part === 'in') {
      if (h.move !== 'pierce' && h.move !== 'deeper') w.set(h, 'pierce'); if (h.move === 'deeper' && w.now(h).act === 'cuts' && !h.t) { this.cuts(w, h, m, DRIVE.more, m.deep); return; }
      const up = m.deep ? DRIVE.winds : 0; if (m.deep < DRIVE.most && t > up + 7 && w.take('attack')) { m.deep++; m.t = 0; h.move = ''; w.set(h, 'deeper'); } else if (t > up + (m.deep < DRIVE.most ? DRIVE.waits : 15)) { m.part = 'out'; m.t = 0; w.set(h, 'wrest'); }
      return;
    }
    if (h.move !== 'wrest') w.set(h, 'wrest'); if (w.now(h).act === 'tears' && !h.t) this.tears(w, h, m);
  }
  /** It goes into it from above. */
  private cuts(w: World, h: Actor, m: Ride, dmg: number, n: number) {
    const b = m.b; w.wound(b, dmg); w.say({ k: 'stab', x: h.x, z: b.z, y: h.y, n, who: b.who }); w.cue(n ? 'deeper' : 'skewer', h.x, n ? 1.08 - n * .08 : 1); if (!n || n === DRIVE.most) this.cries(w, b, n ? .86 : 1);
    w.shake(n ? 4 + n : 11); w.kick(h.face, n ? 2.6 + n * .5 : 5.5, 1); if (!n) w.flash(.2); h.freeze = n ? 5 : 10; b.freeze = h.freeze + 2;
  }
  private cries(w: World, b: Actor, pitch: number) { const c = MOVES[b.who].hurt?.steps[0].cue?.[0]; if (c) w.cue(c, b.x, pitch); }
  /** Out again. Only this can be the end of it. */
  private tears(w: World, h: Actor, m: Ride) {
    const b = m.b; w.owed.all(w, b); w.flash(.14); w.say({ k: 'stab', x: h.x, z: b.z, y: h.y, n: 9, who: b.who }); w.hurt(b, RIP, h, -m.side); this.spent = b; m.part = 'off'; m.t = -5;
    if (b.move !== m.move) return; const s = w.def(b).steps; while (s[b.step + 1]?.pic === s[b.step].pic) b.step++; b.t = Math.max(0, s[b.step].ticks - RISES);
  }
  /** Backwards over his own head, to where he came from. */
  private flies(w: World, h: Actor, m: Ride) {
    if (m.t < 0) return; const b = m.b;
    if (!m.t) {
      const lo = w.raft ? w.raft.port + 22 : Math.max(26, w.cam + 30), hi = w.raft ? w.raft.shore - 22 : Math.min(w.wide - 26, w.cam + 610), far = w.half(b) + BACK.near + (w.scene || b.hp <= 0 ? BACK.far : 0), to = (s: number) => Math.max(lo, Math.min(hi, b.x + s * far));
      if (Math.abs(to(m.side) - b.x) < w.half(b) + 12 && Math.abs(to(-m.side) - b.x) > Math.abs(to(m.side) - b.x)) { m.side = m.side < 0 ? 1 : -1; h.face = m.side < 0 ? 1 : -1; }
      m.t = 1; m.from = [h.x - h.face * OFF.back, Math.max(0, h.y - OFF.down)]; m.to = to(m.side); m.long = Math.round(25 + h.y * .07); m.vy = (FALLS / 2 * m.long * m.long - m.from[1]) / m.long; w.set(h, 'vault');
    }
    if (h.move !== 'vault') w.set(h, 'vault'); const k = Math.min(1, m.t / m.long), z = b.z + 1; h.x = m.from[0] + (m.to - m.from[0]) * k; h.z = z + (m.z - z) * k; h.y = Math.max(0, m.from[1] + m.vy * m.t - FALLS / 2 * m.t * m.t);
    if (k < 1) return; h.y = h.vy = 0; this.on = null; w.set(h, 'alight'); h.vx = m.side * 2;
  }
}
