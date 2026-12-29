// The great hammer at the top of the tower, cast as the face of somebody who sleeps. It has no legs and no will: somebody far above hauls it up on one, waits on two and lets go on three.
// Nobody can hurt the iron. Three bands hold it together, and one can only reach them while it lies there. Whoever leaps on to it goes up with it, and up there is the hook it hangs on.
// The one in the street is in ram.ts.
import { EMBER } from './flint';
import type { Slab } from './land';
import type { Hit } from './moves';
import { within } from './pace';
import { flattens, STAMP, under } from './stamps';
import type { Rival } from './stretch';
import type { Actor, World } from './world';

/** How much one band takes, how many there are, how high it hangs, how tall and how wide it is. */
export const MAUL = { band: 118, bands: 3, high: 150, tall: 138, half: 46, wakes: 90 } as const;
/** Ticks from one count to the next with three, two and one band, how long it lies then, and how fast it comes after him. */
const COUNT = [62, 56, 50] as const, LIES = [118, 100, 92] as const, CHASE = [1.4, 1.65, 1.85] as const;
/** With one band left it falls twice. */
const AGAIN = 52;
/** What runs over up there while it hangs: so many ticks it drips, then it pours on whoever stands on the iron. */
export const RUNS = { drips: 46, pours: 26, dmg: 12 } as const;
type State = 'sleeps' | 'up' | 'lies' | 'again' | 'broken';

export class Maul implements Rival {
  readonly own = true; readonly a: Actor; state: State = 'sleeps'; t = 0; bands: number = MAUL.bands; private from = 0; private twice = false; private blow = ''; /** The two small ones over the galleries: ticks since each came down, and which one falls this time. */ readonly side = [99, 99]; which = -1; /** Since when each gallery lies in pieces, or -1: it comes after him there too. */ readonly broke = [-1, -1];
  constructor(w: World, readonly slab: Slab, readonly hall: { x0: number; x1: number; at: number; sides: readonly { x: number; w: number; at: number }[] }, readonly galleries: readonly Slab[]) {
    const a = this.a = w.person('ram', (hall.x0 + hall.x1) / 2, -hall.at, -1, MAUL.band * MAUL.bands); a.at = hall.at; a.y = MAUL.high + 40; slab.on = false; w.set(a, 'idle'); w.actors.push(a); this.puts((s, x, top) => { s.x = x; s.top = top; });
  }
  get up() { return this.state !== 'sleeps' && this.state !== 'broken'; }
  get k() { return COUNT[Math.min(2, MAUL.bands - this.bands)]; }
  private to(s: State) { this.state = s; this.t = 0; }
  private puts(moves: (s: Slab, x: number, top: number) => void) { moves(this.slab, this.a.x - MAUL.half, this.hall.at + this.a.y + MAUL.tall); }
  /** He has come in: it drops for the first time, where nobody stands. */
  wakes(w: World) { this.slab.on = true; this.to('again'); this.t = AGAIN - STAMP.fall; w.phase = 1; }
  /** It no longer follows him: from here on he can see where it will fall. */
  private get follows() { return Math.min(this.k * 1.5, 2 * this.k - 30); }
  /** So near it is to falling, from 0 to 1. */ get sure() { return this.state === 'up' ? Math.max(0, (this.t - this.follows) / (2 * this.k - this.follows)) : this.state === 'again' ? Math.max(0, (this.t - 20) / (AGAIN - 20)) : 0; }
  /** What runs over: ticks since it began to drip, or nothing. */
  get runs() { return this.state === 'up' && this.t > this.k * .5 ? this.t - this.k * .5 : -1; }

  think() {} after() {}
  tick(w: World, moves: (s: Slab, x: number, top: number) => void) {
    const a = this.a, h = w.hero, { x0, x1, at, sides } = this.hall; a.z = -at; a.at = at; this.t++; for (const i of [0, 1]) { this.side[i]++; if (this.broke[i] >= 0) this.broke[i]++; } if (a.freeze > 0) { this.t--; return; }
    if (this.state === 'sleeps') { this.puts(moves); return; } if (this.state === 'broken') { if (this.t > MAUL.wakes) a.y -= Math.min(9, (this.t - MAUL.wakes) * .5); return; }
    const k = this.k, on = w.land!.on(h) === this.slab, after = (v: number) => { a.x = Math.max(x0 + MAUL.half, Math.min(x1 - MAUL.half, a.x + within(h.x - a.x, v))); };
    if (this.state === 'up') {
      if (this.t === 1) { this.from = a.y; w.cue('chaul', a.x, .9); w.cue('clift', a.x, .9); const n = h.x < (x0 + x1) / 2 ? 0 : 1; this.which = this.bands === MAUL.bands && h.at! <= at || this.broke[n] >= 0 ? -1 : n; }
      const u = Math.max(0, Math.min(1, this.t / STAMP.up)); a.y = this.from + (MAUL.high - this.from) * u * u * (3 - 2 * u); if (this.t > STAMP.up * .5 && this.t < this.follows && !on) after(CHASE[Math.min(2, MAUL.bands - this.bands)]);
      if (this.t === k) { w.cue('clift', a.x, 1.1); if (this.which >= 0) { const s = sides[this.which]; this.side[this.which] = 0; flattens(w, s.x, s.w / 2, s.at); w.cue('cslam', s.x, 1.24); w.shake(6); w.say({ k: 'own', what: 'stamps', x: s.x, z: -s.at, y: 0, n: s.w }); } }
      const r = this.runs; if (r === RUNS.drips) { w.cue('cpour', a.x); w.cue('lsplash', a.x, .8, .7); } if (r >= RUNS.drips && r < RUNS.drips + RUNS.pours && on && h.y < 30 && r % 12 === 0) { w.hurt(h, { dmg: RUNS.dmg, from: 0, to: 0, depth: 0, push: 4, lift: 4.4, stop: 6, shake: 5, breaks: true }, { ...h, id: -1, who: 'ram' }, h.x < a.x ? -1 : 1); w.cue('burnt', h.x); }
      if (this.t > 2 * k - STAMP.fall) { const d = (this.t - 2 * k + STAMP.fall) / STAMP.fall; a.y = MAUL.high * (1 - d * d); } if (this.t >= 2 * k) this.falls(w, this.bands < MAUL.bands);
    } else if (this.state === 'again') { // up a little, after him, and down once more
      const u = this.t / 14, d = (this.t - AGAIN + STAMP.fall) / STAMP.fall, high = this.from || 74; a.y = d > 0 ? high * (1 - d * d) : high * Math.min(1, u) ** .6; if (this.t > 6 && this.t < 22 && !on) after(3); if (this.t >= AGAIN) this.falls(w, true);
    } else { a.y = 0; if (this.t >= LIES[Math.min(2, MAUL.bands - this.bands)] && h.hp > 0) this.to('up'); }
    this.puts(moves); const top = at + a.y + MAUL.tall; if (!under(h, a.x, MAUL.half, at + a.y, top)) this.slab.on = true; else if (this.state === 'lies' && this.t < 2 || this.state === 'up' && this.t > 2 * k - STAMP.fall || this.state === 'again' && this.t > AGAIN - STAMP.fall) this.slab.on = false;
    const hit = w.now(h).hit, key = h.move + h.step; if (!hit) this.blow = ''; else if (on && key !== this.blow && !h.freeze) { this.blow = key; this.bangs(w, a, hit, h, h.face); } // on top of it every blow meets the bands
  }
  private falls(w: World, ring: boolean) {
    const a = this.a; a.y = 0; this.from = 0; flattens(w, a.x, MAUL.half, this.hall.at, 20);
    for (const [i, g] of this.galleries.entries()) if (g.on && a.x + MAUL.half > g.x + 8 && a.x - MAUL.half < g.x + g.w - 8) { flattens(w, a.x, MAUL.half, g.top, 20); g.on = false; this.broke[i] = 0; w.cue('pcrash', a.x, .7); w.cue('rfall', a.x, .9); w.say({ k: 'own', what: 'gallery', x: g.x + g.w / 2, z: -g.top, y: 0, n: i }); } // what is over his head is no roof
     w.cue('cslam', a.x, .8); w.cue('ground', a.x, .7, .7); w.shake(13); w.kick(1, 5.5, 1); w.say({ k: 'own', what: 'stamps', x: a.x, z: -this.hall.at, y: 0, n: 200 }); if (ring) w.rings.push({ x: a.x, z: a.z, r: 40, spent: false });
    const more = this.bands === 1 && this.state === 'up' && !this.twice; this.twice = more; this.to(more ? 'again' : 'lies'); if (more) this.from = 74;
  }
  /** A blow against the bands. Says whether it met anything. */
  bangs(w: World, a: Actor, hit: Hit, by: Actor, dir: number): boolean {
    const on = w.land!.on(w.hero) === this.slab; if (this.state === 'sleeps' || this.state === 'broken' || this.state !== 'lies' && !w.great && !on) return false; const burns = by === w.hero && w.hot > 0 && !w.great, dmg = hit.dmg * (burns ? EMBER.edge : 1) * (hit.breaks ? 1.15 : 1);
    by.freeze = Math.max(by.freeze, hit.stop); a.freeze = Math.max(a.freeze, hit.stop); a.flash = 4; a.hp -= dmg; if (!w.great) w.rage = Math.min(100, w.rage + dmg * .42); w.cue('uclank', a.x, .72 + w.rand() * .16); w.shake(hit.breaks ? 5 : 2); w.kick(dir, hit.breaks ? 4.5 : 1.8 + hit.dmg / 7.5);
    w.say({ k: 'spark', x: on ? by.x + dir * 18 : a.x - dir * 38, z: on ? -(this.hall.at + a.y + MAUL.tall) : a.z, y: on ? 6 : 40 + w.rand() * 30, dir: -dir, kind: 'iron', big: hit.dmg > 9 }); if (a.hp <= (this.bands - 1) * MAUL.band) this.bursts(w, a); return true;
  }
  private bursts(w: World, a: Actor) {
    this.bands--; a.hp = this.bands * MAUL.band; w.cue('cband', a.x); w.cue('crelief', a.x, .8, .6); w.shake(11); w.kick(1, 6, -1); w.flash(.5); w.slow = 26; w.rings = []; for (const s of [-1, 1] as const) for (let i = 0; i < 2; i++) w.say({ k: 'spark', x: a.x + s * 30, z: a.z, y: a.y + 60 + i * 30, dir: s, kind: 'iron', big: true });
    w.set(a, 'cracked'); if (this.bands > 0) { w.phase = 2; this.twice = false; if (this.state === 'lies') { this.to('up'); this.t = -20; } return; } a.y = Math.max(0, a.y); w.slow = 60; w.flash(1); this.slab.on = false; this.to('broken'); w.set(a, 'broken');
  }
  wear() {}
  /** The great blow has thrown it down. */
  stagger(w: World) { if (!this.up) return; this.a.y = 0; this.twice = false; this.to('lies'); w.cue('cslam', this.a.x, .9); }
}
