// The road out to the prison, a long bridge of stone in the open sea. Once somebody lit the lamps here every evening, for those who were still out on the water. Nobody has for three years.
// He takes the fire of the first lamp on his blade and carries it from one to the next: over broken arches, between two waves, over the bottom of the sea while the sea is away, up into the great lamp in the middle, along with its light through all those who have been waiting, and before the last wave to the gate.
// What it looks like is in arches.ts. The lamps and his fire are in lamps.ts, the sea in breaker.ts, those who stand there in throng.ts, the great lamp in beacon.ts.
import { BEACON, Beacon } from './beacon';
import { Breaker, TIDE } from './breaker';
import { Lamps, shines, type Light } from './lamps';
import { CELL, type Slab } from './land';
import { Level, type Foe, type Site } from './level';
import type { Plan } from './stretch';
import { DEAD, Throng, type Bed } from './throng';
import type { Actor, Pad, World } from './world';

const LEFT = -12, COLS = 268, ROAD = 15, BED = 7;
const PLACE: Site['boxes'] = [
  // the quay, and the road on its arches as far as it is whole
  [LEFT, 23, 0, ROAD], [23, 45, 13, ROAD], [48, 54, 14, 16], [57, 65, 13, ROAD], [60, 63, 18, 19, '='], [63, 65, 0, 22],
  // where the waves run over it: what is left of a gallery
  [65, 94, 13, ROAD], [69, 73, 18, 19, '='], [77, 81, 18, 19, '='], [86, 90, 18, 19, '='],
  // the bottom of the sea, and what still stands there of the pillars
  [92, 126, 0, BED], [108, 111, 4, BED, ' '], [101, 103, 0, 10], [103, 106, 0, 13], [112, 114, 0, 10], [114, 117, 0, 13], [121, 123, 0, 10], [123, 126, 0, 13],
  [126, 132, 0, ROAD],
  // the tower with the great lamp: from below up through its floors, and down over a stair of planks on its other side
  [138, 154, 0, ROAD], [138, 140, 20, 34], [152, 154, ROAD, 34], [146, 152, 18, 19, '='], [140, 145, 22, 23, '='], [146, 152, 26, 27, '='], [140, 145, 29, 30, '='], [136, 156, 32, 34], [141, 147, 32, 33, ':'], [141, 147, 33, 34, '='],
  [156, 160, 27, 28, '='], [160, 164, 21, 22, '='],
  // the road along which its light goes
  [154, 164, 13, ROAD], [167, 174, 13, ROAD], [174, 181, 13, 18], [181, 187, 13, ROAD], [190, 196, 13, ROAD], [196, 199, 13, 18], [199, 208, 13, ROAD],
  // and the last piece of it, before the wave
  [208, 210, 0, 19], [210, 220, 13, ROAD], [223, 228, 13, 16], [235, 240, 13, ROAD], [243, 246, 13, 17], [246, 248, 0, 19], [248, COLS, 0, 22],
];
const ROOMS: Site['rooms'] = [{ x0: LEFT, x1: COLS, y0: -2, y1: 60 }];
/** Where he begins: on the quay, behind the driftwood, before the waves, behind the bottom of the sea, in the tower, behind it, before the last wave, and at the gate. In fields. */
export const BEGINS = [[-6, ROAD], [35.4, ROAD], [60, ROAD], [127, ROAD], [142.4, ROAD], [155.4, ROAD], [211.4, ROAD], [250, 22]] as const;
/** Where he can wake a fire. */
export const HEARTHS = [{ x: 58.6, y: ROAD }, { x: 128, y: ROAD }, { x: 253, y: 22 }] as const;
const FOES: readonly Foe[] = [
  { who: 'jailer', x: 41, y: ROAD, face: -1, way: 1 }, { who: 'jailer', x: 45, y: ROAD, face: -1, way: 0 },
  { who: 'jailer', x: 74, y: ROAD, face: -1, way: 2 }, { who: 'jailer', x: 79, y: 19, face: -1, way: 1 }, { who: 'warden', x: 87, y: ROAD, face: -1, way: 2 },
  { who: 'jailer', x: 149.4, y: 19, face: -1, way: 1 }, { who: 'jailer', x: 142.6, y: 23, face: 1, way: 1 }, { who: 'warden', x: 149.6, y: 27, face: -1, way: 1 }, { who: 'warden', x: 151, y: 34, face: -1, way: 2 },
];
export const SEA = TIDE.high;
/** The lamps: where each of them stands. The first one burns. */
export const POSTS = ([[16, ROAD], [27, ROAD], [50.6, 16], [84, ROAD], [130.4, ROAD], [177.6, 18], [258, 22]] as const).map(([x, y]) => [x * CELL, y * CELL] as const);
/** Driftwood across the road, as high as a house. A bridge that somebody has pulled up, and the rope that holds it: tied to the post of the lamp before it. */
export const HEAP = { x: 31 * CELL, w: 76, h: 128, at: ROAD * CELL, burns: 96 } as const, DRAW = { x: 132 * CELL, w: 6 * CELL, at: ROAD * CELL, thick: 12, high: 132, rope: { x: 130.8 * CELL, y: ROAD * CELL + 44 }, falls: 34 } as const;
/** Every piece of the road that the old bridge still carries: from where to where, how high, which part of the painting is under it, and at which ends it has broken off (1 the left one, 2 the right one). In fields, and dots of the painting. */
export const ROADS = [[23, 45, 15, 500, 2], [48, 54, 16, 16, 3], [57, 63, 15, 545, 1], [65, 94, 15, 360, 2], [154, 164, 15, 42, 2], [167, 187, 15, 447, 3], [190, 208, 15, 242, 1], [210, 220, 15, 42, 2], [223, 228, 16, 34, 3], [235, 240, 15, 34, 3], [243, 246, 17, 242, 1]] as const;
/** The jailers' fire on its three legs, in the tower and at the gate. */
export const BASKETS = [{ x: 150.6 * CELL, y: 27 * CELL }, { x: 255.4 * CELL, y: 22 * CELL }] as const;
/** Where the waves run: where they rise, where they break, and between where and where he has to be for them to come. */
export const WAVES = { from: 95.4 * CELL, to: 65 * CELL, at: ROAD * CELL, x0: 58 * CELL, x1: 126 * CELL } as const;
/** From where on the last one comes after him, and where it breaks. */
export const CHASE = { from: 213.4 * CELL, to: 246 * CELL, safe: 18.4 * CELL } as const;
const BEDS: readonly Bed[] = [[9, 23, ROAD, 6], [36.4, 44, ROAD, 4], [57.4, 60, ROAD, 1], [95, 101, BED, 4], [106.4, 108, BED, 2], [111, 112, BED, 1], [117, 121, BED, 4], [126.4, 131, ROAD, 2], [156, 164, ROAD, 7], [167, 174, ROAD, 7], [174.4, 181, 18, 5], [181, 187, ROAD, 6], [190, 196, ROAD, 6], [196, 199, 18, 2], [199, 207.4, ROAD, 7]];
export const STARS = [{ x: 109.6 * CELL, y: 4 * CELL }, { x: 61.4 * CELL, y: 19 * CELL }, { x: 138.4 * CELL, y: 34 * CELL }] as const;
const ROTTEN: Site['rotten'] = [[228.4, 231.4, 16], [231.8, 234.8, ROAD]];
const SITE: Site = { left: LEFT, cols: COLS, high: 64, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: SEA, gaps: [[23, 208]], pools: [], rings: [], rotten: ROTTEN, stars: STARS, hearths: HEARTHS, thorns: [], strong: { warden: 62, jailer: 44 },
  nests: [{ x: 47, y: 27, face: -1, lo: 18, hi: 34, x0: 40, x1: 62 }, { x: 118, y: 24, face: -1, lo: 14, hi: 30, x0: 108, x1: 131 }] };

/** The gate of the prison: how long after the last lamp it begins to go up, and how long that takes. */
const GATE = { waits: 26, opens: 126 } as const;

export class Mole extends Level {
  readonly lamps: Lamps; readonly breaker: Breaker; readonly beacon: Beacon; readonly throng: Throng; /** What gives light just now. */ shining: Light[] = [];
  /** Ticks since the bridge falls, -1: it stands. Where he last stood dry. How often he has struck with the fire on his blade. */ draw = -1; private dry = { x: 0, at: 0 }; /** Ticks since the last lamp burns. */ ends = -1; private gone = false;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land, from = part ? BEGINS[part][0] * CELL : -1e9, slab = (...q: Parameters<Mole['slab']>) => { const s = this.slab(...q); l.slabs.push(s); return s; };
    this.lamps = new Lamps(POSTS, [{ name: 'heap', x: HEAP.x, y: HEAP.at + 30, lasts: HEAP.burns }, { name: 'rope', x: DRAW.rope.x, y: DRAW.rope.y, lasts: 30 }], from); this.breaker = new Breaker(w, WAVES); this.beacon = new Beacon(part > 4); this.throng = new Throng(l, BEDS);
    slab('heap', HEAP.x - HEAP.w / 2, HEAP.w, HEAP.at + HEAP.h, HEAP.h, false).bare = true; slab('stands', DRAW.x - 2, DRAW.thick, DRAW.at + DRAW.high, DRAW.high, false).bare = true; slab('bridge', DRAW.x, DRAW.w, DRAW.at, 12, true).on = false; if (part) l.slab('heap')!.on = false; if (part > 3) { this.draw = 999; this.lies(); }
    this.begins(part); this.dry = { ...l.safe }; w.hero.face = 1; l.lower = LOOKS.road; l.sees(w, true);
  }
  protected reaches(h: Actor, i: number) { const [x, y] = BEGINS[i]; return h.x > (x - .6) * CELL && Math.abs(h.at! - y * CELL) < 1 && (i !== 1 || !this.land.slab('heap')!.on); }
  sea(_x: number) { return this.breaker?.level ?? SEA; }
  /** Whether that place lies in the dark: 0 where a light reaches, 1 where none does. */
  dark(x: number, y: number) { return 1 - Math.min(1, shines(this.shining, x, y) * 2.4); }
  tune(w: World): readonly [string, number, number] { return this.ends >= 0 ? ['years', .8, 3] : this.breaker.chasing || this.breaker.front?.great ? ['fight', 1, 0] : this.throng.holds ? ['', 1, 2] : ['theme', this.beacon.spot === null ? .6 : .85, 3]; }
  hum(w: World) { const b = this.breaker, out = (TIDE.high - b.level) / (TIDE.high - TIDE.low), k = b.part === 'runs' ? 1 : b.part === 'heaps' ? .7 : 0, up = ((w.hero.at ?? 0) + w.hero.y - 300) / 400; return { sea: Math.max(.12, .75 * (1 - Math.max(0, out))), flood: k, wind: Math.max(.25, Math.min(.9, .3 + up)), hush: Math.max(0, out) * .7, blaze: w.hot > 0 ? .16 : 0 }; }

  /* ---------- how he goes, and who doesn't let him ---------- */
  keys(w: World, p: Pad): Pad { const q = super.keys(w, p), n = this.throng.holds; if (n && w.hero.y <= 0) { q.x *= this.throng.pace; if (n > 1) q.jump = false; } return q; }
  holds(_w: World, a: Actor) { if (a.x < (LEFT + 2) * CELL) a.x = a.lx = (LEFT + 2) * CELL; }

  /** His keys: they have been listening to them for so long that they turn away from any light. */
  keyed(w: World, a: Actor) { for (const d of this.throng.all) if (Math.abs(d.x - a.x) < 260 && Math.abs(d.at - a.at!) < 90 && d.does !== 'melts') { d.wild = DEAD.wild; w.cue('tmoan', d.x, .7, .4); } }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const l = this.land, h = w.hero, hit = h.freeze ? undefined : w.now(h).hit, b = this.breaker, feet = h.at! + h.y, here = h.hp > 0 && this.fell < 0 && this.ends < 0;
    b.tick(w, here && (h.x > WAVES.x0 && h.x < WAVES.x1), () => { this.fell = 0; l.safe = { x: BEGINS[6][0] * CELL, at: ROAD * CELL }; this.dry = { ...l.safe }; }, () => this.lamps.quenched(w));
    if (here && !b.chasing && !b.front?.great && this.far >= 6 && h.x > CHASE.from && h.x < CHASE.to - 60 && b.part === 'still' && feet < CHASE.safe) b.chases(w, CHASE.to, ROAD * CELL);
    const fires = [...BASKETS, ...HEARTHS.filter((_, i) => this.hearths.lit[i] >= 0).map(q => ({ x: q.x * CELL, y: q.y * CELL }))], woke = this.lamps.tick(w, hit, (x, at) => !!hit && this.cuts(h, hit, x, at), fires); if (woke === POSTS.length - 1) this.lasts(w);
    if (hit && w.hot > 0 && this.beacon.on < 0 && Math.abs(h.x - BEACON.x) < 70 && h.at! >= 34 * CELL) this.beacon.wakes(w); this.beacon.tick(w);
    this.shining = this.lamps.lights(w, [...this.beacon.lights(), ...fires.map(q => ({ x: q.x, y: q.y + 20, r: 120 }))]); this.throng.tick(w, this.shining, b.level); if (w.great && w.great.t === 60) this.throng.sweeps(w, h.x - 330, h.x + 330, h.at! - 60, h.at! + 60);
    this.burns(w); this.birds.tick(w); this.rots(w); this.keeps(w); this.falls(w); this.finds(w); this.looks(w); if (this.ends >= 0) this.goHome(w);
  }
  private burns(w: World) {
    const [heap, rope] = this.lamps.tinder, l = this.land; if (heap.t === HEAP.burns) { l.slab('heap')!.on = false; w.cue('wood', HEAP.x, .7); w.cue('plank', HEAP.x, .8); w.shake(5); w.say({ k: 'own', what: 'breaks', x: HEAP.x, z: -HEAP.at, y: 40, n: 1 }); }
    if (rope.t === 26 && this.draw < 0) { this.draw = 0; l.slab('stands')!.on = false; w.cue('snap', DRAW.rope.x); w.cue('creak', DRAW.x, .6); } if (this.draw >= 0 && this.draw < 999 && ++this.draw === DRAW.falls) { this.lies(); w.cue('heavy', DRAW.x + 60, .8); w.cue('wood', DRAW.x + 60, .7); w.shake(11); w.say({ k: 'own', what: 'slams', x: DRAW.x + DRAW.w, z: -DRAW.at, y: 0, n: 2 }); }
  }
  private lies() { this.land.slab('bridge')!.on = true; this.land.slab('stands')!.on = false; }
  /** He never comes back to a place that lies under water. */
  private keeps(_w: World) { const s = this.land.safe; if (s.at < SEA) this.land.safe = { ...this.dry }; else if (s.x !== this.dry.x) this.dry = { ...s }; }
  protected again() { this.breaker.dries(); if (this.far === 6) this.breaker.calms(); }
  /** At the end of the road the picture looks down to where the sea has been. */
  private looks(w: World) { const h = w.hero, l = this.land, edge = h.at === ROAD * CELL && (h.x > 89 * CELL && h.x < 95 * CELL), to = edge && this.breaker.level < 200 ? LOOKS.bottom : h.at! + h.y > 24 * CELL ? 0 : LOOKS.road; l.lower += (to - l.lower) * .05; }

  /* ---------- the last lamp ---------- */
  private lasts(w: World) { this.ends = 0; w.quiet = true; w.mood = 'cold'; for (const a of w.actors) if (a !== w.hero) a.gone = true; }
  /** They go home, one after the other. */
  /** The grating goes up, tooth by tooth, and behind him the lamps wake that nobody has lit for so long. */
  private goHome(w: World) {
    this.ends++; const x = 262 * CELL, t = this.ends - GATE.waits; if (t === 1) { w.cue('gdrag', x, .7); w.shake(3); } if (t > 0 && t < GATE.opens && t % 14 === 0) w.cue('gchain', x, .8 + t * .001, .6); if (t === GATE.opens) { w.cue('clack', x, .8); w.shake(4); }
    if (!this.gone && t >= GATE.opens) { this.gone = true; w.yard!.edge = true; for (const d of this.throng.all) if (!d.struck) { d.does = 'home'; d.t = 0; } }
  }
  /** How far the grating is up, 0 to 1. */
  get opens() { return this.ends < 0 ? 0 : Math.min(1, Math.max(0, Math.floor((this.ends - GATE.waits) / 7) * 7 / GATE.opens)); }
}
/** How far down the picture looks: from the road to the water, and from its broken end to the bottom of the sea. */
const LOOKS = { road: 34, bottom: 104 } as const;

export const MOLE: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'cold', rage: 0, line: 262, air: ['#8a7f95', .1], back: ['#ece2dc', .5, 'top'], echo: .1, beds: { sea: .6, wind: .4 }, far: [['toll', .16], ['creak', .3], ['grattle', .3]],
  lamps: [], pieces: true, art: ['mole-far', 'mole-in', 'mole-via', 'mole-thumb'], thumb: { still: 'mole-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 8, begins: (w, part, intro) => new Mole(w, part, intro),
};
