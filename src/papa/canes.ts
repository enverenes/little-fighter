// Reeds where the ground has heights (marsh.ts). Whoever runs against them only shakes them: a blade goes through them. Somebody may sit in there, and then only the tips know it, for they move against the wind.
// The tall ones stand at the edge of the water. Whoever cuts those lays them over it: they float there and carry him for as long as he doesn't stand still on them. What it looks like is in fen.ts.
import { jumps } from './reaper';
import { CELL, type Land, type Slab } from './land';
import type { Hit, Small } from './moves';
import type { Actor, World } from './world';

/** One sheaf of them: its middle and the ground it stands on. */
export interface Cane {
  readonly x: number; readonly at: number; /** So many blows it takes. The tall ones lean over the water on that side. */ readonly tall: 0 | 1 | -1;
  /** Ticks since it was cut, 0 as long as it stands, and to which side it fell. How often it has been struck, and ticks since then. */ cut: number; dir: 1 | -1; n: number; hit: number;
  /** For so long its tips still shake, and for so long it is pushed open because somebody has just come out. */ stirs: number; opens: number;
  /** Who is in there. */ by: number; /** Birds sit in it. */ readonly birds: boolean;
}
/** What lies there: from which field on, how tall, how many blows. In fields; `at`: how high its ground lies. */
export interface Bed { readonly x: number; readonly y: number; readonly tall?: 1 | -1; readonly birds?: boolean; readonly who?: Small }
/** Half of them, as far as one can press into them, and so high one has to leap to get over them. How long the tall ones are, and how many blows they take. */
export const CANE = { half: 25, high: 62, long: 132, takes: 2, falls: 30, gone: 999 } as const;
/** What floats: how far from the foot of the sheaf it begins, how wide it is, how high over the water it carries him, how fast it goes under with him and comes up again, and how much deeper it is thrown by somebody who leaps on to it. */
export const MAT = { from: 34, w: 122, over: 5, sinks: .3, wakes: 14, rises: .5, thrown: 4, deep: 46 } as const;
/** How near one has to come until somebody in there loses his patience, how long he holds still from then on, and how often the tips give him away. What a blow costs somebody who believed that nobody had seen him. */
const NEAR = 84, DRAWS = 27, SIGNS = 84, CAUGHT = 1.7;

export class Canes {
  readonly all: Cane[]; readonly mats: { slab: Slab; of: Cane; deep: number; rode: number; bob: number }[]; t = 0; private struckAt = -99; private heard = -1;
  private readonly lurks = new Map<number, { c: Cane; t: number; wakes: number }>();
  /** `sea`: how high the water stands. `behind`: whatever stands further back than that he has already cut. */
  constructor(readonly land: Land, readonly beds: readonly Bed[], readonly sea: number, slab: (id: string, x: number, w: number, top: number, h: number, plank: boolean) => Slab, behind: number) {
    this.all = beds.map((b): Cane => { const was = b.x * CELL < behind; return { x: b.x * CELL, at: b.y * CELL, tall: b.tall ?? 0, cut: was ? CANE.gone : 0, dir: b.tall ?? 1, n: 0, hit: 99, stirs: 0, opens: 0, by: 0, birds: !!b.birds }; });
    this.mats = this.all.filter(c => c.tall).map((c, i) => { const s = slab('mat' + i, c.x + (c.tall > 0 ? MAT.from : -MAT.from - MAT.w), MAT.w, sea + MAT.over, 9, true); s.on = !!c.cut; return { slab: s, of: c, deep: 0, rode: 0, bob: 0 }; });
  }
  /** Whoever waits in them goes in. */
  fill(w: World, who: (b: Bed, c: Cane) => Actor) { for (const [i, b] of this.beds.entries()) if (b.who && !this.all[i].cut) this.hides(w, who(b, this.all[i]), this.all[i]); }
  hides(w: World, a: Actor, c: Cane) { this.land.stands(a, c.x, c.at); a.vx = 0; c.by = a.id; c.stirs = 26; a.move = ''; w.set(a, 'lurk'); this.lurks.set(a.id, { c, t: 0, wakes: -1 }); }
  has(a: Actor) { return this.lurks.has(a.id); }
  /** One that still stands, that nobody sits in, not too far from there and not where he stands. */
  cover(w: World, a: Actor) { const h = w.hero; let best: Cane | null = null, far = 240; for (const c of this.all) { const d = Math.abs(c.x - a.x); if (!c.cut && !c.by && !c.tall && c.at === a.at && d < far && Math.abs(c.x - h.x) > 70) { far = d; best = c; } } return best; }

  /* ---------- a blade goes through them ---------- */
  /** What his blade reaches just now. */
  blade(w: World, a: Actor) {
    const hit = w.now(a).hit; if (!hit || a.freeze > 0) return; let n = 0; for (const c of this.all) { const d = (c.x - a.x) * a.face, feet = a.at! + a.y; if (c.cut || d < hit.from - 26 || d > hit.to + 22 || feet < c.at - 46 || feet > c.at + 66) continue; if (this.strikes(w, c, a, hit)) n++; }
    if (n && a === w.hero) a.freeze = Math.max(a.freeze, 3);
  }
  private strikes(w: World, c: Cane, a: Actor, hit: Hit) {
    if (c.tall) { if (this.t - this.struckAt < 11) return false; this.struckAt = this.t; c.hit = 0; c.stirs = 20; if (++c.n < CANE.takes) { w.cue('reedcut', c.x, .8); w.cue('creak', c.x, .8, .7); w.shake(2); w.say({ k: 'own', what: 'notch', x: c.x, z: -c.at, y: 26, n: c.n }); return true; } }
    this.fells(w, c, c.tall || a.face, a, hit); return true;
  }
  fells(w: World, c: Cane, dir: 1 | -1, by: Actor | null, hit?: Hit) {
    if (c.cut) return; c.cut = 1; c.dir = dir; c.stirs = c.opens = 0; if (this.heard !== this.t) { this.heard = this.t; w.cue('reedcut', c.x, c.tall ? .7 : 1); } w.say({ k: 'own', what: 'reeds', x: c.x, z: -c.at, y: 0, n: dir * (c.birds ? 8 : 1) }); if (c.birds) w.cue('birds', c.x); if (c.tall) w.cue('gheave', c.x, 1.5, .5);
    const a = w.actors.find(q => q.id === c.by), l = a && this.lurks.get(a.id); c.by = 0; if (!a || !l) return; this.lurks.delete(a.id); a.move = ''; w.set(a, 'walk'); if (!by || by !== w.hero || !hit) { this.comes(w, a, c); return; }
    by.struck.push(a.id); w.hurt(a, { ...hit, dmg: hit.dmg * CAUGHT, lift: 3.4, push: 6, pull: undefined, soft: false, stop: 8, shake: 6, breaks: true }, by, dir);
  }
  /** Something so big comes down that nothing in the picture keeps standing. */
  sweeps(w: World) { const h = w.hero; for (const c of this.all) if (!c.cut && Math.abs(c.x - h.x) < 330 && Math.abs(c.at - h.at!) < 120) this.fells(w, c, c.tall || (c.x > h.x ? 1 : -1), h); }

  /* ---------- who sits in them ---------- */
  private comes(w: World, a: Actor, c: Cane) {
    this.lurks.delete(a.id); c.by = 0; if (!c.cut) c.opens = 20; const h = w.hero; a.face = h.x > a.x ? 1 : -1; a.wait = 0; a.move = ''; w.cue('reedrush', a.x, .92); w.say({ k: 'own', what: 'reeds', x: c.x, z: -c.at, y: 0, n: a.face });
    if (a.who === 'mower') jumps(w, a); else if (a.who === 'hound') { a.vx = a.face * 5.1; a.vy = 4.2; a.y = .1; w.set(a, 'leap'); } else w.set(a, Math.abs(h.x - a.x) < 70 && a.who === 'fisher' ? 'hook' : 'walk');
  }

  /* ---------- one tick ---------- */
  tick(w: World) {
    this.t++; const h = w.hero; for (const c of this.all) { c.hit++; if (c.cut) { c.cut = Math.min(CANE.gone, c.cut + 1); continue; } if (c.stirs > 0) c.stirs--; if (c.opens > 0) c.opens--; }
    if (!w.scene) { this.blade(w, h); for (const a of w.actors) { if (a.who === 'mower' && a.hp > 0) this.blade(w, a); if (a.hp > 0 && a.y < 40 && !w.now(a).gone) for (const c of this.all) if (!c.cut && c.stirs < 4 && c.at === a.at && Math.abs(c.x - a.x) < 24) c.stirs = 8; } }
    let next = [...this.lurks.values()].filter(l => l.wakes >= 0).length; for (const [id, l] of [...this.lurks]) {
      const a = w.actors.find(q => q.id === id); if (!a || a.hp <= 0 || a.move !== 'lurk') { this.lurks.delete(id); if (l.c.by === id) l.c.by = 0; continue; } l.t++; if (h.hp <= 0 || w.scene) continue;
      if (l.wakes >= 0) { if (++l.wakes > DRAWS) this.comes(w, a, l.c); continue; } const d = Math.abs(h.x - a.x); if (d < 420 && l.t % SIGNS === id * 29 % SIGNS) { l.c.stirs = 22; w.cue('reedrush', a.x, 1.1); }
      if (next < 1 && l.t > 44 && d < NEAR && Math.abs(h.at! + h.y - l.c.at) < 60) { next++; l.wakes = 0; l.c.stirs = DRAWS + 4; w.cue('reedrush', a.x, .84); }
    }
    this.floats(w);
  }
  /** What has fallen over the water: it comes to lie there, goes under slowly with him on it, and comes up again when he has gone. */
  private floats(w: World) {
    const h = w.hero, l = this.land; for (const m of this.mats) {
      const s = m.slab; if (!m.of.cut) continue; if (!s.on) { if (m.of.cut < CANE.falls) continue; s.on = true; const x = s.x + s.w / 2; w.cue('seaplunge', x, 1.2, .7); w.cue('plop', x, .7); w.shake(4); m.deep = 7; w.say({ k: 'own', what: 'mat', x, z: -this.sea, y: 0, n: s.w }); }
      const on = l.on(h) === s; if (on && !m.rode) { m.deep += MAT.thrown; w.cue('plop', h.x, .9, .7); w.cue('reedrush', h.x, .8, .5); w.say({ k: 'own', what: 'tread', x: h.x, z: -this.sea, y: 0, n: 2 }); } m.rode = on ? m.rode + 1 : 0;
      if (on) m.deep += m.rode > MAT.wakes ? MAT.sinks : 0; else m.deep = Math.max(0, m.deep - MAT.rises); m.bob = Math.round(Math.sin((this.t + s.x) / 44) * 1.4); if (m.deep > MAT.deep) { s.on = !on; m.deep = MAT.deep; if (on) { h.y = .1; h.vy = -1; w.set(h, 'drop'); } } else s.on = true;
      this.sets(w, s, Math.round(this.sea + MAT.over - m.deep + m.bob));
    }
  }
  /** It goes up or down and takes him along. */
  private sets(w: World, s: Slab, top: number) { const h = w.hero, on = this.land.on(h) === s; s.top = top; if (on) { h.at = top; h.z = -top; h.pz = h.z; } }

  /* ---------- whoever wants to get through ---------- */
  private before(h: Actor, side: number, far: number) { const feet = h.at! + h.y; return this.all.find(c => !c.cut && (c.x - h.x) * side > 0 && (c.x - h.x) * side < far && feet > c.at - 30 && feet < c.at + (c.tall ? CANE.long : CANE.high)); }
  /** Nobody runs on the spot against them: he leans into them, and they shake. */
  presses(h: Actor, x: number) { if (Math.abs(x) < .2 || h.y > 0) return x; const c = this.before(h, Math.sign(x), CANE.half + 5); if (!c) return x; if (c.stirs < 3) c.stirs = 7; h.face = x > 0 ? 1 : -1; return 0; }
  holds(w: World, a: Actor) {
    if (a !== w.hero || a.grip || a.hook || a.taken || w.scene) return; const feet = a.at! + a.y; for (const c of this.all) {
      const d = a.x - c.x; if (c.cut || Math.abs(d) >= CANE.half || feet <= c.at - 30 || feet >= c.at + (c.tall ? CANE.long : CANE.high)) continue; const s = d >= 0 ? 1 : -1, to = c.x + s * CANE.half, by = Math.max(-4, Math.min(4, to - a.x));
      if (!this.land.blocked(a.x + by, feet)) { a.x += by; a.lx = a.x; } if (a.vx * s < 0) a.vx = 0; if (c.stirs < 3) c.stirs = 6; }
  }
}
