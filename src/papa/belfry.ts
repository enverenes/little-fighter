// The climb of the bell tower, a trial: the same man, the same dead and the same ringer of bells, but the place goes up (land.ts). Shore, nave, shaft, and the bells on top. What it looks like is in spire.ts.
import { CELL, Land, type Room, type Slab } from './land';
import { Bells, Ear } from './bells';
import { Birds, NESTS } from './birds';
import { SURGE, Surge } from './surge';
import { Thorns } from './thorns';
import { ringerSees } from './peak';
import type { Plan, Stretch } from './stretch';
import type { Small } from './moves';
import type { Actor, Pad, World } from './world';

const LEFT = -24, COLS = 156, ROWS = 100;
/** Everything in fields: from x to x, from y to y. What comes later lies over what came before. `=` is a plank, `:` a passage or a hollow with dark stone behind it. */
const PLACE: readonly (readonly [x0: number, x1: number, y0: number, y1: number, what?: '=' | ' ' | ':'])[] = [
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
const plan = () => { const g = Array.from({ length: ROWS }, () => Array<string>(COLS - LEFT).fill(' ')); for (const [a, b, c, d, k] of PLACE) for (let y = c; y < d; y++) for (let x = a; x < b; x++) g[y][x - LEFT] = k ?? '#'; return g.map(r => r.join('')).reverse(); };

/** The rooms the picture stays in. The first one that holds him counts. `low`: how far down it looks there at most, in units. From the last planks of the shaft the sky over the hatch is to be seen. */
export const ROOMS: readonly Room[] = [{ x0: 118, x1: 150, y0: 77.5, y1: 98, low: 1588 }, { x0: LEFT, x1: 70, y0: -9, y1: 22 }, { x0: 70, x1: 117, y0: -9, y1: 25 }, { x0: 117, x1: 150.4, y0: -9, y1: 82, more: [26, 115.4] }];
/** Where he begins: the shore, the nave, the foot of the shaft, its ledge, the floor under the bells. In fields. */
export const BEGINS = [[-17.6, 5], [73, 5], [123, 5], [129.4, 33], [135.4, 62]] as const;
/** Who waits where, looks which way, and how far to either side he goes while he sees nobody. */
const FOES: readonly { who: Small; x: number; y: number; face: 1 | -1; way?: number; hangs?: boolean }[] = [
  { who: 'fisher', x: -5.5, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 28.5, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 47, y: 5, face: -1, way: 3 }, { who: 'hound', x: 61, y: 5, face: -1, way: 4 },
  { who: 'fisher', x: 92, y: 5, face: -1, way: 5 }, { who: 'hound', x: 104, y: 5, face: -1, way: 5 }, { who: 'fisher', x: 80, y: 12, face: 1, way: 3 }, { who: 'whaler', x: 109, y: 12, face: -1, way: 2 },
  { who: 'fisher', x: 138, y: 5, face: -1, way: 4 }, { who: 'bearer', x: 122.8, y: 33, face: 1, way: 2 }, { who: 'fisher', x: 143.5, y: 45, face: -1, way: 1.5 },
  { who: 'fisher', x: 129, y: 62, face: 1, way: 3 }, { who: 'jailer', x: 123.6, y: 62, face: 1, way: 2 },
];
/** How much each of them can take here. */
const STRONG: Partial<Record<Small, number>> = { fisher: 38, hound: 18, whaler: 34, bearer: 66, jailer: 50 };
/** The water in the gaps: how high it stands. What it costs to fall in, and how long it is dark. */
export const SEA = 60, COSTS = 10, DARK = { in: 14, out: 26 } as const;
/** The lamp between the galleries: its middle, how far it swings by itself and how far at most, how slowly, and how hard it is pushed by somebody who leaps on to it or strikes it. */
export const LAMP = { x: 96 * CELL, w: 62, top: 12 * CELL, far: 26, most: 44, slow: 96, leapt: .5, struck: 1.1 } as const;
/** The great weight: from where to where, for how many ticks he has to stand on it, how fast it is at most, what it gains in a tick, and how fast it comes back. `late`: for so long after it has stopped a leap still has its speed in it. */
const WEIGHT = { x: 133.6 * CELL, w: 92, low: 20 * CELL, high: 33 * CELL, takes: 8, v: 4.4, more: .16, back: 2.4, late: 9 } as const;
/** The wheel that turned the bells once, and nobody has ever stopped it: its hub, how far out its seats hang, how many there are and how wide, how far they hang under its rim, and how many ticks it takes to go around. On its left side it goes up. */
export const WHEEL = { x: 133.6 * CELL, y: 68.4 * CELL, r: 82, n: 5, w: 50, hangs: 13, round: 640 } as const;
/** The rotten planks: they hold for so many ticks and are there again after so many. */
export const ROTTEN = [[134, 137, 36], [139, 142, 39], [134, 137, 42]] as const, HOLDS = 30, BACK = 190;
/** The lever, the crack in the wall, the hatch. */
export const LEVER = { x: 111 * CELL, y: 12 * CELL }, CRACK = { x: 146 * CELL, y: 45 * CELL }, TOP = 78 * CELL;
/** Iron rings: one over the nave, so that nobody who has fallen has to go all the way back, one for whoever is in a hurry, one for a hollow that can't be reached on foot. */
export const RINGS = [{ x: 107.4 * CELL, y: 16.2 * CELL }, { x: 123.6 * CELL, y: 18.4 * CELL }, { x: 122.6 * CELL, y: 58 * CELL }] as const;
/** From here to there still water stands on the stone, on the old quay and in the nave, in fields. One walks through it, and it gives everything back. */
export const POOLS = [{ x0: -22, x1: -2, y: 5 }, { x0: 84, x1: 113, y: 5 }] as const;
/** What lies hidden behind the wall and in the hollow: more life. */
export const STARS = [{ x: 148.2 * CELL, y: 45 * CELL }, { x: 117.4 * CELL, y: 55 * CELL }] as const;

const TURN = Math.PI * 2;
/** What is heard when somebody sets his foot down, or comes down with all of himself. */
const TREADS = /^(step|runstep|\w?step|land|heavy|fall|body|roll|ground)$/;

export class Belfry implements Stretch {
  readonly land = new Land(plan(), ROOMS, RINGS, LEFT);
  /** The lever has been struck, the wall has given way, and what lay hidden is his: ticks since then. */
  lever = -1; crack = -1; readonly found = STARS.map(() => -1);
  /** For each rotten plank: ticks since somebody stepped on it, and since it fell. */
  readonly rot = ROTTEN.map(() => ({ t: -1, gone: -1 }));
  /** He has fallen into the water, or out of the tower. */ fell = -1;
  /** 0 on his way, 1 the hatch is shut and somebody is there, 2 the bells are silent. */ part = 0; t = 0;
  /** The furthest he has come: where he begins again. */ far = 0;
  private readonly posts = new Map<number, { x: number; way: number; dir: 1 | -1; saw: number; rest: number }>(); private lt = 0; private wait = 0; private struckAt = -99;
  /** The lamp: how far it is out of its middle, how fast it goes, how far it has given way, and whether he is on it. */ private sway = 0; private swing = .8; private dip = 0; private rode = false;
  /** How far the wheel has gone around, in the measure of the picture: clockwise. */ turned = .3;
  /** The weight: 0 it waits at the bottom, 1 it goes up, 2 it is up, 3 it comes back. */ ride = 0; private speed = 0;

  /** Old spears, on the ground and out of the walls. */ readonly thorns = new Thorns();
  /** What comes up after him. */ readonly surge = new Surge();
  /** What sits in the shaft on its irons. */ readonly birds = new Birds(); /** What hangs over the floor on top. */ readonly bells = new Bells(TOP); private readonly ear = new Ear();

  constructor(readonly w: World, part: number, intro: boolean) {
    const l = this.land, h = w.hero, [x, y] = BEGINS[part] ?? BEGINS[0]; l.sharp = this.thorns.sharp; l.tide = q => this.sea(q); if (part > 3) this.surge.was(y * CELL); l.slabs.push(
      this.slab('lamp', LAMP.x - LAMP.w / 2, LAMP.w, LAMP.top, 14, true), this.slab('weight', WEIGHT.x, WEIGHT.w, WEIGHT.low, 18, false), this.slab('gate', 115 * CELL, 26, 9 * CELL, 4 * CELL, false), this.slab('crack', CRACK.x, 20, 49 * CELL, 4 * CELL, false), this.slab('hatch', 121 * CELL, 100, TOP, 10, true),
      ...ROTTEN.map(([a, b, t], i) => this.slab('rot' + i, a * CELL, (b - a) * CELL, t * CELL, 8, true)), ...Array.from({ length: WHEEL.n }, (_, i) => { const [x, top] = this.seat(i); return this.slab('seat' + i, x, WHEEL.w, top, 8, true); }));
    l.stands(h, x * CELL, y * CELL); l.safe = { x: x * CELL, at: y * CELL }; this.far = part; if (part > 1) this.pulls(w, true); w.quiet = false;
    for (const f of FOES) { if (f.x * CELL < h.x && f.y < 6 && part > 0 || part > 2 && f.y < y) continue; const a = w.person(f.who, f.x * CELL, 0, f.face, STRONG[f.who] ?? 40); w.actors.push(a); l.stands(a, f.x * CELL, f.y * CELL); this.posts.set(a.id, { x: f.x * CELL, way: (f.way ?? 0) * CELL, dir: f.face, saw: 0, rest: 40 + a.id * 7 % 60 }); w.set(a, 'walk'); }
    for (const n of NESTS) { if (part > 2 && n.y * CELL < h.at!) continue; const a = w.person('shrike', n.x * CELL, 0, n.face, 22); w.actors.push(a); this.birds.sits(w, l, a, n); }
    l.sees(w, true); if (intro) w.cue('birds', 300);
  }
  private slab(id: string, x: number, w: number, top: number, h: number, plank: boolean): Slab { return { id, x, w, top, h, plank, on: true, dx: 0, dy: 0 }; }

  eye(w: World) { return this.land.eye(w); }
  /** How high the sea stands there. */
  sea(x: number) { return this.surge.at(x, SEA); }
  /** Whether one stands in the water there. */
  wet(x: number, at: number) { return this.sea(x) > at + 4 || POOLS.some(p => at === p.y * CELL && x > p.x0 * CELL && x < p.x1 * CELL); }
  /** Who walks through it is heard, and it rises around his boots. */
  private treads(w: World) {
    for (const b of this.ear.hears(w)) { if (b.k !== 'cue' || !TREADS.test(b.name)) continue; const a = w.everybody.find(q => Math.abs(q.x - b.x) < 9 && q.y < 6 && this.wet(q.x, q.at!)); if (!a) continue;
      const hard = !/step$/.test(b.name); w.say({ k: 'cue', name: hard ? 'plop' : 'wade', x: b.x, level: hard ? .8 : a === w.hero ? .5 : .3, pitch: hard ? .9 : 1.1 + w.rand() * .2 }); w.say({ k: 'own', what: 'tread', x: a.x + (hard ? 0 : a.face * 9), z: -a.at!, y: 0, n: hard ? 2 : 1 }); }
  }
  tune(w: World): readonly [string, number, number] { const g = w.giant; return this.part === 1 && g ? [g.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 2 ? ['', 1, 1] : ['theme', this.surge.chases ? 1.25 : .8, 3]; }
  hum(w: World) { const y = (w.hero.at ?? 0) + w.hero.y, out = w.hero.x < 69 * CELL, s = this.surge, comes = s.t < 0 ? 0 : Math.max(.12, Math.min(1, 1.2 - (y - s.level) / 420)); return { flood: comes * .85, sea: out ? .6 : Math.max(y < 200 ? .22 : .05, comes * .5), wind: out ? .4 : Math.min(.9, .12 + Math.max(0, y - 900) / 900) }; }

  /* ---------- keys ---------- */
  keys(w: World, p: Pad): Pad { return this.fell >= 0 ? { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false } : this.land.keys(w, p); }

  /* ---------- those who wait there ---------- */
  /** As long as he isn't on the same floor and near, each of them walks up and down where he belongs. Says whether that was all he thinks. */
  mind(w: World, a: Actor) {
    if (this.birds.has(a)) { this.birds.mind(w, this.land, a); return true; }
    const p = this.posts.get(a.id), h = w.hero; if (!p || a.move !== 'walk' && a.move !== 'stand') return false;
    const near = h.hp > 0 && Math.abs(h.x - a.x) < (a.who === 'whaler' ? 330 : 240) && Math.abs(h.at! + h.y - a.at!) < 58; p.saw = near ? 150 : Math.max(0, p.saw - 1); if (near && Math.abs(h.at! - a.at!) < 30) return false;
    if (p.saw) { a.face = h.x > a.x ? 1 : -1; return true; } // he hears him somewhere over or under himself, and waits
    if (a.move === 'stand') { w.set(a, 'walk'); } if (!p.way) { a.face = p.dir; return true; } if (p.rest-- > 0) return true;
    a.face = p.dir; const x = a.x; a.x += p.dir * .55; const [l, r] = this.land.reach(a.x, a.at!, 14); if ((a.x - p.x) * p.dir > p.way || p.dir > 0 ? a.x >= r : a.x <= l) { a.x = x; p.dir = p.dir > 0 ? -1 : 1; p.rest = 50 + Math.floor(w.rand() * 90); } return true;
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    this.t++; const l = this.land, h = w.hero; for (const s of l.slabs) { s.dx = 0; s.dy = 0; }
    if (h.move === 'dying' && !w.over && h.step === w.def(h).steps.length - 1 && h.t > 9) { w.over = true; w.say({ k: 'lost' }); } // whoever climbs wants to go on at once
    this.treads(w); this.swings(w); this.turns(w); this.weighs(w); this.birds.tick(w); this.rots(w); this.hits(w); if (this.fell < 0) this.thorns.tick(w, l); this.falls(w); this.tower(w); if (this.fell < 0) this.surge.tick(w, l, this.part > 0); l.lower += ((this.surge.chases ? 66 : 0) - l.lower) * .025; l.sees(w);
    const stage = h.y <= 0 && h.hp > 0 ? BEGINS.reduce((n, [x, y], i) => h.x > (x - 2) * CELL && h.at! >= y * CELL - 1 && (i < 3 || h.x > 118 * CELL) ? i : n, 0) : 0; if (stage > this.far) { this.far = stage; w.wave = stage; h.hp = Math.min(h.max, h.hp + 34); w.cue('crelief', h.x, 1, .5); w.say({ k: 'mend', x: h.x, z: h.z }); }
  }
  private moves(s: Slab, x: number, top: number) { s.dx = x - s.x; s.dy = top - s.top; s.x = x; s.top = top; const h = this.w.hero; if (h.y <= 0 && Math.abs(h.at! - (top - s.dy)) < .01 && h.x + 9 > s.x - s.dx && h.x - 9 < s.x - s.dx + s.w) { h.x += s.dx; h.at = top; h.z = -top; h.lx = h.x; h.px = (h.px ?? h.x) + s.dx; h.pz = h.z; }
    else if (s.dy > 0 && h.y > 0 && !h.grip && h.x + 9 > s.x && h.x - 9 < s.x + s.w && h.at! + h.y >= top - s.dy - 1 && h.at! + h.y < top && h.vy <= s.dy) { h.at = top; h.y = 0; h.vy = h.vx = 0; h.z = -top; h.off = 0; this.w.set(h, 'land'); } s.dx = s.dy = 0; }
  /** The lamp hangs on its chain as a lamp does: whoever leaps on to it or strikes it sets it swinging, and it comes to rest again slowly. */
  private swings(w: World) {
    const s = this.land.slab('lamp')!, h = w.hero, on = this.land.on(h) === s, k = (Math.PI / LAMP.slow) ** 2; if (on && !this.rode) { this.swing += h.face * LAMP.leapt; this.dip = 5; w.cue('gchain', s.x, 1.5, .4); w.cue('creak', s.x, 1.1, .6); } this.rode = on;
    const hit = w.now(h).hit, mid = LAMP.x + this.sway; if (hit && !h.freeze && this.t - this.struckAt > 16 && (mid - h.x) * h.face > hit.from - 40 && (mid - h.x) * h.face < hit.to + 40 && Math.abs(h.at! + h.y + 20 - s.top) < 64 && !on) { this.struckAt = this.t; this.swing += h.face * LAMP.struck; w.cue('dclang', mid, 1.3, .5); w.shake(2); }
    this.swing -= k * this.sway; const wide = (this.sway ** 2 + this.swing ** 2 / k) / LAMP.far ** 2; this.swing *= 1 + Math.max(-.012, Math.min(.004, (1 - wide) * .004)); const was = this.sway; this.sway = Math.max(-LAMP.most, Math.min(LAMP.most, this.sway + this.swing)); if (Math.abs(this.sway) === LAMP.most) this.swing *= -.3;
    if (was * this.sway < 0 && !on) w.cue('creak', s.x, .8, .35); this.dip += ((on ? 2 : 0) - this.dip) * .14; this.moves(s, LAMP.x - LAMP.w / 2 + this.sway, LAMP.top + this.sway ** 2 / 160 - this.dip);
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
  private rots(w: World) {
    const on = this.land.on(w.hero); for (const [i, r] of this.rot.entries()) { const s = this.land.slab('rot' + i)!, x = s.x + s.w / 2;
      if (r.gone >= 0) { if (++r.gone > BACK) { r.gone = -1; s.on = true; } continue; } if (r.t < 0) { if (on === s) { r.t = 0; w.cue('creak', x, 1.2); } continue; }
      if (++r.t === HOLDS - 12) w.cue('plank', x, 1.3); if (r.t >= HOLDS) { r.t = -1; r.gone = 0; s.on = false; w.cue('wood', x, 1.1); w.say({ k: 'own', what: 'rot', x, z: -s.top, y: 0, n: i }); } }
  }
  /** What his sword meets besides people: a lever and a wall that has cracked. */
  private hits(w: World) {
    const h = w.hero, hit = w.now(h).hit; if (!hit || h.freeze || this.t - this.struckAt < 12) { this.pulled(w); return; } const y = h.at! + h.y, meets = (x: number, at: number) => { const d = (x - h.x) * h.face; return d > hit.from - 14 && d < hit.to + 14 && Math.abs(y - at) < 46; };
    if (this.surge.cut(w, h, hit)) { this.struckAt = this.t; return; } if (this.lever < 0 && meets(LEVER.x, LEVER.y)) { this.struckAt = this.t; this.pulls(w); } if (this.crack < 0 && meets(CRACK.x, CRACK.y)) { this.struckAt = this.t; this.crack = 0; this.land.slab('crack')!.on = false; w.cue('wstone', CRACK.x); w.cue('rbreak', CRACK.x, 1.2, .7); w.shake(6); w.say({ k: 'own', what: 'crack', x: CRACK.x, z: -CRACK.y, y: 0, n: 1 }); }
    this.pulled(w);
  }
  private pulls(w: World, was = false) { this.lever = was ? 999 : 0; const g = this.land.slab('gate')!; if (was) { g.on = false; return; } w.cue('clack', LEVER.x); w.cue('dclang', LEVER.x, 1.1, .8); w.cue('gwheel', LEVER.x, 1, .7); w.shake(3); }
  private pulled(w: World) {
    if (this.lever >= 0 && this.lever < 999) { const g = this.land.slab('gate')!; this.lever++; if (this.lever > 24 && g.on) { g.top += 1; if (this.lever % 20 === 0) w.cue('gheave', g.x, 1, .6); if (g.top >= 13 * CELL) { g.on = false; w.cue('gfall', g.x, 1.3, .5); } } }
    if (this.crack >= 0) this.crack++; const h = w.hero; for (const [i, s] of STARS.entries()) if (this.found[i] >= 0) this.found[i]++; else if (Math.abs(h.x - s.x) < 18 && Math.abs(h.at! + h.y - s.y) < 26) { this.found[i] = 0; h.max += 10; h.hp = h.max; w.cue('fizz', h.x); w.cue('chime', h.x, .8, .8); w.say({ k: 'mend', x: h.x, z: h.z }); }
  }
  /** Into the water, or past everything. It is dark for a moment, and he stands where he last stood well. */
  private falls(w: World) {
    const h = w.hero, feet = h.at! + h.y;
    for (const a of w.actors) { const sea = this.sea(a.x); if (a !== h && !a.gone && a.at! + a.y < sea - 14) { a.gone = true; a.hp = 0; w.cue('seaplunge', a.x); w.say({ k: 'own', what: 'splash', x: a.x, z: -sea, y: 0, n: 2 }); if (sea === SEA) w.rage = Math.min(100, w.rage + 8); } }
    const sea = this.sea(h.x); if (this.fell < 0) { if (feet < sea - (sea === SEA ? 16 : SURGE.wet) && h.hp > 0) { this.fell = 0; w.cue('seaplunge', h.x); w.cue('gurgle', h.x, 1, .7); w.shake(4); w.say({ k: 'own', what: 'splash', x: h.x, z: -sea, y: 0, n: 3 }); } return; }
    const s = this.land.safe; if (++this.fell < DARK.in) { h.y = Math.max(-Math.max(h.at!, SEA), h.y); h.vx = 0; return; }
    if (this.fell === DARK.in) { h.grip = undefined; h.taken = undefined; h.off = 0; this.surge.again(s.at); this.land.stands(h, s.x, s.at); h.vx = 0; h.hp -= COSTS; if (h.hp <= 0) { w.set(h, 'dying'); w.slow = 30; } else w.set(h, 'touch'); w.cue('seagasp', h.x, 1, .8); this.land.sees(w, true); w.cuts(); }
    if (this.fell > DARK.in + DARK.out) this.fell = -1;
  }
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
  lamps: [], pieces: true, art: ['belfry-ruin', 'belfry-nave', 'belfry-shaft', 'belfry-top', 'belfry-wheels', 'causeway-wave', 'claw-sea'], thumb: { pan: -300, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 5, begins: (w, part, intro) => new Belfry(w, part, intro),
};
