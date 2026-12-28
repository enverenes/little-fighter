// The lamps on the road out to the prison (mole.ts). One of them has never gone out. He holds his blade into its fire, and the blade takes it with him to the next one.
// It is the same blow for everything: into a light, and the blade burns; with a burning blade into a dark lamp, and that one burns; into driftwood or a rope, and that is gone. Every blow costs some of what is on the blade, and the sea takes all of it.
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** For how many ticks the blade burns, what each blow takes of that, and how far its light reaches: when it is nearly out, and when it is fresh. */
export const BRAND = { burns: 1080, blow: 40, least: 46, most: 128, high: 34 } as const;
/** How high over the ground a lamp's fire hangs, how far beside its post, how far its light reaches, and how much life it gives back when he wakes it. */
export const LAMP = { high: 74, arm: 29, far: 168, heals: 26 } as const;
/** Something that gives light: where, how far, and whether it is the one on his blade. */
export interface Light { readonly x: number; readonly y: number; readonly r: number; readonly his?: boolean }
export interface Lamp { readonly x: number; readonly at: number; /** Ticks since it burns. Less than nothing: it is dark. */ lit: number }
/** What burns away when he strikes it with fire: driftwood in his way, or a rope. Ticks since then, -1: it is still there. */
export interface Tinder { readonly name: string; readonly x: number; readonly y: number; readonly lasts: number; t: number }

export class Lamps {
  readonly all: Lamp[]; readonly tinder: Tinder[]; private last = ''; /** How often he has taken fire, for the keys that are shown. */ took = 0;
  constructor(posts: readonly (readonly [x: number, at: number])[], tinder: readonly Omit<Tinder, 't'>[], from: number) { this.all = posts.map(([x, at], i) => ({ x, at, lit: !i || x < from ? 999 : -1 })); this.tinder = tinder.map(q => ({ ...q, t: q.x < from ? 9999 : -1 })); }
  /** How much of the fire is left on his blade, 0 to 1. */
  left(w: World) { return Math.max(0, Math.min(1, w.hot / BRAND.burns)); }
  /** Everything here that gives light. */
  lights(w: World, more: readonly Light[] = []): Light[] {
    const l: Light[] = [...more]; for (const q of this.all) if (q.lit >= 0) l.push({ x: q.x + LAMP.arm, y: q.at + LAMP.high, r: LAMP.far * Math.min(1, .3 + q.lit / 26) }); const k = this.left(w), h = w.hero; if (k > 0) l.push({ x: h.x + h.face * 10, y: h.at! + h.y + BRAND.high, r: BRAND.least + (BRAND.most - BRAND.least) * Math.sqrt(k), his: true });
    for (const q of this.tinder) if (q.t >= 0 && q.t < q.lasts) l.push({ x: q.x, y: q.y, r: 150 }); return l;
  }
  /** The blade burns from now on. */
  takes(w: World, x: number, y: number) { const h = w.hero, fresh = w.hot < BRAND.burns * .8; w.hot = BRAND.burns; if (!fresh) return; this.took++; w.cue('latch', x, 1.3); w.cue('eburst', x, 1.35, .7); w.cue('eglow', x, 1.2, .6); w.say({ k: 'own', what: 'takes', x: h.x + h.face * 24, z: -y, y: 0, n: h.face }); }
  /** The sea has it. */
  quenched(w: World) { if (w.hot <= 0) return; const h = w.hero; w.hot = 0; w.cue('quench', h.x); w.cue('candle', h.x, .8); w.say({ k: 'own', what: 'hisses', x: h.x + h.face * 12, z: -h.at!, y: h.y + 26, n: 1 }); }
  /** One tick. `cuts`: whether his blade reaches that point just now. `others`: fires that aren't lamps. Says which lamp has just been woken, or -1. */
  tick(w: World, hit: Hit | undefined, cuts: (x: number, at: number) => boolean, others: readonly { x: number; y: number }[]): number {
    const h = w.hero, now = hit ? h.move + ':' + h.id : ''; for (const q of this.all) if (q.lit >= 0) q.lit++; for (const q of this.tinder) if (q.t >= 0) q.t++;
    if (!hit) { this.last = ''; return -1; } if (this.last !== now) { this.last = now; if (w.hot > 0) w.hot = Math.max(1, w.hot - BRAND.blow); }
    for (const q of this.tinder) if (q.t < 0 && w.hot > 0 && cuts(q.x, q.y)) { q.t = 0; w.cue('eburst', q.x); w.cue('eglow', q.x, .9); w.shake(3); w.say({ k: 'own', what: 'burns', x: q.x, z: -q.y, y: 0, n: 1 }); }
    for (const [i, q] of this.all.entries()) {
      if (!cuts(q.x, q.at + 24)) continue; if (q.lit > 12) { this.takes(w, q.x, q.at + 40); continue; } if (q.lit >= 0 || w.hot <= 0) continue;
      q.lit = 0; w.hot = Math.max(w.hot, BRAND.burns * .6); h.hp = Math.min(h.max, h.hp + LAMP.heals); w.cue('eburst', q.x, 1.1); w.cue('eglow', q.x); w.cue('crelief', h.x, 1, .5); w.shake(4); w.flash(.3); w.say({ k: 'mend', x: h.x, z: h.z }); w.say({ k: 'own', what: 'lit', x: q.x + LAMP.arm, z: -q.at, y: LAMP.high, n: i }); return i;
    }
    for (const q of others) if (cuts(q.x, q.y + 12)) this.takes(w, q.x, q.y + 20); return -1;
  }
}
/** Whether that point lies in one of the lights, and how brightly: 1 in its middle, 0 at its edge. */
export const shines = (l: readonly Light[], x: number, y: number) => l.reduce((n, q) => Math.max(n, 1 - Math.hypot(x - q.x, (y - q.y) * .8) / q.r), 0);
/** Whoever is there of his own will. */
export type Cuts = (h: Actor, hit: Hit, x: number, at: number) => boolean;
