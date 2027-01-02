// What he does with the storm he took from her. He is gone, and a flash later he stands behind whoever was in his way: he has gone through them as lightning goes through a tree.
// For as long as one counts between lightning and thunder they stand still, and only a line shows where he has been. Then it thunders, and everything he has cut comes apart at once.
// How he moves while he does it is in won.ts, and what one sees of it in bolt.ts.
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** What it takes out of his bar, the first time and straight after it, and how often in a row. How far he sees somebody, how far over or under himself where the ground has heights, how far he goes when there is nobody, how close behind the first one the next has to stand to be in his way too, how far to either side,
 *  and how far beyond the last one he stops. Then it is so long until the thunder, and so long from one to the next. */
export const FLIT = { price: 20, again: 9, most: 3, reach: 300, high: 130, far: 150, close: 96, wide: 30, past: 38, thunder: 15, next: 2 } as const;
/** Each time he went through somebody, the last time, and what throws whoever has been cut three times off his feet. */
const WOUND: Hit = { dmg: 13, from: 0, to: 0, depth: 0, push: 1.2, stop: 4, shake: 3 }, LAST: Hit = { ...WOUND, dmg: 16, push: 2.4, stop: 8, shake: 6 }, THIRD: Hit = { ...LAST, lift: 4.6 };

export const flies = (a: Actor): boolean => a.move.startsWith('flit');
/** He is on his way and has no feet on the ground. */
export const away = (w: World, a: Actor): boolean => flies(a) && w.beat(a) < 3;

/** One way he went: from there to there, on the street and above it, and which one in a row. */
export interface Way { x0: number; z0: number; y0: number; x1: number; z1: number; y1: number; n: number }
/** Somebody he went through: which way every time, and how much of it has thundered already. */
export interface Torn { b: Actor; dirs: (1 | -1)[]; done: number }

export class Flash {
  /** How often in a row he has been gone. */
  n = 0;
  /** Where he went since the last thunder, and through whom. */
  ways: Way[] = []; torn: Torn[] = [];
  /** So many ticks until it thunders. -1: no lightning, no thunder. */
  wait = -1; private to: { x: number; z: number; met: Actor[]; at?: number } | null = null;

  /** The way he heads for: through whoever stands there and everybody close behind that one. If nobody does he turns round to whoever he has just been through, or to whoever is behind him if he heads nowhere. And with nobody around he goes straight on. */
  goes(w: World, a: Actor, dx: number) {
    w.rage -= this.n ? FLIT.again : FLIT.price; w.flown = true; const l = w.land, up = (q: Actor) => (q.at ?? 0) + q.y, aims = Math.abs(dx) > .3, lo = w.cam + 8, hi = w.cam + 632; if (aims) a.face = dx > 0 ? 1 : -1;
    const all = w.ruin && !w.ruin.arch ? [] : w.foes().filter(f => Math.abs(f.x - a.x) < FLIT.reach && f.x > lo && f.x < hi && (!l || Math.abs(up(f) - up(a)) < FLIT.high && l.clear(a.x, up(a) + 30, f.x, up(f) + 24)) && (!w.now(f).safe || this.torn.some(c => c.b === f))), on = (dir: number) => all.filter(f => (f.x - a.x) * dir > -4);
    let line = on(a.face); if (!line.length && (!aims || this.torn.length) && (line = on(-a.face)).length) a.face = a.face > 0 ? -1 : 1;
    const dir = a.face, far = (f: Actor) => Math.abs(f.x - a.x) + Math.abs(f.z - a.z), first = line.sort((p, q) => far(p) - far(q))[0]; this.n++; a.vx = 0; a.vy = 0; this.to = null;
    if (first) {
      const met = [first]; let last = first; line.sort((p, q) => (p.x - q.x) * dir);
      for (const f of line) if (f !== first) { const u = (f.x - a.x) / (first.x - a.x || 1), z = u < 1 ? a.z + (first.z - a.z) * u : first.z; if (Math.abs(f.z - z) < FLIT.wide && (u < 1 || (f.x - last.x) * dir < FLIT.close)) { met.push(f); if ((f.x - last.x) * dir > 0) last = f; } }
      // no room behind them: he is through and back again before anybody has seen it
      let x = last.x + dir * (w.half(last) * 1.5 + FLIT.past); if (dir > 0 ? x > Math.min(hi - 16, w.edge(1)) : x < Math.max(lo + 16, w.edge(-1))) x = first.x - dir * (w.half(first) + 22);
      if (l) { const [p, q] = l.reach(last.x, last.at!); if (x < p || x > q) x = first.x - dir * (w.half(first) + 22); x = Math.max(p, Math.min(q, x)); } // he stands behind them only where there is ground
      this.to = { x, z: first.z + .5, met, at: last.at }; for (const f of met) f.freeze = Math.max(f.freeze, 7);
    }
    w.set(a, a.y > 0 ? first ? 'flitdown' : 'flitover' : this.n > 2 ? 'flit3' : this.n > 1 ? 'flit2' : 'flit'); w.cue('zap', a.x, 1 + (this.n - 1) * .13);
  }
  /** And there he is. */
  comes(w: World, a: Actor) {
    const t = this.to, was = { x0: a.x, z0: a.z, y0: a.y }; this.to = null; let x = t ? t.x : a.x + a.face * FLIT.far; if (!t && w.ruin) for (let i = 0; i < 20 && w.ruin.over(x, a.z, -10); i++) x += a.face * 6; // from stone to stone
    const l = w.land; if (l && !t) { const feet = a.at! + a.y; x = a.x; for (let i = 0; i < FLIT.far / 5 && !l.blocked(x + a.face * 14, feet); i++) x += a.face * 5; } // through the air, as far as there is no wall
    a.x = Math.max(w.edge(-1), Math.min(w.edge(1), x)); if (l) { a.lx = a.x; if (t) l.stands(a, a.x, t.at!); else { const feet = a.at! + a.y; a.at = l.under(a.x, feet); a.y = feet - a.at; a.z = -a.at; a.off = 99; } } else if (t) { a.z = t.z; a.y = 0; a.vy = 0; }
    const way: Way = { ...was, x1: a.x, z1: a.z, y1: a.y, n: Math.max(1, this.n) }; this.ways.push(way); for (const b of t?.met ?? []) { const c = this.torn.find(q => q.b === b); if (c) c.dirs.push(a.face); else this.torn.push({ b, dirs: [a.face], done: 0 }); }
    const up = t?.met.find(b => b.y > 34 && b.y > way.y0 - 20); this.wait = FLIT.thunder; w.say({ k: 'flit', x: way.x0, z: way.z0, y: way.y0 + 26, to: way.x1, toZ: way.z1, toY: way.y1 + 24, n: way.n, face: a.face, met: !!t, over: up && { x: up.x, y: up.y + w.tall(up) * .5, z: up.z } }); w.shake(3);
  }
  /** Nobody he has cut moves before it has thundered. As soon as he does anything else it does. */
  fly(w: World) {
    if (this.wait < 0) return; const h = w.hero; if (w.scene || w.quiet) { this.still(); return; }
    this.torn = this.torn.filter(c => c.b.hp > 0 && !c.b.gone && c.b.move !== 'dying' && c.done < c.dirs.length); for (const c of this.torn) c.b.freeze = Math.max(c.b.freeze, 2);
    if (h.freeze > 0 || this.to) return; if (!flies(h) && this.wait > 1) this.wait = 1; if (--this.wait > 0) return;
    if (this.ways.length) this.breaks(w, h); if (!this.torn.length) { this.still(); return; }
    const k = Math.min(...this.torn.map(c => c.done)), all = Math.max(...this.torn.map(c => c.dirs.length)), last = this.torn.every(c => c.dirs.length - c.done < 2); let n = 0;
    for (const c of this.torn) if (c.done === k) { const m = c.dirs.length, big = ++c.done === m, x = c.b.x, z = c.b.z, y = w.tall(c.b) * .5 + c.b.y; if (w.hurt(c.b, big ? m > 2 ? THIRD : LAST : WOUND, h, c.dirs[m - 1])) { n++; w.say({ k: 'opens', x, z, y, dir: c.dirs[k], n: k + 1, big }); } }
    if (n) w.cue(!last ? 'fcrack' : all > 1 ? 'fboom' : 'fthunder', h.x, last ? 1 : 1 + k * .12); this.wait = last ? 0 : FLIT.next;
    if (last) this.still();
  }
  /** Whatever isn't alive and stood in his way. */
  private breaks(w: World, h: Actor) {
    for (const q of this.ways) { const dir = q.x1 < q.x0 ? -1 : 1, a: Actor = { ...h, x: q.x1, z: q.z1, y: q.y1, face: dir, struck: [] }, hit: Hit = { ...WOUND, from: -Math.abs(q.x1 - q.x0), to: 24, depth: FLIT.wide }; w.yard?.struck(w, a, hit); w.stand?.struck(w, a, hit); w.heel?.struck(w, a, hit); }
    this.ways = []; w.say({ k: 'rends' });
  }
  still() { this.torn = []; this.ways = []; this.wait = -1; }
}
