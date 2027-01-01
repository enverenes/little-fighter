// A place with heights that looks after itself (land.ts), whatever stands there: who waits where and walks up and down, rotten planks, loads that hang and swing, what lies hidden, still water, and depths he falls into and comes back from.
// Each place says in a `Site` what lies where, and adds what only it has (belfry.ts, roofs.ts). What it looks like is in scape.ts.
import { Ear } from './bells';
import { Birds, type Perch } from './birds';
import { Hearths, SITS } from './hearths';
import { CELL, Land, type Slab } from './land';
import type { Hit, Small } from './moves';
import { STAR } from './hard';
import type { Lay } from './scape';
import type { Stretch } from './stretch';
import { Thorns, type Thorn } from './thorns';
import { Trove, type Cache } from './trove';
import type { Actor, Pad, World } from './world';

/** Who waits where, in fields, looks which way, and how far to either side he goes while he sees nobody. */
export interface Foe { readonly who: Small; readonly x: number; readonly y: number; readonly face: 1 | -1; readonly way?: number; /** He notices nobody who hasn't come as far as this yet. */ readonly from?: number }
/** What hangs on a chain or a rope and swings: its middle and its upper face, how far it swings by itself and how far at most, how slowly, and how hard it is pushed by somebody who leaps on to it or strikes it. `cues`: what is heard when he leaps on it and when he strikes it. */
export interface Load { readonly x: number; readonly w: number; readonly top: number; readonly far: number; readonly most: number; readonly slow: number; readonly leapt: number; readonly struck: number; readonly h?: number; readonly cues?: readonly [string, string] }
/** What lies where. Everything in fields, from x to x, from y to y. What comes later in `boxes` lies over what came before: `=` is a plank, `:` a passage or a hollow with something dark behind it, nothing is stone. */
export interface Site extends Lay {
  readonly left: number; readonly cols: number; readonly high: number; readonly boxes: readonly (readonly [x0: number, x1: number, y0: number, y1: number, what?: '=' | ' ' | ':'])[];
  /** Where he begins, at first and again. */ readonly begins: readonly (readonly [x: number, y: number])[]; readonly foes: readonly Foe[]; readonly nests?: readonly Perch[]; readonly thorns?: readonly Thorn[]; /** What somebody has left there. */ readonly trove?: readonly Cache[]; readonly loads?: readonly Load[]; /** How much each of them can take there. */ readonly strong?: Partial<Record<Small, number>>;
}
/** For how many ticks a rotten plank holds, and after how many it is there again. */
export const HOLDS = 36, BACK = 190;
/** What lies beside a hidden light. */
const HIDDEN = 60;
/** So far around him somebody would be seen coming back. */
const SEES = { x: 400, y: 260 } as const;
/** What it costs to fall into a depth, and how long it is dark. */
export const COSTS = 10, DARK = { in: 14, out: 26 } as const;
const STRONG: Partial<Record<Small, number>> = { fisher: 38, hound: 18, whaler: 34, bearer: 66, jailer: 50 };
/** What is heard when somebody sets his foot down, or comes down with all of himself. */
const TREADS = /^(step|runstep|\w?step|land|heavy|fall|body|roll|ground)$/;
const plan = (s: Site) => { const g = Array.from({ length: s.high }, () => Array<string>(s.cols - s.left).fill(' ')); for (const [a, b, c, d, k] of s.boxes) for (let y = c; y < d; y++) for (let x = a; x < b; x++) g[y][x - s.left] = k ?? '#'; return g.map(r => r.join('')).reverse(); };

export abstract class Level implements Stretch {
  readonly land: Land; t = 0; /** The furthest he has come: where he begins again. */ far = 0; /** He has fallen into a depth: ticks since then. */ fell = -1;
  /** What lay hidden is his: ticks since then. */ readonly found: number[]; /** For each rotten plank: ticks since somebody stepped on it, and since it fell. */ readonly rot: { t: number; gone: number }[];
  /** Old iron, on the ground and out of the walls. */ readonly thorns: Thorns; /** What sits up there on its irons. */ readonly birds: Birds; /** The fires he can wake. */ readonly hearths: Hearths; /** What lies there for him. */ trove: Trove | null = null;
  protected readonly posts = new Map<number, { from: number; x: number; way: number; dir: 1 | -1; saw: number; rest: number; /** Where he stood a moment ago on his way from a fire, if he was going. */ was?: number }>(); protected readonly ear = new Ear(); /** What hangs there and swings. */ protected readonly loads: readonly Hung[]; /** When something was struck last. */ protected struckAt = -99;
  constructor(readonly w: World, readonly site: Site) {
    const l = this.land = new Land(plan(site), site.rooms, site.rings.map(r => ({ ...r })), site.left); this.found = site.stars.map((_, i) => w.stars.includes(w.place + i) ? 999 : -1); this.rot = site.rotten.map(() => ({ t: -1, gone: -1 })); this.thorns = new Thorns(site.thorns ?? []); this.birds = new Birds(site.nests ?? []); this.hearths = new Hearths(w, site.hearths ?? [], x => this.sea(x)); l.sharp = this.thorns.sharp; l.tide = q => this.sea(q);
    l.slabs.push(...site.rotten.map(([a, b, t], i) => this.slab('rot' + i, a * CELL, (b - a) * CELL, t * CELL, 8, true)));
    this.loads = (site.loads ?? []).map((q, i) => { const s = this.slab('load' + i, q.x - q.w / 2, q.w, q.top, q.h ?? 14, true); l.slabs.push(s); return new Hung(s, q, .5 - i % 2); });
  }
  protected slab(id: string, x: number, w: number, top: number, h: number, plank: boolean): Slab { return { id, x, w, top, h, plank, on: true, dx: 0, dy: 0 }; }
  /** He stands where that part of the way begins, and whoever still waits for him stands there too. Called when everything that moves is in its place. */
  protected begins(part: number) {
    const w = this.w, l = this.land, h = w.hero, s = this.site, [x, y] = s.begins[part] ?? s.begins[0]; l.stands(h, x * CELL, y * CELL); l.safe = { x: x * CELL, at: y * CELL }; this.far = part; w.quiet = false;
    for (const f of s.foes) if (w.back ? !(Math.abs(f.x - x) < 14 && Math.abs(f.y - y) < 6) : !this.passed(f, part)) this.puts(f); if (s.trove) this.trove = new Trove(w, s.trove);
    for (const n of s.nests ?? []) { if (this.passed({ who: 'shrike', ...n }, part)) continue; const a = w.person('shrike', n.x * CELL, 0, n.face, 22); w.actors.push(a); this.birds.sits(w, l, a, n); }
    const fire = this.hearths.all.findIndex((q, i) => this.hearths.lit[i] >= 0 && q.y === y && Math.abs(q.x - x) < 4); if (fire >= 0) { h.x = this.hearths.all[fire].x * CELL - SITS.off; this.hearths.begins(w, fire, 'departs'); } // where he has a fire of his own he gets up beside it
    l.sees(w, true);
  }
  /** Which of them stands for whom. */ private readonly stood = new Map<Foe, Actor>(); /** Those who come back as soon as nobody sees it. */ private due: Foe[] = [];
  private puts(f: Foe) { const w = this.w, a = w.person(f.who, f.x * CELL, 0, f.face, this.site.strong?.[f.who] ?? STRONG[f.who] ?? 40); w.actors.push(a); this.stood.set(f, a); this.waits(a, f); }
  /** He sits down by a fire, and time goes by. The sea gives back whoever he has thrown into it, and who is left has rested as well. Nobody comes back where he can see it, and nobody while one of the great ones is up. */
  private great(w: World) { return !!w.boss && w.boss.hp > 0; }
  private returns(w: World) {
    if (this.hearths.sat === 1 && w.hero.move === 'sits' && !this.great(w)) { this.due = this.site.foes.filter(f => { const a = this.stood.get(f); if (a && a.hp > 0 && !a.gone) { a.hp = a.max; return false; } return true; }); } if (!this.due.length || w.locked || this.great(w) || w.quiet) return;
    this.due = this.due.filter(f => { const h = w.hero, x = f.x * CELL; if (Math.abs(x - h.x) < SEES.x && Math.abs(x - w.cam - 320) < SEES.x && Math.abs(f.y * CELL - h.at! - h.y) < SEES.y) return true; this.puts(f); return false; });
  }
  /** He walks up and down there until he sees the man. */
  protected waits(a: Actor, f: Foe) { this.land.stands(a, f.x * CELL, f.y * CELL); this.posts.set(a.id, { from: (f.from ?? -999) * CELL, x: f.x * CELL, way: (f.way ?? 0) * CELL, dir: f.face, saw: 0, rest: 40 + a.id * 7 % 60 }); this.w.set(a, 'walk'); }
  /** Whether nothing is between the two of them that keeps out every sound. */
  protected near(_a: Actor, _h: Actor) { return true; }
  /** Whether that one lies behind him when he begins at that part of the way. */
  protected passed(f: { readonly who: Small; readonly x: number; readonly y: number }, part: number) { return part > 0 && f.x < this.site.begins[part][0]; }
  /** Whether he has come as far as that part begins. */
  protected reaches(h: Actor, i: number) { const [x, y] = this.site.begins[i]; return h.x > (x - 2) * CELL && h.at! >= y * CELL - 1; }

  eye(w: World) { return this.land.eye(w); }
  /** How high the sea stands there. */
  sea(_x: number) { return this.site.sea; }
  /** Whether one stands in the water there. */
  wet(x: number, at: number) { return this.sea(x) > at + 4 || this.site.pools.some(p => at === p.y * CELL && x > p.x0 * CELL && x < p.x1 * CELL); }
  /** Who walks through it is heard, and it rises around his boots. */
  protected treads(w: World) {
    for (const b of this.ear.hears(w)) { if (b.k !== 'cue' || !TREADS.test(b.name)) continue; const a = w.everybody.find(q => Math.abs(q.x - b.x) < 9 && q.y < 6 && this.wet(q.x, q.at!)); if (!a) continue;
      const hard = !/step$/.test(b.name); w.say({ k: 'cue', name: hard ? 'plop' : 'wade', x: b.x, level: hard ? .8 : a === w.hero ? .5 : .3, pitch: hard ? .9 : 1.1 + w.rand() * .2 }); w.say({ k: 'own', what: 'tread', x: a.x + (hard ? 0 : a.face * 9), z: -a.at!, y: 0, n: hard ? 2 : 1 }); }
  }
  /** As long as it is dark no key does anything. */
  keys(w: World, p: Pad): Pad { return this.fell >= 0 ? { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false } : this.land.keys(w, this.hearths.keys(w, p)); }

  /* ---------- those who wait there ---------- */
  /** As long as he isn't on the same floor and near, each of them walks up and down where he belongs. Says whether that was all he thinks. */
  mind(w: World, a: Actor) {
    const h = w.hero, peace = this.peace(h); if (this.birds.has(a)) { this.birds.mind(w, this.land, a, peace); return true; }
    const p = this.posts.get(a.id); if (!p || a.move !== 'walk' && a.move !== 'stand') return false;
    const there = this.hearths.calm(a.x, a.at!); if (peace || there >= 0) return this.parts(w, a, p, there);
    const near = h.hp > 0 && this.near(a, h) && h.x > p.from && Math.abs(h.x - a.x) < (a.who === 'whaler' ? 330 : 240) && Math.abs(h.at! + h.y - a.at!) < 58; p.saw = near ? 150 : Math.max(0, p.saw - 1); if (near && Math.abs(h.at! - a.at!) < 30) return false;
    if (p.saw) { a.face = h.x > a.x ? 1 : -1; return true; } // he hears him somewhere over or under himself, and waits
    if (a.move === 'stand') { w.set(a, 'walk'); } if (!p.way) { a.face = p.dir; return true; } if (p.rest-- > 0) return true;
    a.face = p.dir; const x = a.x; a.x += p.dir * .55; const [l, r] = this.land.reach(a.x, a.at!, 14); if ((a.x - p.x) * p.dir > p.way || (p.dir > 0 ? a.x >= r : a.x <= l)) { a.x = x; p.dir = p.dir > 0 ? -1 : 1; p.rest = 50 + Math.floor(w.rand() * 90); } return true;
  }

  /** By a fire nobody means him harm: they lose sight of him and go, away from him and from it, and back to where they belong if that leads past neither. */
  protected parts(w: World, a: Actor, p: { x: number; way: number; saw: number; was?: number }, there: number) {
    const held = p.was !== undefined && Math.abs(a.x - p.was) < .3; p.saw = 0; a.wait = Math.max(a.wait, 30); const h = w.hero, home = p.x - a.x, past = (x: number) => (x - a.x) * home > 0 && Math.abs(x - a.x) < Math.abs(home), close = Math.abs(h.x - a.x) < 120 && Math.abs(h.at! - a.at!) < 60;
    const dir = close ? Math.sign(a.x - h.x) || -h.face : there >= 0 ? Math.sign(a.x - this.hearths.all[there].x * CELL) || 1 : Math.abs(home) <= p.way + 8 || past(h.x) ? 0 : Math.sign(home); if (!dir || held) { if (!dir) p.was = undefined; if (a.move === 'walk') w.set(a, 'stand'); return true; } p.was = a.x;
    const [l, r] = this.land.reach(a.x, a.at!, 14), x = a.x; a.x = Math.max(Math.min(l, a.x), Math.min(Math.max(r, a.x), a.x + dir * 1.5)); a.face = dir > 0 ? 1 : -1; if (a.x === x) { if (a.move === 'walk') w.set(a, 'stand'); } else if (a.move === 'stand') w.set(a, 'walk'); return true;
  }
  /** Whether he stands by one of his fires, where nobody sees or hears him. */
  peace(h: Actor) { return this.hearths.calm(h.x, h.at! + h.y) >= 0; }

  /* ---------- one tick ---------- */
  /** What only this place has, in the middle of the tick. And whether he can come further just now. */
  protected abstract goes(w: World): void;
  fly(w: World) {
    this.t++; const l = this.land, h = w.hero; for (const s of l.slabs) { s.dx = 0; s.dy = 0; }
    if (h.move === 'dying' && !w.over && h.step === w.def(h).steps.length - 1 && h.t > 9) { w.over = true; w.say({ k: 'lost' }); } // whoever climbs wants to go on at once
    this.treads(w); this.hearths.tick(w); this.returns(w); this.goes(w); l.sees(w);
    const stage = h.y <= 0 && h.hp > 0 ? this.site.begins.reduce((n, _, i) => this.reaches(h, i) ? i : n, 0) : 0; if (stage > this.far) { this.far = stage; w.wave = stage; h.hp = Math.max(Math.min(h.max, h.hp + 34), stage === this.site.begins.length - 1 ? Math.ceil(h.max * .7) : 0); w.cue('crelief', h.x, 1, .5); w.say({ k: 'mend', x: h.x, z: h.z }); }
  }
  /** Something moves and takes along whoever stands on it. */
  protected moves(s: Slab, x: number, top: number) { s.dx = x - s.x; s.dy = top - s.top; s.x = x; s.top = top; const h = this.w.hero; if (h.y <= 0 && Math.abs(h.at! - (top - s.dy)) < .01 && h.x + 9 > s.x - s.dx && h.x - 9 < s.x - s.dx + s.w) { h.x += s.dx; h.at = top; h.z = -top; h.lx = h.x; h.px = (h.px ?? h.x) + s.dx; h.pz = h.z; }
    else if (s.dy > 0 && h.y > 0 && !h.grip && h.x + 9 > s.x && h.x - 9 < s.x + s.w && h.at! + h.y >= top - s.dy - 1 && h.at! + h.y < top && h.vy <= s.dy) { h.at = top; h.y = 0; h.vy = h.vx = 0; h.z = -top; h.off = 0; this.w.set(h, 'land'); } s.dx = s.dy = 0; }
  protected swings(w: World) { for (const q of this.loads) if (q.tick(w, this.land, this.t, (s, x, top) => this.moves(s, x, top))) this.struckAt = this.t; }
  protected rots(w: World) {
    const on = this.land.on(w.hero); for (const [i, r] of this.rot.entries()) { const s = this.land.slab('rot' + i)!, x = s.x + s.w / 2;
      if (r.gone >= 0) { if (++r.gone > BACK) { r.gone = -1; s.on = true; } continue; } if (r.t < 0) { if (on === s) { r.t = 0; w.cue('creak', x, 1.2); } continue; }
      if (++r.t === HOLDS - 12) w.cue('plank', x, 1.3); if (r.t >= HOLDS) { r.t = -1; r.gone = 0; s.on = false; w.cue('wood', x, 1.1); w.say({ k: 'own', what: 'rot', x, z: -s.top, y: 0, n: i }); } }
  }
  /** Whether his blade reaches that point just now. */
  protected cuts(h: Actor, hit: Hit, x: number, at: number) { const d = (x - h.x) * h.face; return d > hit.from - 14 && d < hit.to + 14 && Math.abs(h.at! + h.y - at) < 46; }
  /** He has been here before, and walks out where the way goes on. */
  protected goesOut(w: World, x: number, at: number) { const h = w.hero; if (w.back && !w.over && h.hp > 0 && h.x > x && h.at! >= at - 4) { w.over = true; w.say({ k: 'cleared' }); } }
  /** What lay hidden gives him more life. */
  protected finds(w: World) { this.trove?.tick(w); const h = w.hero; for (const [i, s] of this.site.stars.entries()) if (this.found[i] >= 0) this.found[i]++; else if (Math.abs(h.x - s.x) < 18 && Math.abs(h.at! + h.y - s.y) < 26) { this.found[i] = 0; w.cue('takesup', s.x); w.purse.finds(w, s.x, s.y + 10, HIDDEN); w.say({ k: 'star', of: w.place + i }); h.max += STAR; w.bright++; h.hp = h.max; w.cue('fizz', h.x); w.cue('chime', h.x, .8, .8); w.say({ k: 'mend', x: h.x, z: h.z }); } }
  /** How high the depth under somebody begins, and whether there is no water in it. */
  protected depth(a: Actor) { return this.sea(a.x); } protected readonly rock: boolean = false;
  private plunges(w: World, x: number, sea: number, n: number) { if (this.rock) { w.cue('rfall', x, 1.2, .35); return; } w.cue('seaplunge', x); w.say({ k: 'own', what: 'splash', x, z: -sea, y: 0, n }); }
  /** How far under the skin of a depth he has to be before it has him, and what else happens when he stands on firm ground again. */
  protected deep(_sea: number) { return 16; } protected again(_at: number) {}
  /** Into the water, or past everything. It is dark for a moment, and he stands where he last stood well. */
  protected falls(w: World) {
    const h = w.hero, feet = h.at! + h.y, still = this.site.sea;
    for (const a of w.actors) { const sea = this.depth(a); if (a !== h && !a.gone && a.at! + a.y < sea - 14) { a.gone = true; a.hp = 0; this.plunges(w, a.x, sea, 2); if (sea === still || this.rock) w.rage = Math.min(100, w.rage + 8); } }
    const sea = this.depth(h); if (this.fell < 0) { if (feet < sea - this.deep(sea) && h.hp > 0) { this.fell = 0; this.plunges(w, h.x, sea, 3); if (!this.rock) w.cue('gurgle', h.x, 1, .7); w.shake(4); } return; }
    const s = this.land.safe; if (++this.fell < DARK.in) { h.y = Math.max(-Math.max(h.at!, still), h.y); h.vx = 0; return; }
    if (this.fell === DARK.in) { h.grip = undefined; h.taken = undefined; h.off = 0; this.again(s.at); this.land.stands(h, s.x, s.at); h.vx = 0; h.hp -= COSTS; if (h.hp <= 0) { w.set(h, 'dying'); w.slow = 30; } else w.set(h, 'touch'); w.cue(this.rock ? 'cloth' : 'seagasp', h.x, 1, .8); this.land.sees(w, true); w.cuts(); }
    if (this.fell > DARK.in + DARK.out) this.fell = -1;
  }
}

/** One load on its chain or its rope: whoever leaps on to it or strikes it sets it swinging, and it comes to rest again slowly. */
export class Hung {
  /** How far it is out of its middle, how fast it goes, how far it has given way, whether he is on it, and when it was struck last. */
  sway = 0; private swing: number; private dip = 0; private rode = false; private struckAt = -99;
  constructor(readonly slab: Slab, readonly load: Load, begins = 0) { this.swing = begins; }
  /** One tick. `moves`: puts it where it hangs. `struck`: when something else was struck last, for whoever counts that together. */
  tick(w: World, l: Land, t: number, moves: (s: Slab, x: number, top: number) => void) {
    const s = this.slab, q = this.load, h = w.hero, on = l.on(h) === s, k = (Math.PI / q.slow) ** 2, [leaps, rings] = q.cues ?? ['gchain', 'dclang']; if (on && !this.rode) { this.swing += h.face * q.leapt; this.dip = 5; w.cue(leaps, s.x, 1.5, .4); w.cue('creak', s.x, 1.1, .6); } this.rode = on;
    const hit = w.now(h).hit, mid = q.x + this.sway; let was = false; if (hit && !h.freeze && t - this.struckAt > 16 && (mid - h.x) * h.face > hit.from - 40 && (mid - h.x) * h.face < hit.to + 40 && Math.abs(h.at! + h.y + 20 - s.top) < 64 && !on) { this.struckAt = t; was = true; this.swing += h.face * q.struck; w.cue(rings, mid, 1.3, .5); w.shake(2); }
    this.swing -= k * this.sway; const wide = (this.sway ** 2 + this.swing ** 2 / k) / q.far ** 2; this.swing *= 1 + Math.max(-.012, Math.min(.004, (1 - wide) * .004)); const from = this.sway; this.sway = Math.max(-q.most, Math.min(q.most, this.sway + this.swing)); if (Math.abs(this.sway) === q.most) this.swing *= -.3;
    if (from * this.sway < 0 && !on) w.cue('creak', s.x, .8, .35); this.dip += ((on ? 2 : 0) - this.dip) * .14; moves(s, q.x - q.w / 2 + this.sway, q.top + this.sway ** 2 / 160 - this.dip); return was;
  }
}
