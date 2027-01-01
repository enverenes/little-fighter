// The climb of the bell tower, a trial: the same man, the same dead and the same ringer of bells, but the place goes up (land.ts). Shore, nave, shaft, and the bells on top. What it looks like is in spire.ts.
import { CELL, type Room } from './land';
import { Bells } from './bells';
import { NESTS } from './birds';
import { HOLDS, Hung, Level, type Foe, type Load, type Site } from './level';
import { SURGE, Surge } from './surge';
import { THORNS } from './thorns';
import { ringerSees, takesIt } from './peak';
import type { Plan } from './stretch';
import type { Small } from './moves';
import type { Actor, Pad, World } from './world';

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
  [122, 127, 64, 65, '='], [121, 128, 71, 72, '='],
  // the belfry: a floor as wide as the picture, a hatch, two pillars
  [118, 150, 76, 78], [121, 126, 76, 78, ' '], [114, 119, 78, 100], [149, 156, 78, 100],
];

/** The rooms the picture stays in. The first one that holds him counts. `low`: how far down it looks there at most, in units. From the last planks of the shaft the sky over the hatch is to be seen. */
export const ROOMS: readonly Room[] = [{ x0: 118, x1: 150, y0: 77.5, y1: 98, low: 1588 }, { x0: LEFT, x1: 70, y0: -9, y1: 22 }, { x0: 70, x1: 117, y0: -9, y1: 25 }, { x0: 117, x1: 150.4, y0: -9, y1: 82, more: [26, 115.4] }];
/** Where he begins: the shore, the nave, the foot of the shaft, its ledge, the floor under the bells, and up there with him. In fields. */
export const BEGINS = [[-17.6, 5], [73, 5], [123, 5], [129.4, 33], [135.4, 62], [127.4, 78]] as const;
const FOES: readonly Foe[] = [
  { who: 'fisher', x: -5.5, y: 5, face: 1, way: 2, from: -12 }, { who: 'fisher', x: 28.5, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 47, y: 5, face: -1, way: 3 }, { who: 'hound', x: 61, y: 5, face: -1, way: 4 },
  { who: 'fisher', x: 92, y: 5, face: -1, way: 5 }, { who: 'hound', x: 104, y: 5, face: -1, way: 5 }, { who: 'fisher', x: 80, y: 12, face: 1, way: 3 }, { who: 'whaler', x: 109, y: 12, face: -1, way: 2 },
  { who: 'fisher', x: 141.6, y: 5, face: -1, way: 3 }, { who: 'bearer', x: 122.8, y: 33, face: 1, way: 2 }, { who: 'fisher', x: 143.5, y: 45, face: -1, way: 1.5 },
  { who: 'fisher', x: 129, y: 62, face: 1, way: 3 }, { who: 'jailer', x: 123.6, y: 62, face: 1, way: 2 },
];
/** The water in the gaps: how high it stands. */
export const SEA = 60;
/** The lamp between the galleries. */
export const LAMP: Load = { x: 96 * CELL, w: 62, top: 12 * CELL, far: 26, most: 44, slow: 96, leapt: .5, struck: 1.1 };
/** Its chain is as old as the church: so many ticks it carries him, then it falls with him, so fast, and there it lies. What stands under it. */
export const DROPS = { holds: 15, g: .4, most: 8.4, low: 5 * CELL + 6, wide: 44, dmg: 60 } as const;
/** The great weight: from where to where, for how many ticks he has to stand on it, how fast it is at most, what it gains in a tick, and how fast it comes back. `late`: for so long after it has stopped a leap still has its speed in it. */
const WEIGHT = { x: 133.6 * CELL, w: 92, low: 20 * CELL, high: 33 * CELL, takes: 8, v: 4.4, more: .16, back: 2.4, late: 9 } as const;
/** The wheel that turned the bells once, and nobody has ever stopped it: its hub, how far out its seats hang, how many there are and how wide, how far they hang under its rim, and how many ticks it takes to go around. On its left side it goes up. */
export const WHEEL = { x: 133.6 * CELL, y: 68.4 * CELL, r: 82, n: 5, w: 50, hangs: 13, round: 640 } as const;
/** The rotten planks. */
/** The fires of the tower: before the church, and at the foot of the shaft. */
export const HEARTHS = [{ x: 75.5, y: 5 }, { x: 125.5, y: 5 }] as const;
export const ROTTEN = [[139, 142, 36], [134, 137, 39], [139, 142, 42]] as const;
/** An old bell that has come down long ago, before a wall that has cracked: whoever strikes it is heard by everybody near, and by the wall. How far, for how long they hear nothing else after that, and how soon it can be struck again. */
export const KNELL = { x: 144.4 * CELL, y: 45 * CELL, heard: 260, deaf: 120, rests: 70, opens: 14 } as const;
/** The lever, the crack in the wall, the hatch. */
export const LEVER = { x: 111 * CELL, y: 12 * CELL }, CRACK = { x: 146 * CELL, y: 45 * CELL }, TOP = 78 * CELL;
/** Iron rings: one over the nave, the only way up to the lever once the lamp is down, one for whoever is in a hurry, one for a hollow that can't be reached on foot, and one over the hatch. */
export const RINGS: readonly { x: number; y: number; dir?: 1 | -1 }[] = [{ x: 107.4 * CELL, y: 16.2 * CELL }, { x: 123.6 * CELL, y: 18.4 * CELL }, { x: 122.6 * CELL, y: 58 * CELL }, { x: 123.6 * CELL, y: 81.4 * CELL, dir: 1 }];
/** From here to there still water stands on the stone, on the old quay and in the nave, in fields. One walks through it, and it gives everything back. */
export const POOLS = [{ x0: -22, x1: -2, y: 5 }, { x0: 84, x1: 113, y: 5 }] as const;
/** What comes when nobody rings any more. How high the sea stands then, a little under the floor of the bells, and after how many ticks the first of them climb out of it. Who comes, and where, in fields. `rest`: how long it is quiet between them, and `after` them. */
export const BRIM = { level: 78 * CELL - 20, first: 96, rest: 40, after: 150, rage: 90, heals: 45, crowds: [[['fisher', 126], ['fisher', 144]], [['hound', 124], ['whaler', 145], ['fisher', 130]], [['hound', 145], ['fisher', 124], ['hound', 128], ['fisher', 141]]] } as const satisfies { crowds: readonly (readonly (readonly [Small, number])[])[]; [k: string]: unknown };
/** Where he lies, and his bell beside him. */
const LAIN = 143 * CELL;
/** What lies hidden behind the wall and in the hollow: more life. */
export const STARS = [{ x: 148.2 * CELL, y: 45 * CELL }] as const;

const SITE: Site = { left: LEFT, cols: COLS, high: ROWS, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, nests: NESTS, thorns: THORNS, sea: SEA, gaps: [[13, 17], [31, 43]], pools: POOLS, rings: RINGS, trove: [{ what: 'word', x: 117.4, y: 55 }], rotten: ROTTEN, stars: STARS, hearths: HEARTHS };
const TURN = Math.PI * 2;

export class Belfry extends Level {
  /** The lever has been struck, the wall has given way: ticks since then. And since the old bell before it was struck. */
  lever = -1; crack = -1; rung = 999;
  /** The lamp gives way under him, and lies there: ticks since then. */ gives = -1; lain = -1; private sinks = 0; /** He has been up there before. */ private readonly knew: boolean;
  /** 0 on his way, 1 the hatch is shut and somebody is there, 2 the bells are silent. */ part = 0; private wait = 0;
  /** Ticks since he has struck the bell that lies there. -1: he hasn't. */ brims = -1; private crowd = 0; private calm = 0;
  /** The lamp. */ private readonly lamp: Hung;
  /** How far the wheel has gone around, in the measure of the picture: clockwise. */ turned = .3;
  /** The weight: 0 it waits at the bottom, 1 it goes up, 2 it is up, 3 it comes back. */ ride = 0; private speed = 0;

  /** What comes up after him. */ readonly surge = new Surge(); /** What hangs over the floor on top. */ readonly bells = new Bells(TOP);

  constructor(w: World, part: number, intro: boolean) {
    super(w, SITE); const l = this.land; if (w.flood) part = 5; this.knew = part === 5; if (part > 3) this.surge.was(BEGINS[part][1] * CELL); l.slabs.push(
      this.slab('lamp', LAMP.x - LAMP.w / 2, LAMP.w, LAMP.top, 14, true), this.slab('weight', WEIGHT.x, WEIGHT.w, WEIGHT.low, 18, false), this.slab('gate', 115 * CELL, 26, 9 * CELL, 4 * CELL, false), this.slab('crack', CRACK.x, 20, 49 * CELL, 4 * CELL, false), this.slab('hatch', 121 * CELL, 100, TOP, 10, true),
      ...Array.from({ length: WHEEL.n }, (_, i) => { const [x, top] = this.seat(i); return this.slab('seat' + i, x, WHEEL.w, top, 8, true); })); this.lamp = new Hung(l.slab('lamp')!, LAMP, .8); if (w.gifts.has('chain') || part > 1) this.lies(999); if (part < 5) this.birds.holds.add(2);
    if (part > 1) this.pulls(w, true); this.begins(part); if (w.flood) this.floods(w); else if (intro) w.cue('birds', 300);
  }
  protected passed(f: { who: string; x: number; y: number }, part: number) { return f.who === 'shrike' ? part > 2 && f.y < BEGINS[part][1] : f.x < BEGINS[part][0] && f.y < 6 && part > 0 || part > 2 && f.y < BEGINS[part][1]; }
  protected reaches(h: Actor, i: number) { return super.reaches(h, i) && (i < 3 || h.x > 118 * CELL); }

  sea(x: number) { return this.surge.at(x, SEA); }
  tune(w: World): readonly [string, number, number] { const g = w.giant; if (this.brims >= 0 && !w.scene) return [this.crowd >= BRIM.crowds.length && !w.foes().length ? '' : 'fight', 1, 2]; return this.part === 1 && g ? [g.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 2 ? ['', 1, 1] : ['theme', this.surge.chases ? 1.25 : .8, 3]; }
  hum(w: World) { const y = (w.hero.at ?? 0) + w.hero.y, out = w.hero.x < 69 * CELL, s = this.surge, comes = s.t < 0 ? 0 : Math.max(.12, Math.min(1, 1.2 - (y - s.level) / 420)); return { hearth: this.hearths.hum(w), flood: comes * .85, sea: out ? .6 : Math.max(y < 200 ? .22 : .05, comes * .5), wind: out ? .4 : Math.min(.9, .12 + Math.max(0, y - 900) / 900) }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const l = this.land; this.lights(w); if (this.rung < 999) this.rung++;
    this.turns(w); this.weighs(w); this.birds.tick(w); this.rots(w); this.hits(w); if (this.fell < 0) this.thorns.tick(w, l); this.falls(w); this.tower(w); if (this.fell < 0) this.surge.tick(w, l, this.part > 0); this.comes(w); l.lower += ((this.surge.chases ? 66 : 0) - l.lower) * .025;
  }
  /** Where he goes the lamp carries him for a moment. Then the last nail gives, it takes him down with it, and what it hung on is his. */
  private lights(w: World) {
    const l = this.land, s = l.slab('lamp')!, h = w.hero; if (this.lain >= 0) { this.lain++; return; } const says = (n: number) => w.say({ k: 'own', what: 'lamp', x: s.x + s.w / 2, z: -s.top, y: 0, n });
    if (this.gives < 0) { if (this.lamp.tick(w, l, this.t, (q, x, top) => this.moves(q, x, top))) this.struckAt = this.t; if (l.on(h) !== s) return; this.gives = 0; w.cue('creak', s.x, .8); w.cue('gchain', s.x, 1.4, .8); says(0); }
    if (++this.gives <= DROPS.holds) { this.moves(s, s.x, s.top - (this.gives % 5 ? .3 : 2)); if (this.gives % 5 === 0) { w.cue('dclang', s.x, 1.5, .5); w.shake(2); says(0); } return; }
    if (this.gives === DROPS.holds + 1) { w.cue('chainsnap', s.x, .9); w.shake(5); says(1); } this.sinks = Math.min(DROPS.most, this.sinks + DROPS.g); if (l.on(h) === s && h.move !== 'touch') w.set(h, 'touch'); if (h.move === 'touch') h.step = h.t = 0; /* he crouches on it all the way down */ this.moves(s, s.x, Math.max(DROPS.low, s.top - this.sinks)); if (s.top < DROPS.low + 60) this.thorns.bent.add(this.thorns.all[1]); /* it takes the old spears down with it, before they can reach him */
    for (const a of w.foes()) if (Math.abs(a.x - s.x - s.w / 2) < DROPS.wide && Math.abs(a.at! + a.y + 30 - s.top) < 26 && !a.struck.includes(-1)) { a.struck.push(-1); w.hurt(a, { dmg: DROPS.dmg, from: 0, to: 0, depth: 0, push: 3, stop: 6, shake: 5, breaks: true }, h, a.x < s.x + s.w / 2 ? -1 : 1); }
    if (s.top > DROPS.low) return; const x = h.x, on = l.on(h) === s; this.lies(0); if (on) { l.stands(h, x, 5 * CELL); h.freeze = 5; w.set(h, 'touch'); } w.cue('wstone', LAMP.x, .8); w.cue('dclang', LAMP.x, .7); w.cue('plop', LAMP.x, .6); w.shake(12); w.kick(h.face, 3, 1); says(2);
    w.yard!.put({ name: 'hook', pic: 'hook', x: LAMP.x + 42, z: -5 * CELL, near: 30, waits: q => this.lain < 40 || q.foes().some(f => Math.abs(f.x - h.x) < 84 && Math.abs(f.at! - h.at!) < 40), done: q => { q.gifts.add('chain'); q.cue('hchain', h.x); q.cue('hcatch', h.x); q.rage = Math.max(q.rage, 40); q.say({ k: 'won', gift: 'chain', x: h.x, up: 5 * CELL + 30 }); } });
  }
  private lies(since: number) { const s = this.land.slab('lamp')!; s.on = false; s.x = LAMP.x - LAMP.w / 2; s.top = DROPS.low; this.lain = since; this.thorns.bent.add(this.thorns.all[1]); }
  /** As long as it falls he can only hold on. */
  keys(w: World, p: Pad): Pad { const q = super.keys(w, p); return this.gives >= 0 && this.lain < 0 && this.land.on(w.hero)?.id === 'lamp' ? { ...q, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false } : q; }
  /** One of the bells over the floor on top, for his chain. */
  hung(w: World, h: Actor) { return this.part === 1 && !w.scene ? this.bells.near(w, h) : null; }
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
    this.turned = (this.turned + TURN / WHEEL.round) % TURN; if (this.birds.holds.size && (this.land.on(w.hero)?.id.startsWith('seat') || w.hero.at! >= 71 * CELL)) this.birds.holds.clear(); /* the first time he only has the wheel to look at */ for (let i = 0; i < WHEEL.n; i++) this.moves(this.land.slab('seat' + i)!, ...this.seat(i));
    if (this.t % (WHEEL.round / WHEEL.n) === 0 && Math.abs(w.hero.at! - WHEEL.y) < 260) w.cue('creak', WHEEL.x, .62, .3);
  }
  /** What his sword meets besides people: a lever and a wall that has cracked. */
  private hits(w: World) {
    const h = w.hero, hit = w.now(h).hit; if (!hit || h.freeze || this.t - this.struckAt < 12) { this.pulled(w); return; }
    if (this.surge.cut(w, h, hit)) { this.struckAt = this.t; return; } if (this.lever < 0 && this.cuts(h, hit, LEVER.x, LEVER.y)) { this.struckAt = this.t; this.pulls(w); } if (this.rung >= KNELL.rests && this.cuts(h, hit, KNELL.x, KNELL.y)) { this.struckAt = this.t; this.rings(w); }
    this.pulled(w);
  }
  /** Everybody near hears it, and for a while nothing else. The wall hears it too. */
  private rings(w: World) {
    this.rung = 0; const h = w.hero, k = KNELL; h.freeze = Math.max(h.freeze, 5); w.kick(h.face, 3); w.shake(5); w.cue('bellhit', k.x, 1.25); w.cue('knell', k.x, 1.15, .9); w.say({ k: 'spark', x: k.x - h.face * 18, z: -k.y, y: 30, dir: h.face, kind: 'stone', big: true }); w.say({ k: 'own', what: 'knell', x: k.x, z: -k.y, y: 0, n: 0 });
    for (const a of w.foes()) if (Math.abs(a.x - k.x) < k.heard && Math.abs(a.at! + a.y - k.y) < 130 && a.who !== 'shrike' && !w.now(a).safe) { a.daze = Math.max(a.daze, k.deaf); w.cue('daze', a.x); }
  }
  /** Whoever has leapt up here without the lamp brings it down with that: what it hangs on is his in any case, and before it is the gate stays a hand's breadth open. */
  private pulls(w: World, was = false) { this.lever = was ? 999 : 0; const g = this.land.slab('gate')!; if (was) { g.on = false; return; } if (this.lain < 0 && this.gives < 0) this.gives = DROPS.holds; w.cue('clack', LEVER.x); w.cue('dclang', LEVER.x, 1.1, .8); w.cue('gwheel', LEVER.x, 1, .7); w.shake(3); }
  private pulled(w: World) {
    if (this.lever >= 0 && this.lever < 999) { const g = this.land.slab('gate')!; if (g.top < 10 * CELL || w.gifts.has('chain')) this.lever++; else return; if (this.lever > 24 && g.on) { g.top += 1; if (this.lever % 20 === 0) w.cue('gheave', g.x, 1, .6); if (g.top >= 13 * CELL) { g.on = false; w.cue('gfall', g.x, 1.3, .5); } } }
    if (this.crack < 0 && this.rung === KNELL.opens) { this.crack = 0; this.land.slab('crack')!.on = false; w.cue('wstone', CRACK.x); w.cue('rbreak', CRACK.x, 1.2, .7); w.shake(6); w.say({ k: 'own', what: 'crack', x: CRACK.x, z: -CRACK.y, y: 0, n: 1 }); } if (this.crack >= 0) this.crack++; this.finds(w);
  }
  protected deep(sea: number) { return sea === SEA ? 16 : SURGE.wet; } protected again(at: number) { this.surge.again(at); }
  /* ---------- on top ---------- */
  private tower(w: World) {
    const h = w.hero, g = w.giant; if (w.back) { this.part = 2; this.goesOut(w, 144 * CELL, TOP); return; }
    if (this.part === 0 && h.at === TOP && h.y <= 0 && h.x > 128.2 * CELL && h.x < 149 * CELL) {
      this.part = 1; this.land.slab('hatch')!.plank = false; w.cue('wood', 123 * CELL, .7); w.cue('plank', 123 * CELL, .6); w.shake(5); const a = w.giant = w.spawn('giant', 143 * CELL, 0, -1, 600); this.land.stands(a, 143 * CELL, TOP); w.wave = this.far = 5; w.rage = Math.max(w.rage, 40); (this.land.rings[3] as { y: number }).y = -9999; if (this.knew) { a.wait = 70; w.mood = 'cold'; w.cue('gchain', a.x, .8); } else { a.wait = 80; w.play(ringerSees()); }
    }
    if (this.part) this.bells.tick(w); if (this.part === 1 && g && g.hp <= 0) this.part = 2;
  }
  /** He is silent, and his bell lies there. Whoever strikes it has its voice in his blade, and nobody holds the sea back any more. */
  wins(w: World) {
    w.quiet = true; const g = w.giant!, h = w.hero; w.yard!.put({ name: 'bell', x: g.x + g.face * 34, z: -TOP, how: 'strike', near: 44, done: q => { q.quiet = false; q.gifts.add('bell'); q.flood = true; q.rage = Math.max(q.rage, BRIM.rage); h.hp = Math.min(h.max, h.hp + BRIM.heals); q.say({ k: 'mend', x: h.x, z: h.z }); q.say({ k: 'won', gift: 'bell' }); this.brims = 0; q.play(takesIt()); } });
  }
  /** Whoever has fallen after that begins again with it: the other one lies there, and the bell has rung. */
  private floods(w: World) {
    const h = w.hero; w.actors.splice(0, w.actors.length, h); const g = w.giant = w.spawn('giant', LAIN, 0, -1, 600); this.land.stands(g, LAIN, TOP); g.hp = 0; g.move = 'dying'; g.step = w.def(g).steps.length - 1; this.land.stands(h, LAIN - 110, TOP); this.land.safe = { x: h.x, at: TOP }; h.face = 1; this.part = 2; this.brims = 0; this.surge.shut = 0; this.land.slab('hatch')!.plank = false;
    w.gifts.add('bell'); w.rage = Math.max(w.rage, BRIM.rage); w.wave = this.far = 5; this.land.sees(w, true);
  }
  /** The sea comes up to the floor and stands there, and out of it climb those it has. When the last of them has fallen it goes, for now. */
  private comes(w: World) {
    const b = BRIM, s = this.surge, h = w.hero; if (this.brims < 0 || w.scene || h.hp <= 0) return; const t = ++this.brims; if (t === 1) s.brims(b.level); if (t % 170 === 60 && s.brim === b.level) w.say({ k: 'own', what: 'crests', x: h.x + (w.rand() < .5 ? -1 : 1) * (90 + w.rand() * 120), z: -s.level, y: 0, n: 1 });
    if (t === 34) { w.cue('seastroke', h.x, .7); w.shake(8); } if (t < b.first) return; const left = w.foes().length;
    if (this.crowd < b.crowds.length) { if (left > (this.crowd > 1 ? 1 : 0) || ++this.calm < (this.crowd ? b.rest : 1)) return; this.calm = 0; for (const [who, x] of b.crowds[this.crowd++]) this.climbs(w, who, x * CELL); return; }
    if (left || ++this.calm < 30) return; if (this.calm === 30) { s.brims(TOP - 420); w.mood = 'hope'; w.quiet = true; w.cue('osink', h.x, .8); w.cue('crelief', h.x, 1, .5); } if (this.calm === b.after && !w.over) { w.over = true; w.say({ k: 'cleared' }); }
  }
  /** One of them comes over the edge, not right where he stands, and not behind the one who lies there. */
  private climbs(w: World, who: Small, x: number) {
    const h = w.hero, g = w.giant!, free = (at: number) => Math.min(Math.abs(at - h.x) - 50, Math.abs(at - g.x) - 74); for (let k = 1; k < 9 && free(x) < 0; k++) { const at = [x - k * 22, x + k * 22].filter(q => q > 119.8 * CELL && q < 148.2 * CELL).sort((a, b) => free(b) - free(a))[0]; if (at !== undefined && free(at) >= 0) x = at; }
    const a = w.drown(x, 0, undefined, who); this.land.stands(a, x, TOP); a.face = h.x > x ? 1 : -1; w.set(a, 'rise'); w.cue('emerge', x); w.say({ k: 'own', what: 'crests', x, z: -this.surge.level, y: 0, n: 1 }); }
  /** Nobody leaves the floor up there while the hatch is shut, and whoever is that big doesn't leave it at all. */
  holds(w: World, a: Actor) { if (a.who === 'giant' || a === w.hero && (this.part === 1 || this.brims >= 0)) { const e = a.who === 'giant' ? 40 : 12; a.x = a.lx = Math.max(119 * CELL + e, Math.min(149 * CELL - e, a.x)); } }
}

export const BELFRY: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 20, line: 262, air: ['#8fb4d8', .12], back: ['#cfe4ff', .5, 'top'], echo: .3, beds: { sea: .5, wind: .4 }, far: [['creak', .4], ['toll', .12], ['wail', .3]],
  lamps: [], pieces: true, art: ['belfry-ruin', 'belfry-nave', 'belfry-shaft', 'belfry-top', 'belfry-wheels', 'causeway-wave', 'claw-sea', 'belfry-thumb', 'belfry-bells'], thumb: { still: 'belfry-thumb', pan: -300, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 6, begins: (w, part, intro) => new Belfry(w, part, intro),
};
