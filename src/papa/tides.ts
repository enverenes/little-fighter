// What he throws of what the sea lends him (lent.ts): three harpoons that find their way by themselves, and a ball of the deep that takes in whoever it meets. What they look like is in shoals.ts.
import { isSmall, type Hit } from './moves';
import type { Lent } from './lent';
import type { Actor, World } from './world';

const blow = (dmg: number, push: number, lift: number, stop: number, shake: number, breaks = false): Hit => ({ dmg, from: 0, to: 0, depth: 0, push, ...(lift ? { lift } : {}), stop, shake, ...(breaks ? { breaks } : {}) }) as Hit;
/** THE HARPOONS: where they hang over him, when the first goes and how long after it the next, how fast, how long they stick, and how far they see. */
export const SPEAR = { at: [[-34, -98], [-4, -118], [28, -104]], each: 4, grows: 7, goes: 25, then: 6, fast: 21, sticks: 15, far: 360, high: 220, hit: blow(9, 1.4, 0, 4, 4) } as const;
/** THE BALL: where it leaves his blade, how large it gets and in how many ticks, how fast it flies and what it keeps of that from tick to tick, how slow it may get, for how long it flies if it meets nobody. Who is small is drawn into it, so quickly, at most so many, and for so long it holds them and carries them along, round and round; then it closes, and bursts so far around. How each of them is thrown out of it: so much of the push, and so much of the lift. They fall from up there, and that hurts as well (land.ts). */
export const ORB = { ahead: 50, up: 52, r: 48, swells: 14, fast: 8.6, keeps: .945, least: 1.5, flies: 44, pulls: .2, room: 3, turns: .12, carries: 2.5, holds: 36, shuts: 7, wide: 76, hit: blow(17, 6.4, 3.4, 6, 10, true), out: [[1, 1], [.62, 1.3], [1.3, .75]] } as const;

/** `s` is smaller the higher it is, as in lent.ts. `a`: how far it is turned, in degrees. `st`: what it is doing just now, and `u` since when. */
export interface Spear { x: number; s: number; dir: 1 | -1; /** Less than 0: not yet. */ t: number; n: number; vx: number; vs: number; a: number; foe: number; st: 'waits' | 'flies' | 'sticks'; u: number; dx: number; ds: number }
/** `r`: how large it is just now. `has`: whom it has taken in. */
export interface Orb { x: number; s: number; dir: 1 | -1; t: number; v: number; r: number; st: 'flies' | 'holds' | 'shuts'; u: number; has: Actor[] }

export class Tides {
  spears: Spear[] = []; orb: Orb | null = null;
  /** What came to an end just now, for whoever draws it. */ ends: { k: 'hit' | 'breaks' | 'bursts'; x: number; s: number; a: number }[] = [];
  constructor(private lent: Lent) {}
  get any() { return this.spears.length > 0 || !!this.orb; }
  throws(a: Actor) { this.orb = { x: a.x + a.face * ORB.ahead, s: a.z - a.y - ORB.up, dir: a.face, t: 0, v: ORB.fast, r: ORB.r * .6, st: 'flies', u: 0, has: [] }; }
  calls(a: Actor) { for (let i = 0; i < SPEAR.at.length; i++) this.spears.push({ x: a.x + a.face * 33, s: a.z - a.y - 42, dir: a.face, t: -i * SPEAR.each, n: i, vx: 0, vs: 0, a: 0, foe: 0, st: 'waits', u: 0, dx: 0, ds: 0 }); }

  tick(w: World) { this.ends = []; for (const q of this.spears) if (q.t++ >= 0) this.spear(w, q); this.spears = this.spears.filter(q => q.t < 900); if (this.orb) this.rolls(w, this.orb); }

  private rolls(w: World, q: Orb) {
    q.t++; q.u++; const to = (st: Orb['st']) => { q.st = st; q.u = 0; }, grown = Math.min(1, .6 + .4 * q.t / ORB.swells); q.v = q.st === 'flies' ? Math.max(ORB.least, q.v * ORB.keeps) : q.st === 'shuts' ? q.v * .6 : q.v + (ORB.carries * Math.max(0, 1 - q.u / ORB.holds) - q.v) * .2; q.r = ORB.r * (q.st === 'shuts' ? 1 - .25 * Math.sin(q.u / ORB.shuts * Math.PI * .8) : grown);
    const x = q.x + q.dir * q.v, wall = w.land ? !!w.land.stone(x + q.dir * q.r * .7, -q.s) : x < 20 || x > w.wide - 20, floor = w.land ? -w.land.under(x, -q.s + 4, 6) : w.hero.z; if (!wall) q.x = x; if (q.st !== 'shuts') q.s += Math.max(-3, Math.min(2.4, (Math.min(floor - q.r - 4, q.s + 40) - q.s) * .2));
    if (q.st !== 'shuts') {
      let meets = wall; for (const f of w.foes()) {
        if (f.hp <= 0 || f.move === 'dying' || w.now(f).gone || q.has.includes(f)) continue; const [u, v] = this.lent.middle(w, f); if (Math.abs(u - q.x) > q.r + w.half(f) * .4 || Math.abs(v - q.s) > q.r + w.tall(f) * .35 || !w.land && Math.abs(f.z - w.hero.z) > 40) continue;
        if (!isSmall(f.who)) { meets = true; continue; } if (q.has.length >= ORB.room) continue; q.has.push(f); f.vx = f.vy = 0; w.set(f, 'thrown'); w.cue('lentgulp', f.x, .94 + q.has.length * .07); w.shake(3); if (q.st === 'flies') to('holds');
      }
      if (q.st === 'holds' && q.u % 13 === 6) w.cue('lentpool', q.x, 1 + q.u * .008, .7); if (meets || q.st === 'holds' && q.u >= ORB.holds || q.st === 'flies' && q.t >= ORB.flies) { to('shuts'); w.cue('lentshut', q.x); }
    }
    q.has = q.has.filter(f => f.hp > 0 && f.move !== 'dying'); for (const [i, f] of q.has.entries()) {
      const k = q.r / ORB.r, a = q.t * ORB.turns + i * 2.1, far = q.has.length > 1 ? 19 * k : 5, feet = q.s + 6 + Math.sin(a) * far * .8 + w.tall(f) * .5; f.freeze = Math.max(f.freeze, 2); f.face = Math.sin(a) * q.dir > 0 ? -1 : 1; f.x += (q.x + Math.cos(a) * far * q.dir - f.x) * ORB.pulls; f.y += (f.z - feet - f.y) * ORB.pulls; f.y = Math.max(.1, f.y); f.vy = 0;
    }
    if (q.st === 'shuts' && q.u >= ORB.shuts) this.bursts(w, q);
  }
  /** Whoever was in it is thrown out of it, and whoever stands near gets the rest. */
  private bursts(w: World, q: Orb) {
    this.orb = null; this.ends.push({ k: 'bursts', x: q.x, s: q.s, a: q.dir }); w.cue('lentcrash', q.x); w.shake(11); w.kick(q.dir, 4);
    for (const f of q.has) if (w.land) { const up = f.y - f.z, at = w.land.under(f.x, up + 2, 6); f.at = at; f.z = -at; f.y = Math.max(.1, up - at); }
    for (const f of w.foes()) { if (f.hp <= 0 || f.move === 'dying' || w.now(f).gone) continue; const [u, v] = this.lent.middle(w, f); if (!q.has.includes(f) && (Math.abs(u - q.x) > ORB.wide + w.half(f) * .6 || Math.abs(v - q.s) > ORB.wide + w.tall(f) * .3 || !w.land && Math.abs(f.z - w.hero.z) > 40)) continue; f.freeze = 0; const i = q.has.indexOf(f), [far, high] = ORB.out[Math.max(0, i)]; this.lent.strikes(w, f, i < 0 ? ORB.hit : { ...ORB.hit, push: ORB.hit.push * far, lift: ORB.hit.lift! * high }, i < 0 && Math.abs(f.x - q.x) > 12 ? Math.sign(f.x - q.x) : q.dir, true); w.cue('splash', f.x, 1, .7); }
  }

  /** Whom it is meant for: everybody gets one before anybody gets two. */
  private whom(w: World, q: Spear): Actor | undefined {
    const sees = (f: Actor) => { const [x, s] = this.lent.middle(w, f); return !w.land || w.land.clear(q.x, -q.s, x, -s); }, l = w.foes().filter(f => f.hp > 0 && f.move !== 'dying' && !w.now(f).gone && Math.abs(f.x - w.hero.x) < SPEAR.far && Math.abs(f.z - f.y - q.s) < SPEAR.high + 60 && (q.st === 'flies' || sees(f))), had = l.find(f => f.id === q.foe); if (had) return had; const n = (f: Actor) => this.spears.filter(o => o !== q && o.foe === f.id).length; return l.sort((a, b) => n(a) - n(b) || Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x))[0];
  }
  /** Where it hangs over him. Under a low ceiling it is nearer to him. */
  private hangs(w: World, q: Spear): [number, number] {
    const h = w.hero, [dx, up] = SPEAR.at[q.n], s = h.z - h.y; for (let k = 1; ; k -= .15) { const x = h.x + q.dir * dx * k, y = s - 40 + (up + 40) * k; if (k < .2 || !w.land || w.land.clear(h.x, 40 - s, x, 8 - y) && !w.land.stone(x, 8 - y)) return [x, y]; }
  }
  private aims(w: World, q: Spear): [number, number, Actor | undefined] { const f = this.whom(w, q); q.foe = f?.id ?? 0; if (!f) return [q.x + q.dir * 160, q.s + 70, f]; const [x, s] = this.lent.middle(w, f); return [x, s + [-8, 4, -2][q.n], f]; }
  private lands(w: World, q: Spear, f: Actor) { this.ends.push({ k: 'hit', x: q.x, s: q.s, a: Math.atan2(q.vs, q.vx) * 180 / Math.PI }); w.cue('lentstick', q.x, .94 + q.n * .07); this.lent.strikes(w, f, SPEAR.hit, Math.sign(q.vx) || q.dir); }
  private spear(w: World, q: Spear) {
    if (q.st === 'waits') {
      const [x, s] = this.hangs(w, q), [tx, ts] = this.aims(w, q), a = Math.atan2(ts - s, tx - x), back = q.t > SPEAR.goes - 6 ? Math.min(7, q.t - SPEAR.goes + 6) * 1.5 : 0; if (q.t === 1) w.cue('lentring', x, 1 + q.n * .12, .8); q.x = x - Math.cos(a) * back; q.s = s - Math.sin(a) * back + Math.round(Math.sin((q.t + q.n * 9) / 7) * 1.6); q.a = a * 180 / Math.PI; q.dir = Math.cos(a) < 0 ? -1 : 1;
      if (q.t >= SPEAR.goes + q.n * (SPEAR.then - SPEAR.each)) { q.st = 'flies'; q.u = 0; q.vx = Math.cos(a) * SPEAR.fast; q.vs = Math.sin(a) * SPEAR.fast; w.cue('lentshot', q.x, .95 + q.n * .06); } return;
    }
    q.u++; const f = w.foes().find(o => o.id === q.foe);
    if (q.st === 'flies') {
      if (f && f.hp > 0) { const [x, s] = this.aims(w, q), d = Math.hypot(x - q.x, s - q.s); if (d <= SPEAR.fast + 6) { const k = Math.max(0, d - 16) / (d || 1); q.x += (x - q.x) * k; q.s += (s - q.s) * k; q.st = 'sticks'; q.u = 0; q.dx = q.x - f.x; q.ds = q.s - (f.z - f.y); this.lands(w, q, f); return; } const a = Math.atan2(s - q.s, x - q.x); q.vx = Math.cos(a) * SPEAR.fast; q.vs = Math.sin(a) * SPEAR.fast; q.a = a * 180 / Math.PI; }
      q.x += q.vx; q.s += q.vs; if (w.land && (w.land.stone(q.x, -q.s) || !f && w.land.under(q.x, -q.s + 12, 2) > -q.s - 4) || !w.land && q.s > w.hero.z) { q.st = 'sticks'; q.u = 0; q.foe = 0; w.cue('clink', q.x, 1.1, .7); } else if (q.u > 40) q.t = 999; return;
    }
    if (f) { q.x = f.x + q.dx; q.s = f.z - f.y + q.ds; } if (q.u > SPEAR.sticks) { this.ends.push({ k: 'breaks', x: q.x, s: q.s, a: q.a }); w.cue('lentsplit', q.x); q.t = 999; }
  }
}
