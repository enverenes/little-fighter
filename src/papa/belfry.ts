// The climb of the bell tower, a trial: the same man, the same dead and the same ringer of bells, but the place goes up (land.ts). Shore, nave, shaft, and the bells on top. What it looks like is in spire.ts.
import { CELL, Land, type Room, type Slab } from './land';
import { ringerSees } from './peak';
import type { Plan, Stretch } from './stretch';
import type { Small } from './moves';
import type { Actor, Pad, World } from './world';

const COLS = 156, ROWS = 100;
/** Everything in fields: from x to x, from y to y. What comes later lies over what came before. */
const PLACE: readonly (readonly [x0: number, x1: number, y0: number, y1: number, what?: '=' | ' '])[] = [
  // the shore: a gap with water, a stone, the pier that is left of the harbour, and a wall one gets over only with his hands
  [0, 70, 0, 5], [13, 17, 0, 5, ' '], [23, 25, 5, 7], [31, 43, 0, 5, ' '], [33, 36, 5, 6, '='], [38, 41, 6, 7, '='], [52, 56, 5, 11],
  // the front of the church, its door, the nave, the two galleries and between them only a lamp on a chain
  [68, 118, 0, 5], [68, 72, 9, 26], [72, 118, 22, 26], [80, 83, 5, 7], [85, 88, 8, 9, '='], [76, 92, 11, 12, '='], [100, 114, 11, 12, '='], [114, 120, 9, 80],
  // the shaft: planks, the great weight that goes up and down, a ledge, rotten planks, a ledge with a hollow behind it, planks, a floor, planks
  [114, 152, 0, 5], [146, 152, 5, 80],
  [127, 133, 7, 8, '='], [136, 142, 10, 11, '='], [129, 135, 13, 14, '='], [121, 127, 16, 17, '='], [126, 131, 19, 20, '='],
  [120, 131, 31, 33],
  [141, 146, 43, 45], [146, 149, 45, 49, ' '],
  [134, 139, 47, 48, '='], [127, 132, 50, 51, '='], [134, 139, 53, 54, '='], [141, 145, 56, 57, '='],
  [120, 137, 60, 62],
  [122, 127, 64, 65, '='], [129, 134, 67, 68, '='], [136, 141, 70, 71, '='], [128, 133, 73, 74, '='],
  // the belfry: a floor as wide as the picture, a hatch, two pillars
  [118, 150, 76, 78], [121, 126, 76, 78, ' '], [114, 119, 78, 100], [149, 156, 78, 100],
];
const plan = () => { const g = Array.from({ length: ROWS }, () => Array<string>(COLS).fill(' ')); for (const [a, b, c, d, k] of PLACE) for (let y = c; y < d; y++) for (let x = a; x < b; x++) g[y][x] = k ?? '#'; return g.map(r => r.join('')).reverse(); };

/** The rooms the picture stays in. The first one that holds him counts. `low`: how far down it looks there at most, in units. */
export const ROOMS: readonly Room[] = [{ x0: 118, x1: 150, y0: 77.5, y1: 98, low: 1588 }, { x0: 0, x1: 70, y0: -9, y1: 22 }, { x0: 70, x1: 117, y0: -9, y1: 25 }, { x0: 117, x1: 149, y0: -9, y1: 77.5 }];
/** Where he begins: the shore, the nave, the foot of the shaft, its ledge, the floor under the bells. In fields. */
const BEGINS = [[4, 5], [73, 5], [123, 5], [125, 33], [124, 62]] as const;
/** Who waits where, looks which way, and how far to either side he goes while he sees nobody. */
const FOES: readonly { who: Small; x: number; y: number; face: 1 | -1; way?: number; hangs?: boolean }[] = [
  { who: 'fisher', x: 28.5, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 47, y: 5, face: -1, way: 3 }, { who: 'hound', x: 61, y: 5, face: -1, way: 4 },
  { who: 'fisher', x: 92, y: 5, face: -1, way: 5 }, { who: 'hound', x: 104, y: 5, face: -1, way: 5 }, { who: 'fisher', x: 80, y: 12, face: 1, way: 3 }, { who: 'whaler', x: 109, y: 12, face: -1, way: 2 },
  { who: 'fisher', x: 138, y: 5, face: -1, way: 4 }, { who: 'whaler', x: 139, y: 11, face: -1 }, { who: 'bearer', x: 124, y: 33, face: 1, way: 3 }, { who: 'fisher', x: 143.5, y: 45, face: -1, way: 1.5 },
  { who: 'whaler', x: 128.6, y: 51, face: 1 }, { who: 'fisher', x: 132, y: 62, face: -1, way: 3 }, { who: 'jailer', x: 125, y: 62, face: 1, way: 3 },
];
/** How much each of them can take here. */
const STRONG: Partial<Record<Small, number>> = { fisher: 38, hound: 18, whaler: 34, bearer: 66, jailer: 50 };
/** The water in the gaps: how high it stands. What it costs to fall in, and how long it is dark. */
export const SEA = 60, COSTS = 10, DARK = { in: 14, out: 26 } as const;
/** The lamp between the galleries: its middle, how far it swings, how slowly. The great weight: from where to where, how fast, how long it rests. */
const LAMP = { x: 96 * CELL, w: 62, top: 12 * CELL, far: 26, slow: 96 } as const, WEIGHT = { x: 133.6 * CELL, w: 92, low: 20 * CELL, high: 33 * CELL, v: 1.05, rests: 54 } as const;
/** The rotten planks: they hold for so many ticks and are there again after so many. */
export const ROTTEN = [[134, 137, 36], [139, 142, 39], [134, 137, 42]] as const, HOLDS = 30, BACK = 190;
/** The lever, the crack in the wall, the hatch. */
export const LEVER = { x: 111 * CELL, y: 12 * CELL }, CRACK = { x: 146 * CELL, y: 45 * CELL }, TOP = 78 * CELL;

export class Belfry implements Stretch {
  readonly land = new Land(plan(), ROOMS);
  /** The lever has been struck, the wall has given way, what lay behind it is his: ticks since then. */
  lever = -1; crack = -1; found = -1;
  /** For each rotten plank: ticks since somebody stepped on it, and since it fell. */
  readonly rot = ROTTEN.map(() => ({ t: -1, gone: -1 }));
  /** He has fallen into the water, or out of the tower. */ fell = -1;
  /** 0 on his way, 1 the hatch is shut and somebody is there, 2 the bells are silent. */ part = 0; t = 0;
  /** The furthest he has come: where he begins again. */ far = 0;
  private readonly posts = new Map<number, { x: number; way: number; dir: 1 | -1; saw: number; rest: number }>(); private lt = 0; private wait = 0; private up = true; private struckAt = -99;

  constructor(readonly w: World, part: number, intro: boolean) {
    const l = this.land, h = w.hero, [x, y] = BEGINS[part] ?? BEGINS[0]; l.slabs.push(
      this.slab('lamp', LAMP.x - LAMP.w / 2, LAMP.w, LAMP.top, 14, true), this.slab('weight', WEIGHT.x, WEIGHT.w, WEIGHT.low, 18, false), this.slab('gate', 115 * CELL, 26, 9 * CELL, 4 * CELL, false), this.slab('crack', CRACK.x, 20, 49 * CELL, 4 * CELL, false), this.slab('hatch', 121 * CELL, 100, TOP, 10, true),
      ...ROTTEN.map(([a, b, t], i) => this.slab('rot' + i, a * CELL, (b - a) * CELL, t * CELL, 8, true)));
    l.stands(h, x * CELL, y * CELL); l.safe = { x: x * CELL, at: y * CELL }; this.far = part; if (part > 1) this.pulls(w, true); w.quiet = false;
    for (const f of FOES) { if (f.x * CELL < h.x && f.y < 6 && part > 0 || part > 2 && f.y < y) continue; const a = w.person(f.who, f.x * CELL, 0, f.face, STRONG[f.who] ?? 40); w.actors.push(a); l.stands(a, f.x * CELL, f.y * CELL); this.posts.set(a.id, { x: f.x * CELL, way: (f.way ?? 0) * CELL, dir: f.face, saw: 0, rest: 40 + a.id * 7 % 60 }); w.set(a, 'walk'); }
    l.sees(w, true); if (intro) w.cue('birds', 300);
  }
  private slab(id: string, x: number, w: number, top: number, h: number, plank: boolean): Slab { return { id, x, w, top, h, plank, on: true, dx: 0, dy: 0 }; }

  eye(w: World) { return this.land.eye(w); }
  tune(w: World): readonly [string, number, number] { const g = w.giant; return this.part === 1 && g ? [g.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 2 ? ['', 1, 1] : ['theme', .8, 3]; }
  hum(w: World) { const y = (w.hero.at ?? 0) + w.hero.y, out = w.hero.x < 69 * CELL; return { sea: out ? .6 : y < 200 ? .22 : .05, wind: out ? .4 : Math.min(.9, .12 + Math.max(0, y - 900) / 900) }; }

  /* ---------- keys ---------- */
  keys(w: World, p: Pad): Pad { return this.fell >= 0 ? { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false } : this.land.keys(w, p); }

  /* ---------- those who wait there ---------- */
  /** As long as he isn't on the same floor and near, each of them walks up and down where he belongs. Says whether that was all he thinks. */
  mind(w: World, a: Actor) {
    const p = this.posts.get(a.id), h = w.hero; if (!p || a.move !== 'walk' && a.move !== 'stand') return false;
    const near = h.hp > 0 && Math.abs(h.x - a.x) < (a.who === 'whaler' ? 330 : 240) && Math.abs(h.at! + h.y - a.at!) < 58; p.saw = near ? 150 : Math.max(0, p.saw - 1); if (near && Math.abs(h.at! - a.at!) < 30) return false;
    if (p.saw) { a.face = h.x > a.x ? 1 : -1; return true; } // he hears him somewhere over or under himself, and waits
    if (a.move === 'stand') { w.set(a, 'walk'); } if (!p.way) { a.face = p.dir; return true; } if (p.rest-- > 0) return true;
    a.face = p.dir; const x = a.x; a.x += p.dir * .55; const [l, r] = this.land.reach(a.x, a.at!, 14); if ((a.x - p.x) * p.dir > p.way || p.dir > 0 ? a.x >= r : a.x <= l) { a.x = x; p.dir = p.dir > 0 ? -1 : 1; p.rest = 50 + Math.floor(w.rand() * 90); } return true;
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    this.t++; const l = this.land, h = w.hero; for (const s of l.slabs) { s.dx = 0; s.dy = 0; }
    this.swings(w); this.weighs(w); this.rots(w); this.hits(w); this.falls(w); this.tower(w); l.sees(w);
    const stage = h.y <= 0 && h.hp > 0 ? BEGINS.reduce((n, [x, y], i) => h.x > (x - 2) * CELL && h.at! >= y * CELL - 1 && (i < 3 || h.x > 118 * CELL) ? i : n, 0) : 0; if (stage > this.far) { this.far = stage; w.wave = stage; h.hp = Math.min(h.max, h.hp + 34); w.cue('crelief', h.x, 1, .5); w.say({ k: 'mend', x: h.x, z: h.z }); }
  }
  private moves(s: Slab, x: number, top: number) { s.dx = x - s.x; s.dy = top - s.top; s.x = x; s.top = top; const h = this.w.hero; if (h.y <= 0 && Math.abs(h.at! - (top - s.dy)) < .01 && h.x + 9 > s.x - s.dx && h.x - 9 < s.x - s.dx + s.w) { h.x += s.dx; h.at = top; h.z = -top; h.lx = h.x; h.px = (h.px ?? h.x) + s.dx; h.pz = h.z; } s.dx = s.dy = 0; }
  private swings(w: World) { const s = this.land.slab('lamp')!, on = this.land.on(w.hero) === s, a = Math.sin(this.t / LAMP.slow * Math.PI) * LAMP.far; if (Math.abs(Math.cos(this.t / LAMP.slow * Math.PI)) < .012) w.cue('creak', s.x, .8, .35); this.moves(s, LAMP.x - LAMP.w / 2 + a, LAMP.top + a * a / 160 - (on ? 2 : 0)); }
  private weighs(w: World) {
    const s = this.land.slab('weight')!; if (this.wait > 0) { this.wait--; return; } const to = this.up ? WEIGHT.high : WEIGHT.low, d = to - s.top; if (Math.abs(d) <= WEIGHT.v) { this.moves(s, s.x, to); this.up = !this.up; this.wait = WEIGHT.rests; w.cue('plank', s.x + 46, .7, .8); return; }
    if (this.t % 46 === 0) w.cue('gchain', s.x + 46, .8, .3); this.moves(s, s.x, s.top + Math.sign(d) * WEIGHT.v);
  }
  private rots(w: World) {
    const on = this.land.on(w.hero); for (const [i, r] of this.rot.entries()) { const s = this.land.slab('rot' + i)!, x = s.x + s.w / 2;
      if (r.gone >= 0) { if (++r.gone > BACK) { r.gone = -1; s.on = true; } continue; } if (r.t < 0) { if (on === s) { r.t = 0; w.cue('creak', x, 1.2); } continue; }
      if (++r.t === HOLDS - 12) w.cue('plank', x, 1.3); if (r.t >= HOLDS) { r.t = -1; r.gone = 0; s.on = false; w.cue('wood', x, 1.1); w.say({ k: 'own', what: 'rot', x, z: -s.top, y: 0, n: i }); } }
  }
  /** What his sword meets besides people: a lever and a wall that has cracked. */
  private hits(w: World) {
    const h = w.hero, hit = w.now(h).hit; if (!hit || h.freeze || this.t - this.struckAt < 12) { this.pulled(w); return; } const y = h.at! + h.y, meets = (x: number, at: number) => { const d = (x - h.x) * h.face; return d > hit.from - 14 && d < hit.to + 14 && Math.abs(y - at) < 46; };
    if (this.lever < 0 && meets(LEVER.x, LEVER.y)) { this.struckAt = this.t; this.pulls(w); } if (this.crack < 0 && meets(CRACK.x, CRACK.y)) { this.struckAt = this.t; this.crack = 0; this.land.slab('crack')!.on = false; w.cue('wstone', CRACK.x); w.cue('rbreak', CRACK.x, 1.2, .7); w.shake(6); w.say({ k: 'own', what: 'crack', x: CRACK.x, z: -CRACK.y, y: 0, n: 1 }); }
    this.pulled(w);
  }
  private pulls(w: World, was = false) { this.lever = was ? 999 : 0; const g = this.land.slab('gate')!; if (was) { g.on = false; return; } w.cue('clack', LEVER.x); w.cue('dclang', LEVER.x, 1.1, .8); w.cue('gwheel', LEVER.x, 1, .7); w.shake(3); }
  private pulled(w: World) {
    if (this.lever >= 0 && this.lever < 999) { const g = this.land.slab('gate')!; this.lever++; if (this.lever > 24 && g.on) { g.top += 1; if (this.lever % 20 === 0) w.cue('gheave', g.x, 1, .6); if (g.top >= 13 * CELL) { g.on = false; w.cue('gfall', g.x, 1.3, .5); } } }
    if (this.crack >= 0) this.crack++; const h = w.hero; if (this.crack > 20 && this.found < 0 && h.x > 147 * CELL && Math.abs(h.at! - CRACK.y) < 2 && h.y <= 0) { this.found = 0; h.max += 10; h.hp = h.max; w.cue('fizz', h.x); w.cue('chime', h.x, .8, .8); w.say({ k: 'mend', x: h.x, z: h.z }); } if (this.found >= 0) this.found++;
  }
  /** Into the water, or past everything. It is dark for a moment, and he stands where he last stood well. */
  private falls(w: World) {
    const h = w.hero, feet = h.at! + h.y;
    for (const a of w.actors) if (a !== h && !a.gone && a.at! + a.y < SEA - 14) { a.gone = true; a.hp = 0; w.cue('seaplunge', a.x); w.say({ k: 'own', what: 'splash', x: a.x, z: -SEA, y: 0, n: 2 }); w.rage = Math.min(100, w.rage + 8); }
    if (this.fell < 0) { if (feet < SEA - 16 && h.hp > 0) { this.fell = 0; w.cue('seaplunge', h.x); w.cue('gurgle', h.x, 1, .7); w.shake(4); w.say({ k: 'own', what: 'splash', x: h.x, z: -SEA, y: 0, n: 3 }); } return; }
    const s = this.land.safe; if (++this.fell < DARK.in) { h.y = Math.max(-SEA, h.y); h.vx = 0; return; }
    if (this.fell === DARK.in) { h.grip = undefined; h.off = 0; this.land.stands(h, s.x, s.at); h.vx = 0; h.hp -= COSTS; if (h.hp <= 0) { w.set(h, 'dying'); w.slow = 30; } else w.set(h, 'touch'); w.cue('seagasp', h.x, 1, .8); this.land.sees(w, true); w.cuts(); }
    if (this.fell > DARK.in + DARK.out) this.fell = -1;
  }
  /* ---------- on top ---------- */
  private tower(w: World) {
    const h = w.hero, g = w.giant;
    if (this.part === 0 && h.at === TOP && h.y <= 0 && h.x > 126.6 * CELL && h.x < 149 * CELL) {
      this.part = 1; this.land.slab('hatch')!.plank = false; w.cue('wood', 123 * CELL, .7); w.cue('plank', 123 * CELL, .6); w.shake(5); const a = w.giant = w.spawn('giant', 143 * CELL, 0, -1, 600); this.land.stands(a, 143 * CELL, TOP); a.wait = 80; w.wave = this.far = 4; w.rage = Math.max(w.rage, 40); w.play(ringerSees());
    }
    if (this.part === 1 && g && g.hp <= 0) this.part = 2;
  }
  /** Nobody leaves the floor up there while the hatch is shut, and whoever is that big doesn't leave it at all. */
  holds(w: World, a: Actor) { if (a.who === 'giant' || a === w.hero && this.part === 1) { const e = a.who === 'giant' ? 40 : 12; a.x = a.lx = Math.max(119 * CELL + e, Math.min(149 * CELL - e, a.x)); } }
}

export const BELFRY: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 20, line: 262, air: ['#8fb4d8', .12], back: ['#cfe4ff', .5, 'top'], echo: .3, beds: { sea: .5, wind: .4 }, far: [['creak', .4], ['toll', .12], ['wail', .3]],
  lamps: [], pieces: true, art: ['belfry-ruin', 'belfry-nave', 'belfry-shaft', 'belfry-top'], thumb: { pan: -300, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 5, begins: (w, part, intro) => new Belfry(w, part, intro),
};
