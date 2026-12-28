// The climb of the bell tower, a trial: the same man, the same dead and the same ringer of bells, but the place goes up (land.ts). Shore, nave, shaft, and the bells on top. What it looks like is in spire.ts.
import { CELL, type Room } from './land';
import { Bells } from './bells';
import { NESTS } from './birds';
import { HOLDS, Hung, Level, type Foe, type Load, type Site } from './level';
import { SURGE, Surge } from './surge';
import { THORNS } from './thorns';
import { ringerSees } from './peak';
import type { Plan } from './stretch';
import type { Actor, World } from './world';

const LEFT = -24, COLS = 156, ROWS = 100;
const PLACE: Site['boxes'] = [
  // the shore: a flooded quay, a gap with water, a stone, the pier that is left of the harbour, and a wall one gets over only with his hands
  [LEFT, 70, 0, 5], [13, 17, 0, 5, ' '], [23, 25, 5, 7], [31, 43, 0, 5, ' '], [33, 36, 5, 6, '='], [38, 41, 6, 7, '='], [52, 56, 5, 11],
  // the front of the church, its door, the nave, the two galleries and between them only a lamp on a chain
  [68, 118, 0, 5], [68, 72, 5, 9, ':'], [68, 72, 9, 26], [72, 118, 22, 26], [80, 83, 5, 7], [85, 88, 8, 9, '='], [76, 92, 11, 12, '='], [100, 114, 11, 12, '='], [114, 120, 5, 9, ':'], [114, 120, 9, 80],
  // the shaft: planks, the great weight, a ledge, rotten planks, a ledge with a hollow behind it, planks and a hollow over a ring, a floor, a plank, the wheel, a plank
  [114, 152, 0, 5], [146, 152, 5, 80],
  [127, 133, 7, 8, '='], [136, 142, 10, 11, '='], [129, 135, 13, 14, '='], [121, 127, 16, 17, '='], [126, 131, 19, 20, '='],
  [120, 131, 31, 33],
  [141, 146, 43, 45], [146, 149, 45, 49, ':'], [116, 120, 55, 59, ':'],
  [134, 139, 47, 48, '='], [127, 132, 50, 51, '='], [134, 139, 53, 54, '='], [141, 145, 56, 57, '='],
  [120, 137, 60, 62],
  [122, 127, 64, 65, '='], [121, 126, 71, 72, '='],
  // the belfry: a floor as wide as the picture, a hatch, two pillars
  [118, 150, 76, 78], [121, 126, 76, 78, ' '], [114, 119, 78, 100], [149, 156, 78, 100],
];

/** The rooms the picture stays in. The first one that holds him counts. `low`: how far down it looks there at most, in units. From the last planks of the shaft the sky over the hatch is to be seen. */
export const ROOMS: readonly Room[] = [{ x0: 118, x1: 150, y0: 77.5, y1: 98, low: 1588 }, { x0: LEFT, x1: 70, y0: -9, y1: 22 }, { x0: 70, x1: 117, y0: -9, y1: 25 }, { x0: 117, x1: 150.4, y0: -9, y1: 82, more: [26, 115.4] }];
/** Where he begins: the shore, the nave, the foot of the shaft, its ledge, the floor under the bells. In fields. */
export const BEGINS = [[-17.6, 5], [73, 5], [123, 5], [129.4, 33], [135.4, 62]] as const;
const FOES: readonly Foe[] = [
  { who: 'fisher', x: -5.5, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 28.5, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 47, y: 5, face: -1, way: 3 }, { who: 'hound', x: 61, y: 5, face: -1, way: 4 },
  { who: 'fisher', x: 92, y: 5, face: -1, way: 5 }, { who: 'hound', x: 104, y: 5, face: -1, way: 5 }, { who: 'fisher', x: 80, y: 12, face: 1, way: 3 }, { who: 'whaler', x: 109, y: 12, face: -1, way: 2 },
  { who: 'fisher', x: 138, y: 5, face: -1, way: 4 }, { who: 'bearer', x: 122.8, y: 33, face: 1, way: 2 }, { who: 'fisher', x: 143.5, y: 45, face: -1, way: 1.5 },
  { who: 'fisher', x: 129, y: 62, face: 1, way: 3 }, { who: 'jailer', x: 123.6, y: 62, face: 1, way: 2 },
];
/** The water in the gaps: how high it stands. */
export const SEA = 60;
/** The lamp between the galleries. */
export const LAMP: Load = { x: 96 * CELL, w: 62, top: 12 * CELL, far: 26, most: 44, slow: 96, leapt: .5, struck: 1.1 };
/** The great weight: from where to where, for how many ticks he has to stand on it, how fast it is at most, what it gains in a tick, and how fast it comes back. `late`: for so long after it has stopped a leap still has its speed in it. */
const WEIGHT = { x: 133.6 * CELL, w: 92, low: 20 * CELL, high: 33 * CELL, takes: 8, v: 4.4, more: .16, back: 2.4, late: 9 } as const;
/** The wheel that turned the bells once, and nobody has ever stopped it: its hub, how far out its seats hang, how many there are and how wide, how far they hang under its rim, and how many ticks it takes to go around. On its left side it goes up. */
export const WHEEL = { x: 133.6 * CELL, y: 68.4 * CELL, r: 82, n: 5, w: 50, hangs: 13, round: 640 } as const;
/** The rotten planks. */
export const ROTTEN = [[134, 137, 36], [139, 142, 39], [134, 137, 42]] as const;
/** The lever, the crack in the wall, the hatch. */
export const LEVER = { x: 111 * CELL, y: 12 * CELL }, CRACK = { x: 146 * CELL, y: 45 * CELL }, TOP = 78 * CELL;
/** Iron rings: one over the nave, so that nobody who has fallen has to go all the way back, one for whoever is in a hurry, one for a hollow that can't be reached on foot. */
export const RINGS = [{ x: 107.4 * CELL, y: 16.2 * CELL }, { x: 123.6 * CELL, y: 18.4 * CELL }, { x: 122.6 * CELL, y: 58 * CELL }] as const;
/** From here to there still water stands on the stone, on the old quay and in the nave, in fields. One walks through it, and it gives everything back. */
export const POOLS = [{ x0: -22, x1: -2, y: 5 }, { x0: 84, x1: 113, y: 5 }] as const;
/** What lies hidden behind the wall and in the hollow: more life. */
export const STARS = [{ x: 148.2 * CELL, y: 45 * CELL }, { x: 117.4 * CELL, y: 55 * CELL }] as const;

const SITE: Site = { left: LEFT, cols: COLS, high: ROWS, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, nests: NESTS, thorns: THORNS, sea: SEA, gaps: [[13, 17], [31, 43]], pools: POOLS, rings: RINGS, rotten: ROTTEN, stars: STARS };
const TURN = Math.PI * 2;

export class Belfry extends Level {
  /** The lever has been struck, the wall has given way: ticks since then. */
  lever = -1; crack = -1;
  /** 0 on his way, 1 the hatch is shut and somebody is there, 2 the bells are silent. */ part = 0; private wait = 0;
  /** The lamp. */ private readonly lamp: Hung;
  /** How far the wheel has gone around, in the measure of the picture: clockwise. */ turned = .3;
  /** The weight: 0 it waits at the bottom, 1 it goes up, 2 it is up, 3 it comes back. */ ride = 0; private speed = 0;

  /** What comes up after him. */ readonly surge = new Surge(); /** What hangs over the floor on top. */ readonly bells = new Bells(TOP);

  constructor(w: World, part: number, intro: boolean) {
    super(w, SITE); const l = this.land; if (part > 3) this.surge.was(BEGINS[part][1] * CELL); l.slabs.push(
      this.slab('lamp', LAMP.x - LAMP.w / 2, LAMP.w, LAMP.top, 14, true), this.slab('weight', WEIGHT.x, WEIGHT.w, WEIGHT.low, 18, false), this.slab('gate', 115 * CELL, 26, 9 * CELL, 4 * CELL, false), this.slab('crack', CRACK.x, 20, 49 * CELL, 4 * CELL, false), this.slab('hatch', 121 * CELL, 100, TOP, 10, true),
      ...Array.from({ length: WHEEL.n }, (_, i) => { const [x, top] = this.seat(i); return this.slab('seat' + i, x, WHEEL.w, top, 8, true); })); this.lamp = new Hung(l.slab('lamp')!, LAMP, .8);
    if (part > 1) this.pulls(w, true); this.begins(part); if (intro) w.cue('birds', 300);
  }
  protected passed(f: { who: string; x: number; y: number }, part: number) { return f.who === 'shrike' ? part > 2 && f.y < BEGINS[part][1] : f.x < BEGINS[part][0] && f.y < 6 && part > 0 || part > 2 && f.y < BEGINS[part][1]; }
  protected reaches(h: Actor, i: number) { return super.reaches(h, i) && (i < 3 || h.x > 118 * CELL); }

  sea(x: number) { return this.surge.at(x, SEA); }
  tune(w: World): readonly [string, number, number] { const g = w.giant; return this.part === 1 && g ? [g.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 2 ? ['', 1, 1] : ['theme', this.surge.chases ? 1.25 : .8, 3]; }
  hum(w: World) { const y = (w.hero.at ?? 0) + w.hero.y, out = w.hero.x < 69 * CELL, s = this.surge, comes = s.t < 0 ? 0 : Math.max(.12, Math.min(1, 1.2 - (y - s.level) / 420)); return { flood: comes * .85, sea: out ? .6 : Math.max(y < 200 ? .22 : .05, comes * .5), wind: out ? .4 : Math.min(.9, .12 + Math.max(0, y - 900) / 900) }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const l = this.land; if (this.lamp.tick(w, l, this.t, (s, x, top) => this.moves(s, x, top))) this.struckAt = this.t;
    this.turns(w); this.weighs(w); this.birds.tick(w); this.rots(w); this.hits(w); if (this.fell < 0) this.thorns.tick(w, l); this.falls(w); this.tower(w); if (this.fell < 0) this.surge.tick(w, l, this.part > 0); l.lower += ((this.surge.chases ? 66 : 0) - l.lower) * .025;
  }
  /** The great weight waits at the bottom. As soon as he stands on it the other end of its chains falls, and it shoots up with him. Once he has left it and is further down, it comes back for him. */
  private weighs(w: World) {
    const s = this.land.slab('weight')!, h = w.hero, on = this.land.on(h) === s, x = s.x + s.w / 2, says = (n: number) => w.say({ k: 'own', what: 'weight', x, z: -s.top, y: 0, n }); s.up = 0;
    if (this.ride === 0) { if (!on) { this.wait = 0; return; } if (++this.wait === 1) { w.cue('creak', x, .7); w.cue('plank', x, .8, .7); } if (this.wait > WEIGHT.takes) { this.ride = 1; this.wait = 0; this.speed = .8; w.cue('dclang', x, .8); w.cue('gchain', x, 1.1, .7); w.shake(5); says(1); } return; }
    if (this.ride === 1) {
      this.speed = Math.min(WEIGHT.v, this.speed + WEIGHT.more); const to = Math.min(WEIGHT.high, s.top + this.speed); if (this.wait++ % 7 === 6) w.cue('gchain', x, 1 + this.speed * .12, .45); this.moves(s, s.x, to); s.up = this.speed;
      if (to >= WEIGHT.high) { this.ride = 2; this.wait = 0; w.cue('dclang', x, .65); w.cue('wood', x, .7, .8); w.shake(8); says(2); } return;
    }
    if (this.ride === 2) { if (++this.wait < WEIGHT.late) s.up = this.speed; if (!on && h.at! + h.y < 29 * CELL && this.wait > 50) { this.ride = 3; w.cue('gwheel', x, .9, .5); } return; }
    this.moves(s, s.x, Math.max(WEIGHT.low, s.top - WEIGHT.back)); if (++this.wait % 16 === 0) w.cue('gchain', x, .8, .3); if (s.top <= WEIGHT.low) { this.ride = 0; this.wait = 0; w.cue('plank', x, .7, .8); }
  }
  /** Where that seat of the wheel hangs just now: its left end and its upper face, in whole dots, so that nobody trembles on it. */
  private seat(i: number): [x: number, top: number] { const a = this.turned + (i + .5) / WHEEL.n * TURN; return [Math.round(WHEEL.x + Math.cos(a) * WHEEL.r - WHEEL.w / 2), Math.round(WHEEL.y - Math.sin(a) * WHEEL.r - WHEEL.hangs)]; }
  private turns(w: World) {
    this.turned = (this.turned + TURN / WHEEL.round) % TURN; for (let i = 0; i < WHEEL.n; i++) this.moves(this.land.slab('seat' + i)!, ...this.seat(i));
    if (this.t % (WHEEL.round / WHEEL.n) === 0 && Math.abs(w.hero.at! - WHEEL.y) < 260) w.cue('creak', WHEEL.x, .62, .3);
  }
  /** What his sword meets besides people: a lever and a wall that has cracked. */
  private hits(w: World) {
    const h = w.hero, hit = w.now(h).hit; if (!hit || h.freeze || this.t - this.struckAt < 12) { this.pulled(w); return; }
    if (this.surge.cut(w, h, hit)) { this.struckAt = this.t; return; } if (this.lever < 0 && this.cuts(h, hit, LEVER.x, LEVER.y)) { this.struckAt = this.t; this.pulls(w); } if (this.crack < 0 && this.cuts(h, hit, CRACK.x, CRACK.y)) { this.struckAt = this.t; this.crack = 0; this.land.slab('crack')!.on = false; w.cue('wstone', CRACK.x); w.cue('rbreak', CRACK.x, 1.2, .7); w.shake(6); w.say({ k: 'own', what: 'crack', x: CRACK.x, z: -CRACK.y, y: 0, n: 1 }); }
    this.pulled(w);
  }
  private pulls(w: World, was = false) { this.lever = was ? 999 : 0; const g = this.land.slab('gate')!; if (was) { g.on = false; return; } w.cue('clack', LEVER.x); w.cue('dclang', LEVER.x, 1.1, .8); w.cue('gwheel', LEVER.x, 1, .7); w.shake(3); }
  private pulled(w: World) {
    if (this.lever >= 0 && this.lever < 999) { const g = this.land.slab('gate')!; this.lever++; if (this.lever > 24 && g.on) { g.top += 1; if (this.lever % 20 === 0) w.cue('gheave', g.x, 1, .6); if (g.top >= 13 * CELL) { g.on = false; w.cue('gfall', g.x, 1.3, .5); } } }
    if (this.crack >= 0) this.crack++; this.finds(w);
  }
  protected deep(sea: number) { return sea === SEA ? 16 : SURGE.wet; } protected again(at: number) { this.surge.again(at); }
  /* ---------- on top ---------- */
  private tower(w: World) {
    const h = w.hero, g = w.giant;
    if (this.part === 0 && h.at === TOP && h.y <= 0 && h.x > 128.2 * CELL && h.x < 149 * CELL) {
      this.part = 1; this.land.slab('hatch')!.plank = false; w.cue('wood', 123 * CELL, .7); w.cue('plank', 123 * CELL, .6); w.shake(5); const a = w.giant = w.spawn('giant', 143 * CELL, 0, -1, 600); this.land.stands(a, 143 * CELL, TOP); a.wait = 80; w.wave = this.far = 4; w.rage = Math.max(w.rage, 40); w.play(ringerSees());
    }
    if (this.part) this.bells.tick(w); if (this.part === 1 && g && g.hp <= 0) this.part = 2;
  }
  /** Nobody leaves the floor up there while the hatch is shut, and whoever is that big doesn't leave it at all. */
  holds(w: World, a: Actor) { if (a.who === 'giant' || a === w.hero && this.part === 1) { const e = a.who === 'giant' ? 40 : 12; a.x = a.lx = Math.max(119 * CELL + e, Math.min(149 * CELL - e, a.x)); } }
}

export const BELFRY: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 20, line: 262, air: ['#8fb4d8', .12], back: ['#cfe4ff', .5, 'top'], echo: .3, beds: { sea: .5, wind: .4 }, far: [['creak', .4], ['toll', .12], ['wail', .3]],
  lamps: [], pieces: true, art: ['belfry-ruin', 'belfry-nave', 'belfry-shaft', 'belfry-top', 'belfry-wheels', 'causeway-wave', 'claw-sea', 'belfry-thumb'], thumb: { still: 'belfry-thumb', pan: -300, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 5, begins: (w, part, intro) => new Belfry(w, part, intro),
};
