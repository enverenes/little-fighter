// Iron that falls on the count: one, two, three. It lies for a while and goes up again, and whoever stands on it then goes up with it. Whoever stands under it doesn't.
// Where they hang is in works.ts, the greatest of them is in maul.ts, what they look like in soot.ts. The ones in the street are in hammer.ts.
import type { Slab } from './land';
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** Ticks from one count to the next. It falls for so many, lies for so many, needs so many to go up, and hangs so high. How tall the block is. */
export const STAMP = { beat: 62, fall: 8, lies: 60, up: 58, high: 150, block: 44 } as const;
export interface Stamp { readonly x: number; readonly w: number; /** The face it falls on. */ readonly at: number; /** On one, two or three. */ readonly on: 0 | 1 | 2; readonly high?: number }
const SLAM: Hit = { dmg: 18, from: 0, to: 0, depth: 0, push: 4, lift: 3.2, stop: 7, shake: 9, breaks: true };
/** What is left of anybody else. */
const FLAT = 80;

/** How high it hangs so many ticks after it came down. */
export function hangs(c: number, high: number = STAMP.high, long: number = STAMP.beat * 3) {
  if (c < STAMP.lies) return 0; const up = (c - STAMP.lies) / STAMP.up, down = (c - long + STAMP.fall) / STAMP.fall;
  return down > 0 ? high * (1 - down * down) : up < 1 ? high * up * up * (3 - 2 * up) : high;
}
/** Something heavy has come down there. It makes no difference to it who stands under it. Says whom it met. */
export function flattens(w: World, x: number, half: number, at: number, dmg: number = SLAM.dmg, dies: number = FLAT) {
  const met: Actor[] = []; for (const a of w.actors) {
    if (a.who === 'ram' || a.gone || a.hp <= 0 || a.move === 'dying' || Math.abs(a.x - x) > half + 5 || a.at! + a.y < at - 6 || a.at! + a.y > at + 40) continue; const near = a.x < x ? -1 : 1, dir = a.at !== undefined && w.land?.blocked(x + near * (half + 24), at + 2) ? -near : near, by: Actor = { ...a, id: -1, who: 'ram', move: 'idle', x: a.x - dir * 20, struck: [] };
    if (a !== w.hero) { const had = a.hp; a.daze = 0; a.hp = 1; if (w.hurt(a, { ...SLAM, dmg: dies }, by, dir)) met.push(a); else a.hp = had; continue; }
    if (w.great || w.scene) continue; if (a.move === 'roll') w.set(a, 'idle'); if (!w.hurt(a, { ...SLAM, dmg }, by, dir)) continue; met.push(a); a.vx = dir * Math.max(3, (half + 16 - (a.x - x) * dir) / 15); // thrown out from under it, and never into a corner
  }
  return met;
}

/** Whether he is where the iron is. Whoever it comes down on is thrown out of it, not pushed aside by it. */
export const under = (h: Actor, x: number, half: number, foot: number, top: number) => { const y = h.at! + h.y; return Math.abs(h.x - x) < half + 9 && y < top - 4 && y + 62 > foot; };

export class Stamps {
  /** Ticks since each came down last, and how high it hangs. */ readonly c: number[]; readonly h: number[];
  constructor(readonly all: readonly Stamp[], readonly slabs: readonly Slab[]) { this.c = all.map(() => STAMP.lies + STAMP.up); this.h = all.map(s => s.high ?? STAMP.high); }
  /** So long it is until it falls, from 0 to 1: the last count before it. */
  near(i: number) { return Math.max(0, 1 - (STAMP.beat * 3 - this.c[i]) / STAMP.beat); }
  /** One tick. `hears`: whether he is near enough to be told. */
  tick(w: World, t: number, moves: (s: Slab, x: number, top: number) => void, hears: (s: Stamp) => boolean) {
    const long = STAMP.beat * 3; for (const [i, s] of this.all.entries()) {
      const c = this.c[i] = ((t - s.on * STAMP.beat) % long + long) % long, h = hangs(c, s.high), q = this.slabs[i], near = hears(s); this.h[i] = h;
      if (c === 0) { flattens(w, s.x, s.w / 2, s.at); if (near) { w.cue('cslam', s.x, 1 + s.on * .1, .8); w.shake(5); w.say({ k: 'own', what: 'stamps', x: s.x, z: -s.at, y: 0, n: s.w }); } }
      if (near && c === STAMP.lies) w.cue('clift', s.x, 1 + s.on * .06, .5); moves(q, s.x - s.w / 2, s.at + h + STAMP.block); if (!under(w.hero, s.x, s.w / 2, s.at + h, s.at + h + STAMP.block)) q.on = true; else if (c >= long - STAMP.fall || c === 0) q.on = false;
    }
  }
}
