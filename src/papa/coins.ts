// What the coast owes him. Everybody who fell here once had a purse for the crossing: old silver with a hole in it, strung on a cord. Who falls again loses it. It bursts out of him, rings on the stone, lies there for a breath, and then piece by piece it remembers who it belongs to now.
// The rules only know how much he has. Where each piece is on its way to him is known here as well, so that the number at the edge of the picture grows with every piece that arrives and not before. mint.ts draws it.
import { isSmall, type Who } from './moves';
import type { Actor, Place, World } from './world';

/** What each of them has on him. Whoever isn't named here has what most of them have. */
const WORTH: Partial<Record<Who, number>> = { fisher: 10, hound: 8, shrike: 6, wretch: 8, ladler: 14, lurer: 14, listener: 16, mower: 28, husk: 26, whaler: 26, jailer: 30, warden: 34, echo: 36, bearer: 40, mender: 400, giant: 500 };
export const worth = (who: Who) => WORTH[who] ?? (isSmall(who) ? 12 : 450);
/** Those of them who carry iron a blade can be mended with: how often. */
const IRON: Partial<Record<Who, number>> = { whaler: .16, jailer: .16, warden: .2, echo: .2, bearer: .3 };
/** What lies where he fell. */
export interface Lost { readonly place: Place; readonly x: number; readonly at: number; readonly n: number }
/** How long a piece lies before the first one leaves, how long after it the next one, and for how long it flies. How many burst out of a small one, of a large one and of a great one at most. How near he has to come to what he has lost. */
export const COINS = { lies: 24, next: 4, flies: 46, /** From when on it circles him, how wide and how often, and how long its light is seen behind it. */ rounds: .5, wide: 25, turns: 1.45, tail: 15, few: 5, some: 9, many: 34, near: 26, pull: .32, shows: 170 } as const;
/** One piece. While it flies `u` goes from 0 to 1: it leaps up, falls towards him wherever he is by then, circles him closer and closer, and is gone in him. */
export interface Coin { x: number; y: number; vx: number; vy: number; /** Ticks since it came out; below 0 it is still inside. */ t: number; s: 'falls' | 'lies' | 'flies'; u: number; /** When it leaves. */ goes: number; worth: number; iron: boolean; /** Where in its turning it is, and how fast it turns. */ spin: number; turns: number; hops: number; from: readonly [number, number]; /** Where on its circle it begins, which way round, and how high it leaps. */ way: readonly [angle: number, dir: number, high: number]; /** It is behind him just now. */ back: boolean; /** Where it has just been, the newest last. */ trail: (readonly [x: number, y: number, back: boolean])[] }
/** The tune they make, piece by piece: how much higher than the first. */
const TUNE = [.749, .841, 1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52] as const;

export class Purse {
  coins: Coin[] = []; /** How long the number is still seen, and how long ago the last piece arrived. */ shows = 0; rang = 99; /** How long ago the last one of many arrived. */ whole = 99; /** How many have arrived one after the other. */ run = 0;
  private readonly alive = new Set<number>(); private seed = 4711; private dead = false; private hush = 0;
  constructor(/** What he has. */ public have = 0, /** What lies where he fell. */ public lost: Lost | null = null, /** Iron for his blades. */ public iron = 0) {}
  /** What has already reached him. */
  get shown() { return this.have - this.coins.reduce((n, c) => n + (c.iron ? 0 : c.worth), 0); }
  /** Whether what he lost lies here. */
  here(w: World) { return this.lost && this.lost.place === w.place ? this.lost : null; }
  /** It has its own luck: what bursts out of somebody never changes how the next one fights. */
  private any() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  /** He gives some of it away. */
  pays(n: number, iron = 0) { if (n > this.have || iron > this.iron) return false; this.have -= n; this.iron -= iron; this.shows = COINS.shows; return true; }

  tick(w: World) {
    if (this.shows > 0) this.shows--; this.rang++; this.whole++; if (this.hush > 0) this.hush--; if (this.rang > 40) this.run = 0; const h = w.hero;
    for (const a of w.everybody) { if (a === h || a.meek) continue; if (a.hp > 0) this.alive.add(a.id); else if (this.alive.delete(a.id) && !w.turned) this.spills(w, a); }
    if (h.hp <= 0 && !this.dead) this.drops(w, h); this.dead = h.hp <= 0; const l = this.here(w); if (l && !this.dead && !w.scene && Math.abs(h.x - l.x) < COINS.near && Math.abs(h.at! + h.y - l.at) < 40) this.takes(w, l);
    for (const c of this.coins) this.moves(w, c, h); this.coins = this.coins.filter(c => c.u < 1);
  }
  /** Somebody has fallen. It is his at once, whatever happens to him on the way. */
  private spills(w: World, a: Actor) {
    const all = worth(a.who), n = !isSmall(a.who) ? COINS.many : all < 20 ? COINS.few : COINS.some, up = isSmall(a.who) ? 22 : 40; this.have += all; const iron = !isSmall(a.who) ? 1 : this.any() < (IRON[a.who] ?? 0) ? 1 : 0; this.iron += iron;
    this.burst(a.x, a.at! + Math.max(0, a.y) + up, all, n, Math.sign(a.x - w.hero.x) || 1, isSmall(a.who) ? 1 : 1.35, iron); w.cue('purse', a.x, isSmall(a.who) ? 1.1 : .85, isSmall(a.who) ? .5 : 1); w.say({ k: 'purse' });
  }
  /** Somebody else hid it there and never came back for it. */
  finds(w: World, x: number, y: number, n: number) { if (w.run) return; this.have += n; this.burst(x, y, n, COINS.some, 0, .9, 0, true); w.cue('purse', x, 1.1, .7); w.say({ k: 'purse' }); }
  /** So many pieces that are worth so much together. `air`: they don't come down first. */
  private burst(x: number, y: number, all: number, n: number, dir: number, force: number, iron = 0, air = false) {
    n = Math.min(n, Math.max(1, all)); const each = Math.floor(all / n); let rest = all - each * n; for (let i = 0; i < n + iron; i++) {
      const k = n > 1 ? i / (n - 1) : .5, side = (this.any() - .5) * 2.6 + dir * .7, a = this.any(), b = this.any(), piece = i < n;
      this.coins.push({ x: x + side * 2, y: y + (a - .5) * 8, vx: side * force * (air ? .8 : 1), vy: (3 + b * 2.6) * force * (air ? 1.25 : 1), t: -Math.floor(k * n * (n > 12 ? .55 : .9)), s: 'falls', u: 0, goes: (air ? 20 : COINS.lies + 26) + Math.round(i * (n > 12 ? 1.7 : COINS.next)), worth: piece ? each + (rest-- > 0 ? 1 : 0) : 1, iron: !piece, spin: a * 6, turns: .22 + b * .3, hops: 0, from: [0, 0], way: [0, 1, 0], back: false, trail: [] });
    }
  }
  /** He falls. All of it stays there, and what he lost before that is gone for good. */
  private drops(w: World, h: Actor) {
    const s = w.land!.safe, n = this.have; this.coins = []; this.have = 0; this.lost = n > 0 ? { place: w.place, x: Math.round(s.x), at: Math.round(s.at), n } : null; if (n > 0) { this.shows = COINS.shows; w.cue('purse', h.x, .7, .9); } w.say({ k: 'purse' });
  }
  /** He is back. It leaps up to him. */
  private takes(w: World, l: Lost) { this.lost = null; this.have += l.n; this.burst(l.x, l.at + 5, l.n, 22, 0, 1.15, 0, true); w.cue('purse', l.x, 1, 1); w.cue('eglow', l.x, 1.3, .5); w.say({ k: 'purse' }); w.say({ k: 'own', what: 'hoard', x: l.x, z: -l.at, y: 0, n: 1 }); }

  private moves(w: World, c: Coin, h: Actor) {
    if (c.t++ < 0) return; const l = w.land!; c.spin += c.turns;
    if (c.s === 'flies') {
      if (this.dead) { c.u = 1; return; } c.trail.push([c.x, c.y, c.back]); if (c.trail.length > COINS.tail) c.trail.shift(); c.u = Math.min(1, c.u + 1 / COINS.flies); const u = c.u, R = COINS.rounds, near = Math.min(1, u / R), e = near * near * (3 - 2 * near), r = COINS.wide * (1 - Math.max(0, (u - R) / (1 - R)) ** 1.6), a = c.way[0] + c.way[1] * Math.PI * 2 * COINS.turns * u ** 1.25, tx = h.x + Math.cos(a) * r, ty = h.at! + h.y + 15 + 16 * u - Math.sin(a) * r * .34;
      c.x = c.from[0] + (tx - c.from[0]) * e; c.y = c.from[1] + (ty - c.from[1]) * e + Math.sin(Math.PI * near) * c.way[2] * (1 - near * .5); c.back = near > .55 && Math.sin(a) < 0; c.turns = .5; if (c.u >= 1) this.comes(w, c); return;
    }
    if (c.t >= c.goes && !this.dead && !w.scene) { const away = c.x > h.x ? 1 : -1; c.s = 'flies'; c.from = [c.x, c.y]; c.way = [(away > 0 ? 0 : Math.PI) + (this.any() - .5) * 1.1, -away, 26 + this.any() * 34]; return; }
    if (c.s === 'lies') return; const y = c.y; c.vy -= COINS.pull; c.y += c.vy; if (c.vx && l.stone(c.x + c.vx, y + 2)) c.vx *= -.5; c.x += c.vx; const g = l.under(c.x, y + 1, 1);
    if (c.vy < 0 && c.y <= g && y >= g - 1) { c.y = g; c.hops++; if (!this.hush) { this.hush = 3; w.cue('coin', c.x, .8 + this.any() * .35 + (c.iron ? -.35 : 0), .5 / c.hops); } if (c.hops > 2 || c.vy > -1.4) { c.s = 'lies'; c.vx = c.vy = 0; } else { c.vy *= -.44; c.vx *= .62; c.turns *= .8; } }
  }
  /** One more. Together they make a little tune that climbs, and the last one closes it. */
  private comes(w: World, c: Coin) { const h = w.hero, end = !this.coins.some(o => o !== c && o.u < 1); if (this.rang > 2 || !this.run) { w.cue('gather', h.x, TUNE[Math.min(this.run, TUNE.length - 1)], this.run ? .4 : .46); this.run++; this.rang = 0; } this.shows = COINS.shows; if (end) { this.whole = 0; w.cue('gathered', h.x, 1, .6); } }
}
