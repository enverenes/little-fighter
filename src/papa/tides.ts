// Other ways in which the sea can come when he calls for the wave or for the lights (lent.ts). Which of them it is stands in `kinds`. What they look like is in shoals.ts.
import { isSmall, type Hit } from './moves';
import type { Lent } from './lent';
import type { Actor, World } from './world';

const blow = (dmg: number, push: number, lift: number, stop: number, shake: number, breaks = false): Hit => ({ dmg, from: 0, to: 0, depth: 0, push, ...(lift ? { lift } : {}), stop, shake, ...(breaks ? { breaks } : {}) }) as Hit;
/** THE GREAT WAVE: where it stands up, from when to when and how fast it runs, when its lip strikes the stones, how far that reaches, and how long it is to be seen. */
export const SURGE = { ahead: 64, from: 10, to: 37, fast: 2.5, lands: 38, back: 52, reach: 152, lasts: 67, hit: blow(21, 7, 4.6, 6, 9, true) } as const;
/** THE SPOUTS: how many, where the first, how far apart, how long one after the other, when each strikes, how wide, how long it lasts. */
export const SPOUT = { n: 4, ahead: 56, apart: 50, each: 6, bites: 5, until: 13, half: 24, lasts: 53, hit: blow(21, 2.2, 7.4, 4, 6, true) } as const;
/** THE DROWNED: the same, and when they have got hold of somebody and when they close their hands. */
export const DROWNED = { n: 3, ahead: 62, apart: 66, each: 7, holds: 8, until: 16, bites: 22, half: 38, lasts: 65, hit: blow(21, 1.2, 0, 7, 7, true) } as const;
/** THE HARPOONS: where they hang over him, when the first goes and how long after it the next, how fast, how long they stick, and how far they see. */
export const SPEAR = { at: [[-34, -98], [-4, -118], [28, -104]], each: 4, grows: 7, goes: 25, then: 6, fast: 21, sticks: 15, far: 360, high: 220, hit: blow(9, 1.4, 0, 4, 4) } as const;
/** THE GULLS: the same. */
export const GULL = { at: [[-46, -112], [4, -136], [46, -118]], each: 4, goes: 30, then: 7, fast: 13.5, hit: blow(9, 2, 0, 4, 4) } as const;

export type Shape = 'surge' | 'spout' | 'drowned' | 'spear' | 'gull';
/** `s` is smaller the higher it is, as in lent.ts. `a`: how far it is turned up, in degrees. `st`: what it is doing just now. */
export interface Tide { k: Shape; x: number; s: number; dir: 1 | -1; /** Less than 0: not yet. */ t: number; n: number; vx: number; vs: number; a: number; foe: number; st: 'waits' | 'flies' | 'sticks' | 'goes'; /** Since then. */ u: number; dx: number; ds: number; hit: number[] }

export class Tides {
  all: Tide[] = [];
  /** What came to an end just now, for whoever draws it. */ ends: { k: 'hit' | 'breaks'; x: number; s: number; a: number }[] = [];
  constructor(private lent: Lent) {}
  get any() { return this.all.length > 0; }
  private put(k: Shape, x: number, s: number, dir: 1 | -1, n: number, wait = 0): Tide { const q: Tide = { k, x, s, dir, t: -wait, n, vx: 0, vs: 0, a: 0, foe: 0, st: 'waits', u: 0, dx: 0, ds: 0, hit: [] }; this.all.push(q); return q; }
  /** They stand one behind the other, as far as there is ground. */
  private row(w: World, a: Actor, k: Shape, r: { n: number; ahead: number; apart: number; each: number }) { let s = a.z; for (let i = 0; i < r.n; i++) { const x = a.x + a.face * (r.ahead + i * r.apart), g = this.lent.ground(w, { s }, x); if (g === null) break; s = g; this.put(k, x, s, a.face, i, i * r.each); } }
  wave(w: World, a: Actor, kind: number) { if (kind === 1) this.put('surge', a.x + a.face * SURGE.ahead, a.z, a.face, 0); else this.row(w, a, kind === 2 ? 'spout' : 'drowned', kind === 2 ? SPOUT : DROWNED); }
  lights(w: World, a: Actor, kind: number) { const at = kind === 2 ? SPEAR : GULL; for (let i = 0; i < 3; i++) { const q = this.put(kind === 2 ? 'spear' : 'gull', a.x + a.face * 33, a.z - a.y - 42, a.face, i, i * at.each); if (kind === 3) { q.vx = a.face * [-3.4, .8, 4.6][i]; q.vs = [-6.4, -8, -6.6][i]; q.a = 45; } } }

  tick(w: World) { this.ends = []; for (const q of this.all) { if (q.t++ < 0) continue; this[q.k](w, q); } this.all = this.all.filter(q => q.t < 900); }
  /** Everybody within so far of it, on the same ground. */
  private near(w: World, q: Tide, from: number, to: number, high = 130) { return w.foes().filter(f => { const d = (f.x - q.x) * q.dir, half = w.half(f), s = f.z - f.y; return f.hp > 0 && f.move !== 'dying' && d > from - half * .6 && d < to + half * .6 && s < q.s + 34 && s > q.s - high && (w.land || Math.abs(f.z - q.s) < 40); }); }
  private once(w: World, q: Tide, l: Actor[], hit: Hit, sound: string) { for (const f of l) if (!q.hit.includes(f.id)) { q.hit.push(f.id); this.lent.strikes(w, f, hit, q.dir); w.cue(sound, f.x, 1, .8); } }

  private surge(w: World, q: Tide) {
    if (q.t > SURGE.from && q.t <= SURGE.to) { const x = q.x + q.dir * SURGE.fast, s = this.lent.ground(w, q, x + q.dir * 40); if (s !== null) { q.x = x; q.s += Math.max(-3, Math.min(4, s - q.s)); for (const f of this.near(w, q, -46, 80)) if (isSmall(f.who)) f.x += q.dir * Math.min(4.2, Math.max(.6, (88 - (f.x - q.x) * q.dir) * .045)); } }
    if (q.t === SURGE.lands) { w.cue('lentcrash', q.x + q.dir * 90); w.shake(12); w.kick(q.dir, 5); } if (q.t >= SURGE.lands && q.t < SURGE.lands + 7) this.once(w, q, this.near(w, q, -SURGE.back, SURGE.reach), SURGE.hit, 'splash'); if (q.t > SURGE.lasts) q.t = 999;
  }
  private spout(w: World, q: Tide) {
    if (q.t === 3) { w.cue('lentspout', q.x, 1 + q.n * .05); w.shake(5); } if (q.t >= SPOUT.bites && q.t < SPOUT.until) this.once(w, q, this.near(w, q, -SPOUT.half, SPOUT.half, 150).filter(f => !this.all.some(o => o !== q && o.k === 'spout' && o.hit.includes(f.id))), SPOUT.hit, 'splash'); if (q.t > SPOUT.lasts) q.t = 999;
  }
  private drowned(w: World, q: Tide) {
    if (q.t === 1) w.cue('lentpool', q.x, .94 + q.n * .06, .8); if (q.t === 5) w.cue('splash', q.x, .8, .7);
    if (q.t >= DROWNED.holds && q.t < DROWNED.until) for (const f of this.near(w, q, -DROWNED.half, DROWNED.half)) if (!q.hit.includes(-f.id) && !this.all.some(o => o.k === 'drowned' && o.hit.includes(-f.id))) { q.hit.push(-f.id); w.cue('grip', f.x, 1, .8); if (isSmall(f.who)) { f.freeze = Math.max(f.freeze, DROWNED.bites - q.t); f.vx = 0; } }
    if (q.t === DROWNED.bites) { const l = this.near(w, q, -DROWNED.half, DROWNED.half).filter(f => q.hit.includes(-f.id)); w.cue('lentwring', q.x, .96 + q.n * .05, l.length ? 1 : .5); if (l.length) w.shake(7); for (const f of l) this.lent.strikes(w, f, DROWNED.hit, q.dir); } if (q.t > DROWNED.lasts) q.t = 999;
  }
  /** Whom it is meant for: everybody gets one before anybody gets two. */
  private whom(w: World, q: Tide): Actor | undefined {
    const l = w.foes().filter(f => f.hp > 0 && f.move !== 'dying' && !w.now(f).gone && Math.abs(f.x - w.hero.x) < SPEAR.far && Math.abs(f.z - f.y - q.s) < SPEAR.high + 60), had = l.find(f => f.id === q.foe); if (had) return had; const n = (f: Actor) => this.all.filter(o => o !== q && o.foe === f.id).length; return l.sort((a, b) => n(a) - n(b) || Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x))[0];
  }
  private hangs(w: World, q: Tide, at: readonly (readonly number[])[]): [number, number] { const h = w.hero; return [h.x + q.dir * at[q.n][0], h.z - h.y + at[q.n][1]]; }
  private aims(w: World, q: Tide): [number, number, Actor | undefined] { const f = this.whom(w, q); q.foe = f?.id ?? 0; if (!f) return [q.x + q.dir * 160, q.s + 70, f]; const [x, s] = this.lent.middle(w, f); return [x, s + [-8, 4, -2][q.n], f]; }
  private lands(w: World, q: Tide, f: Actor, hit: Hit) { this.ends.push({ k: 'hit', x: q.x, s: q.s, a: Math.atan2(q.vs, q.vx) * 180 / Math.PI }); w.cue('lentburst', q.x, .94 + q.n * .07); this.lent.strikes(w, f, hit, Math.sign(q.vx) || q.dir); }
  private spear(w: World, q: Tide) {
    if (q.st === 'waits') {
      const [x, s] = this.hangs(w, q, SPEAR.at), [tx, ts] = this.aims(w, q), a = Math.atan2(ts - s, tx - x), back = q.t > SPEAR.goes - 6 ? Math.min(7, q.t - SPEAR.goes + 6) * 1.5 : 0; if (q.t === 1) w.cue('lentring', x, 1 + q.n * .12, .8); q.x = x - Math.cos(a) * back; q.s = s - Math.sin(a) * back + Math.round(Math.sin((q.t + q.n * 9) / 7) * 1.6); q.a = a * 180 / Math.PI; q.dir = Math.cos(a) < 0 ? -1 : 1;
      if (q.t >= SPEAR.goes + q.n * (SPEAR.then - SPEAR.each)) { q.st = 'flies'; q.u = 0; q.vx = Math.cos(a) * SPEAR.fast; q.vs = Math.sin(a) * SPEAR.fast; w.cue('lentshot', q.x, .95 + q.n * .06); } return;
    }
    q.u++; const f = w.foes().find(o => o.id === q.foe);
    if (q.st === 'flies') {
      if (f && f.hp > 0) { const [x, s] = this.aims(w, q), d = Math.hypot(x - q.x, s - q.s); if (d <= SPEAR.fast + 6) { const k = Math.max(0, d - 16) / (d || 1); q.x += (x - q.x) * k; q.s += (s - q.s) * k; q.st = 'sticks'; q.u = 0; q.dx = q.x - f.x; q.ds = q.s - (f.z - f.y); this.lands(w, q, f, SPEAR.hit); return; } const a = Math.atan2(s - q.s, x - q.x); q.vx = Math.cos(a) * SPEAR.fast; q.vs = Math.sin(a) * SPEAR.fast; q.a = a * 180 / Math.PI; }
      q.x += q.vx; q.s += q.vs; if (w.land && (w.land.stone(q.x, -q.s) || w.land.under(q.x, -q.s + 12, 2) > -q.s - 4) || !w.land && q.s > w.hero.z) { q.st = 'sticks'; q.u = 0; q.foe = 0; w.cue('clink', q.x, 1.1, .7); } else if (q.u > 40) q.t = 999; return;
    }
    if (f) { q.x = f.x + q.dx; q.s = f.z - f.y + q.ds; } if (q.u > SPEAR.sticks) { this.ends.push({ k: 'breaks', x: q.x, s: q.s, a: 0 }); w.cue('splash', q.x, 1.3, .5); q.t = 999; }
  }
  private gull(w: World, q: Tide) {
    const turnTo = (x: number, s: number, v: number, k: number) => { const d = Math.hypot(x - q.x, s - q.s) || 1; q.vx += ((x - q.x) / d * v - q.vx) * k; q.vs += ((s - q.s) / d * v - q.vs) * k; }, leans = (much = 1) => { q.a += (Math.atan2(-q.vs, Math.abs(q.vx)) * 180 / Math.PI * much - q.a) * (much < 1 ? .25 : .6); if (Math.abs(q.vx) > .6) q.dir = q.vx < 0 ? -1 : 1; };
    if (q.st === 'waits') {
      if (q.t === 1) w.cue('lentgull', q.x, .92 + q.n * .1, .8); const [x, s] = this.hangs(w, q, GULL.at), c = q.t / 8 + q.n * 2.1; if (q.t > 5) turnTo(x + Math.cos(c) * 26, s + Math.sin(c) * 12, 4.6, .14); q.x += q.vx; q.s += q.vs; leans(.55);
      if (q.t >= GULL.goes + q.n * (GULL.then - GULL.each)) { q.st = 'flies'; q.u = 0; w.cue('lentgull', q.x, 1.1 + q.n * .08, .6); } return;
    }
    q.u++; if (q.st === 'flies') {
      const [x, s, f] = this.aims(w, q); turnTo(x, s, Math.min(GULL.fast, 3 + q.u * 1.1), Math.min(.6, .12 + q.u * .03)); q.x += q.vx; q.s += q.vs; leans(); if (f && Math.hypot(x - q.x, s - q.s) < GULL.fast + 4) { this.lands(w, q, f, GULL.hit); q.st = 'goes'; q.u = 0; q.vx *= .5; q.vs = -2; } else if (q.u > 70) q.st = 'goes'; return;
    }
    q.vs += (-7.4 - q.vs) * .16; q.vx += (q.dir * 5.4 - q.vx) * .1; q.x += q.vx; q.s += q.vs; leans(); if (q.u > 24) { this.ends.push({ k: 'breaks', x: q.x, s: q.s, a: 0 }); q.t = 999; }
  }
}
