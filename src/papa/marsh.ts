// The marsh between his village and the ship. The road ends in reeds that nobody has cut since that night, and behind them stands water. He makes his own way: what he cuts carries him.
// One thing after the other is new, and nobody says a word about it: reeds that somebody sits in, tall ones that fall over the water, a hut on posts, a boat on a line, a tree that goes over with him, and the dark, in which only somebody else has a light.
// What it looks like is in fen.ts. The reeds themselves are in canes.ts, the boat in punt.ts, the tree in bole.ts, the one with the lantern in guide.ts.
import { Bole, type Tree } from './bole';
import { Canes, type Bed } from './canes';
import { Guide } from './guide';
import { CELL, type Slab } from './land';
import { Level, type Foe, type Load, type Site } from './level';
import { Punt, type Boards, type Way } from './punt';
import { jumps } from './reaper';
import { intoReeds } from './scenes';
import type { Plan } from './stretch';
import type { Actor, Pad, World } from './world';

const LEFT = -12, COLS = 258, DIKE = 14;
const PLACE: Site['boxes'] = [
  // where the road ends, with a rise in it
  [LEFT, 26, 0, 5], [12, 19, 5, 7],
  // two waters with an island between them, and in the second one what is left of a fishing stage
  [36, 43, 0, 5], [52, 55, 5, 6, '='],
  // the bank with the hut on its posts: through it, or over its roof
  [59, 74, 0, 5], [64, 75, 9, 10, '='], [66, 68, 14, 21], [73, 75, 14, 21], [68, 73, 20, 21, '='], [62, 65, 15, 16, '='], [61, 63, 7, 8, '='], [81, 88, 9, 10, '='],
  // where the boat lies
  [88, 93, 5, 6, '='],
  // the island with the tree, and at its foot a rack for the nets
  [136, 158, 0, 5], [138, 141, 8, 9, '='],
  // the dike. In the dark there are two pits in it, with something old in them
  [166, COLS, 0, DIKE], [190, 193, 9, DIKE, ' '], [199, 202, 9, DIKE, ' '],
];
const ROOMS: Site['rooms'] = [{ x0: LEFT, x1: COLS, y0: -9, y1: 64 }];
/** Where he begins: where the road ends, before the hut, at the boat, under the tree, before the dark, and where the dark ends. In fields. */
export const BEGINS = [[-3, 5], [60.5, 5], [89.6, 6], [137.4, 5], [180, DIKE], [208.4, DIKE]] as const;
const FOES: readonly Foe[] = [
  { who: 'fisher', x: 15.5, y: 7, face: -1, way: 2 }, { who: 'fisher', x: 53.6, y: 6, face: -1, way: 0 },
  { who: 'hound', x: 69, y: 5, face: -1, way: 2 }, { who: 'bearer', x: 71, y: 10, face: -1, way: 1 }, { who: 'whaler', x: 85.6, y: 10, face: -1, way: 1 },
  { who: 'fisher', x: 151, y: 5, face: -1, way: 2 }, { who: 'hound', x: 154, y: 5, face: -1, way: 2 }, { who: 'whaler', x: 152.6, y: 16.4, face: -1, way: 1 },
  { who: 'fisher', x: 168.4, y: DIKE, face: -1, way: 1 }, { who: 'fisher', x: 169.4, y: DIKE, face: -1, way: 1 },
];
/** Every sheaf of them, and who sits in it. The first one hides something, and the tall ones stand at the water. */
export const BEDS: readonly Bed[] = [
  { x: -6, y: 5 }, { x: 4, y: 5, birds: true }, { x: 10, y: 5, who: 'fisher' }, { x: 21, y: 5, who: 'hound' }, { x: 24.6, y: 5, tall: 1 }, { x: 39, y: 5, who: 'fisher' }, { x: 41.7, y: 5, tall: 1 },
  { x: 67, y: 5, birds: true }, { x: 107, y: 3.7 }, { x: 121, y: 3.7, birds: true },
  { x: 147, y: 5, who: 'fisher' }, { x: 169.6, y: DIKE, birds: true }, { x: 184, y: DIKE }, { x: 195.6, y: DIKE, who: 'fisher' }, { x: 205, y: DIKE, who: 'hound' },
  { x: 213, y: DIKE }, { x: 217, y: DIKE }, { x: 220.6, y: DIKE }, { x: 224.4, y: DIKE }, { x: 228, y: DIKE },
];
export const SEA = 74;
/** From here to there stands water, in fields. */
export const GAPS = [[26, 36], [43, 59], [74, 136], [158, 166]] as const;
const rope = { h: 14, far: 18, most: 36, slow: 96, leapt: .55, struck: 1.1, cues: ['qrope', 'creak'] } as const;
/** Traps for eels, as large as a man: one before the hut, two in the tree. */
export const LOADS: readonly Load[] = [{ ...rope, x: 78 * CELL, w: 54, top: 10 * CELL }, { ...rope, x: 144.4 * CELL, w: 56, top: 12.6 * CELL, far: 10 }, { ...rope, x: 136.4 * CELL, w: 56, top: 26.8 * CELL, far: 12 }];
export const ROTTEN = [[190, 193, DIKE], [199, 202, DIKE]] as const;
/** Where he can wake a fire: on the stage where the boat lies, and before the dark. In fields. */
export const HEARTHS = [{ x: 91.4, y: 6 }, { x: 181.5, y: DIKE }] as const;
export const STARS = [{ x: -9.4 * CELL, y: 5 * CELL }, { x: 72 * CELL, y: 21 * CELL }, { x: 131.6 * CELL, y: 30.2 * CELL }] as const;
/** The boat on its line, and who comes on board where. */
export const BOAT: Way = { x: 93.3 * CELL, to: 135.8 * CELL, w: 112, top: 86 }, ABOARD: readonly Boards[] = [{ at: 103.4 * CELL, who: 'fisher', side: -1 }, { at: 113 * CELL, who: 'fisher', side: 1 }, { at: 118 * CELL, who: 'hound', side: -1 }];
/** The tree: its boughs one after the other, a small one to the side with something on it, and its crown. When it lies there one can go up over its trunk. */
export const TREE: Tree = { x: 148 * CELL, y: 5 * CELL, boughs: [[149, 155, 16.4], [140, 146, 23.4], [130, 133.4, 30.2], [140.8, 147, 33.6], [148, 153.4, 37.6]].map(([a, b, y]) => [a * CELL, b * CELL, y * CELL] as const), knot: [148.8 * CELL, 39.2 * CELL], over: 59 * Math.PI / 180, crown: (DIKE + 2.4) * CELL,
  lies: [[150.5, 153.4, 8.7], [153.4, 156.4, 10.5], [156.4, 159.6, 12.4], [159.6, 162.8, 14.3], [162.8, 166, 16.2]].map(([a, b, y]) => [a * CELL, b * CELL, y * CELL] as const) };
/** From where to where it is so dark that he only sees what somebody else shows him. And the post, and where the ship lies. */
export const DARK = { from: 183 * CELL, to: 208.6 * CELL, fades: 70 } as const, POST = { x: 238 * CELL, hull: 247 * CELL } as const;
/** From where on something comes through the field, how fast, and how near it comes before it jumps. For how long it only rustles first. */
const FIELD = { sees: 210.4 * CELL, runs: 230 * CELL, fast: 2.9, springs: 104, starts: 50, second: 60 } as const;
/** A ring in the ropes of the stranded ship, over its bow, and the deck there. */
export const RINGS = [{ x: 246.4 * CELL, y: 26 * CELL, from: 29.8 * CELL, dir: 1 }] as const, BOW = { x: 242.4 * CELL, w: 8.8 * CELL, top: 21.8 * CELL } as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 64, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: SEA, gaps: GAPS, pools: [], rings: RINGS, trove: [{ what: 'word', x: 249, y: 21.8 }], rotten: ROTTEN, stars: STARS, hearths: HEARTHS, loads: LOADS,
  nests: [{ x: 155.6, y: 27, face: -1, lo: 16, hi: 44, x0: 147, x1: 164 }],
  thorns: [{ x: 190 * CELL, y: 9 * CELL, w: 60, h: 26, way: 0 }, { x: 199 * CELL, y: 9 * CELL, w: 60, h: 26, way: 0 }] };

export class Marsh extends Level {
  readonly canes: Canes; readonly punt: Punt; readonly bole: Bole; readonly guide: Guide;
  /** The way there, the field, the post with the things of the others, and what he takes from there. */ part: 'way' | 'field' | 'post' | 'free' = 'way'; private runs: Actor | null = null; private starts = 0; private came = 0;
  constructor(w: World, part: number, intro: boolean) {
    super(w, SITE); const l = this.land, at = part ? BEGINS[part][0] * CELL : -1e9, slab = (...q: Parameters<Marsh['slab']>) => { const s = this.slab(...q); l.slabs.push(s); return s; };
    this.canes = new Canes(l, BEDS, SEA, slab, at); this.punt = new Punt(BOAT, slab, ABOARD); this.bole = new Bole(TREE, slab, part > 3 || w.back); if (part > 3 || w.back) this.drops(); if (part > 2) this.punt.back(w, true);
    w.yard!.over = BOW.top - 2 * CELL; l.slabs.push({ ...this.slab('bow', BOW.x, BOW.w, BOW.top, 8, true), bare: true }); if (w.back) { this.part = 'free'; w.yard!.edge = true; } this.begins(part); this.canes.fill(w, (b, c) => { const a = w.person(b.who!, c.x, 0, -1, b.who === 'hound' ? 18 : 38); w.actors.push(a); return a; });
    this.guide = new Guide(w, { from: 184 * CELL, ends: 208 * CELL, post: POST.x, at: DIKE * CELL }, part > 4 ? 'ends' : 'in'); this.furnish(w); if (intro && !part) w.play(intoReeds());
  }
  get guest() { return this.guide.hidden ? null : this.guide.a; }
  private furnish(w: World) {
    const y = w.yard!, top = -DIKE * CELL; y.put({ name: 'post', pic: 'post', x: POST.x, z: top, still: true, stays: true });
  }
  tune(w: World): readonly [string, number, number] { return this.part === 'post' || this.part === 'free' ? ['years', .7, 3] : this.dark(w.hero.x) > .5 ? ['', 1, 4] : ['theme', this.bole.cut >= 0 && !this.bole.down ? .4 : .8, 3]; }
  hum(w: World) { const y = (w.hero.at ?? 0) + w.hero.y, d = this.dark(w.hero.x); return { marsh: 1 - Math.min(.6, y / 1200), wind: Math.min(.8, .2 + y / 900), sea: .12, hush: d * .5 }; }
  /** How dark it is there. */
  dark(x: number) { return Math.max(0, Math.min(1, (x - DARK.from) / DARK.fades, (DARK.to - x) / DARK.fades)); }

  /* ---------- how he goes, and who doesn't let him ---------- */
  keys(w: World, p: Pad): Pad { const q = super.keys(w, p); q.x = this.canes.presses(w.hero, q.x); return q; }
  holds(w: World, a: Actor) { this.canes.holds(w, a); }
  mind(w: World, a: Actor) {
    if (this.canes.has(a) || a === this.runs) return true; if (a.who === 'mower' && a.wait > 4 && (a.move === 'walk' || a.move === 'stand')) { const c = this.canes.cover(w, a); if (c) { w.set(a, 'walk'); a.face = c.x > a.x ? 1 : -1; const d = c.x - a.x; if (Math.abs(d) > 4) a.x += Math.sign(d) * 2.15; else this.canes.hides(w, a, c); return true; } } return super.mind(w, a);
  }
  protected goes(w: World) {
    const l = this.land, moves = (s: Slab, x: number, top: number) => this.moves(s, x, top); if (!this.bole.down && this.bole.cut < GONE) this.swings(w); else this.loads[0].tick(w, l, this.t, moves); this.birds.tick(w); this.rots(w); if (w.great && w.great.t < 2) this.canes.sweeps(w); this.canes.tick(w);
    this.punt.tick(w, this.canes, moves, (who, x, at, face) => { const a = w.person(who, x, 0, face, who === 'hound' ? 18 : 38); w.actors.push(a); l.stands(a, x, at); return a; });
    this.bole.tick(w, moves, (h, hit, x, at) => this.cuts(h, hit, x, at), () => this.drops()); if (this.fell < 0) this.thorns.tick(w, l); this.falls(w); this.finds(w); this.guide.tick(w, this.canes.all.find(c => c.x === this.guide.round.from), this.canes.all); this.field(w);
  }
  /** What hangs in the tree doesn't hang there any more. */
  private drops() { for (const i of [1, 2]) this.land.slab('load' + i)!.on = false; }
  /** Whoever comes out of the water stands on the bank again, and the boat lies there too. */
  protected again() { const x = this.land.safe.x; if (x < BOAT.x + 40) this.punt.back(this.w, false); }

  /* ---------- the field ---------- */
  /** One sees them fall, one after the other, and it comes nearer. When the first one lies there the second one comes with somebody else. */
  private field(w: World) {
    const h = w.hero; if (this.part === 'way') { if (this.far < 5 || h.x < FIELD.sees || h.y > 0) return; this.part = 'field'; this.sends(w); }
    if (this.part === 'field') {
      const a = this.runs; if (a) { if (a.hp <= 0) this.runs = null; else this.rush(w, a); return; } const left = w.foes().some(q => q.at === DIKE * CELL && q.x > DARK.to - 200); if (left) { this.starts = 0; return; }
      if (this.came < 2) { if (++this.starts > FIELD.second) { this.sends(w); const q = w.person('hound', Math.max(DARK.to - 60, w.cam - 30), 0, 1, 18); w.actors.push(q); this.land.stands(q, q.x, DIKE * CELL); w.set(q, 'walk'); w.cue('hgrowl', q.x); } return; }
      this.part = 'post'; w.quiet = true; w.mood = 'cold'; w.yard!.edge = true; this.guide.returns(w); return;
    }
    if (this.part === 'post' && this.guide.part === 'lights' && !w.yard!.get('twig') && !w.yard!.bag.has('twig')) this.shines(w);
  }
  private sends(w: World) { this.came++; this.starts = 0; const a = this.runs = w.person('mower', FIELD.runs, 0, -1, 40); w.actors.push(a); this.land.stands(a, FIELD.runs, DIKE * CELL); w.set(a, 'lurk'); w.cue('reedrush', a.x, .8); for (const c of this.canes.all) if (!c.cut && c.x > FIELD.sees + 60) c.stirs = FIELD.starts; }
  private rush(w: World, a: Actor) {
    if (this.starts++ < FIELD.starts || w.scene) return; const h = w.hero; a.x -= FIELD.fast; a.lx = a.x; a.face = -1; if (this.starts % 7 === 0) w.say({ k: 'own', what: 'runs', x: a.x, z: a.z, y: 0, n: 1 });
    for (const c of this.canes.all) if (!c.cut && c.at === a.at && Math.abs(c.x - a.x) < 14) { w.cue('mowcut', c.x); this.canes.fells(w, c, -1, a); w.shake(2); }
    if (a.x - h.x < FIELD.springs || a.x < DARK.to) { this.runs = null; w.cue('mowhiss', a.x); jumps(w, a); }
  }
  /** Its light falls on the post, and among all the things of the others hangs one that he has carved himself. */
  private shines(w: World) {
    const y = w.yard!; y.put({ name: 'twig', pic: 'twig0', x: POST.x + 4, z: -DIKE * CELL + 2, y: 21, near: 34, pose: 'grasp', done: q => { const h = q.hero; this.part = 'free'; y.bag.add('twig'); h.hp = h.max; q.say({ k: 'mend', x: h.x, z: h.z }); q.cue('twig', h.x); this.guide.sees(); y.later(26, r => r.say({ k: 'past', of: 'hide' })); y.later(120, r => { r.mood = 'hope'; }); } });
  }
}
/** So long after the line has been cut the traps still hang there. */
const GONE = 34;

export const MARSH: Plan = {
  wide: POST.hull + 92, // the way ends in the hole in her side; her bow stands behind it
  starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 0, line: 262, air: ['#8d8c4e', .12], back: ['#e9e6a8', .5, 'ground'], echo: .07, beds: { marsh: 1, wind: .24, sea: .12 }, far: [['reedrush', .4], ['reedrush', .3], ['birds', .16], ['creak', .5], ['wail', .3]],
  lamps: [], pieces: true, art: ['marsh-far', 'marsh-mid', 'marsh-row1', 'marsh-row2', 'marsh-in', 'marsh-thick', 'marsh-tree', 'marsh-hull', 'marsh-thumb'], thumb: { still: 'marsh-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 6, begins: (w, part, intro) => new Marsh(w, part, intro),
};
