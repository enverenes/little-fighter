// The village, his own. The sea has come up to it, and he comes out of the sea: over what is left of the jetty, up the wall of the harbour, through the burnt houses or over them, and at the top of the hill stands what is left of his.
// One thing after the other is new, and nobody says a word about it: a leap, a load that swings, a net full of barrels on one rope, a chimney that only just stands. What it looks like is in eaves.ts.
import { CELL } from './land';
import { Level, type Foe, type Load, type Site } from './level';
import { hisHouse, overHer } from './scenes';
import type { Plan } from './stretch';
import { Surf } from './surf';
import type { Actor, World } from './world';

const LEFT = -24, COLS = 232;
const PLACE: Site['boxes'] = [
  // shallow water, the beach, and planks on posts, as far as there still are any
  [LEFT, -4, 0, 2], [-4, 9, 0, 5], [9, 14, 4, 5, '='], [17, 24, 4, 5, '='], [31, 36, 4, 5, '='], [31, 35, 8, 9, '='],
  // the wall of the harbour and the street on it, as far as the square, where it has fallen into the sea
  [46, 106, 0, 10], [104, 106, 8, 10, ' '], [49, 51, 11, 12, '='],
  // the first house: through it, or from its beams on to its roof, and from there on to the arm of the crane
  [54, 56, 14, 23], [67, 69, 14, 20], [60, 62, 11, 12, '='], [56, 67, 14, 15, '='], [51, 54, 15, 16, '='], [56, 61, 18, 19, '='], [61, 69, 22, 23, '='], [72, 82, 22, 23, '='],
  // the second one is whole but for its roof; a dark passage leads through it
  [84, 94, 10, 27], [84, 94, 10, 14, ':'],
  // under the square a piece of a floor sticks out of the wall, over the water
  [108, 111, 4, 5, '='],
  // the other side, and there the one door that still stands
  [121, 168, 0, 10], [121, 123, 8, 10, ' '],
  // the tall house: its wall is shut, and the only way is up through all of its floors
  [150, 152, 14, 33], [166, 168, 10, 29], [153, 159, 13, 14, '='], [160, 166, 17, 18, '='], [152, 157, 24, 25, '='], [159, 166, 28, 29, '='],
  // the hill
  [186, COLS, 0, 24],
];
const ROOMS: Site['rooms'] = [{ x0: LEFT, x1: COLS, y0: -9, y1: 60 }];
/** Where he begins: in the water, on the wall of the harbour, before the square, behind it, and on the hill. In fields. */
export const BEGINS = [[-14.5, 2], [47.5, 10], [95.5, 10], [125, 10], [188.4, 24]] as const;
const FOES: readonly Foe[] = [
  { who: 'fisher', x: 4, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 21, y: 5, face: -1, way: 2 }, { who: 'fisher', x: 65, y: 10, face: -1, way: 2 }, { who: 'hound', x: 69, y: 10, face: -1, way: 2 }, { who: 'fisher', x: 77.5, y: 10, face: -1, way: 1 }, { who: 'bearer', x: 80, y: 10, face: -1, way: 1 }, { who: 'whaler', x: 78, y: 23, face: -1, way: 1 },
  { who: 'fisher', x: 98.5, y: 10, face: -1, way: 2 }, { who: 'jailer', x: 101, y: 10, face: -1, way: 1 },
  { who: 'jailer', x: 161, y: 10, face: -1, way: 2 }, { who: 'fisher', x: 163, y: 18, face: -1, way: 1.5 }, { who: 'whaler', x: 163.5, y: 29, face: -1, way: 1 },
  { who: 'fisher', x: 196, y: 24, face: -1, way: 2 }, { who: 'hound', x: 200, y: 24, face: -1, way: 3 }, { who: 'bearer', x: 204, y: 24, face: -1, way: 1 },
];
export const SEA = 54;
/** From here to there stands water, in fields. */
export const GAPS = [[LEFT, -4], [9, 46], [106, 121], [168, 186]] as const;
const rope = { h: 12, far: 22, most: 40, slow: 92, leapt: .55, struck: 1.1, cues: ['qrope', 'wood'] } as const;
/** What still hangs from the cranes: over the harbour, and two over the inlet before the hill. */
export const LOADS: readonly Load[] = [{ ...rope, x: 40.5 * CELL, w: 64, top: 8 * CELL }, { ...rope, x: 173 * CELL, w: 60, top: 27 * CELL }, { ...rope, x: 180.4 * CELL, w: 60, top: 26 * CELL, slow: 104 }];
/** The fires of the village: on the quay, and before the last house. */
export const HEARTHS = [{ x: 50, y: 10 }, { x: 127.5, y: 10 }] as const;
export const ROTTEN = [[26, 29, 5], [155, 158, 21]] as const;
export const STARS = [{ x: 109.6 * CELL, y: 5 * CELL }, { x: 57.4 * CELL, y: 19 * CELL }] as const;
/** The net full of barrels over the street: where it hangs, how wide it is, how high its lower end and its rope's knot on the arm of the crane are, how high it lies when it is down, how far to either side it strikes, and how fast it falls. */
export const CARGO = { x: 79.4 * CELL, w: 58, low: 16.6 * CELL, knot: 23 * CELL, ground: 10 * CELL, lies: 34, wide: 40, g: .42, dmg: 70 } as const;
/** The chimney at the edge of the square: where it stands, how wide and how tall it is, how often it has to be struck, how long it takes to fall, and how thick it is as it lies there. */
export const STACK = { x: 102 * CELL, w: 40, foot: 10 * CELL, tall: 18.6 * CELL, takes: 3, falls: 74 } as const;
/** The one who only wants to go home: where he comes out of the sea, where his door is, and where he kneels down before it. From where on he can be seen, how fast he goes, and how long after that the light leaves him. */
export const DOOR = { from: 124.4 * CELL, x: 140 * CELL, at: 138.75 * CELL, sees: 110 * CELL, pace: .74, light: 268 } as const;
/** His own house, her shawl, and where he lays the stones over it. */
export const HIS = { house: 211 * CELL, shawl: 210 * CELL, grave: 219 * CELL, top: 24 * CELL } as const;
/** An iron ring under the arm of the crane on the tall house, and that arm: up there leans what he had in his boat. Long before he can get there he goes past under it. */
export const RINGS = [{ x: 165.4 * CELL, y: 36.5 * CELL, from: 37.6 * CELL, dir: 1 }] as const, ARM = { x: 161.6 * CELL, w: 10.6 * CELL, top: 36.5 * CELL } as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 64, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: SEA, gaps: GAPS, pools: [], rings: RINGS, trove: [{ what: 'anchor', x: 168.4, y: 36.5 }], rotten: ROTTEN, stars: STARS, hearths: HEARTHS, loads: LOADS,
  nests: [{ x: 177, y: 34, face: -1, lo: 24, hi: 41, x0: 169.4, x1: 184.6 }], thorns: [{ x: 206 * CELL, y: 24 * CELL, w: 66, h: 26, way: 0 }] };

export class Roofs extends Level {
  /** The net full of barrels: ticks since its rope has gone, how high it is, how fast it falls, and ticks since it is down. */
  readonly cargo = { cut: -1, y: CARGO.low as number, v: 0, down: -1 };
  /** The chimney: how often it has been struck, ticks since the last time, ticks since it falls, and whether it lies there. */
  readonly stack = { n: 0, hit: 99, t: -1, down: false };
  /** The one who goes home. */ readonly home: { a: Actor | null; part: 'sea' | 'goes' | 'home' | 'over'; t: number } = { a: null, part: 'sea', t: 0 };
  /** The hill is quiet. */ private rest = false; /** It has spoken to him. */ private spoke = false;

  constructor(w: World, part: number, intro: boolean) {
    super(w, SITE); const l = this.land; l.slabs.push(this.slab('cargo', CARGO.x - CARGO.w / 2, CARGO.w, CARGO.ground + CARGO.lies, CARGO.lies, true), this.slab('stack', STACK.x, STACK.w, STACK.foot + STACK.tall, STACK.tall, false), this.slab('bridge', STACK.x + STACK.w, STACK.tall, STACK.foot, 36, true), { ...this.slab('arm', ARM.x, ARM.w, ARM.top, 8, true), bare: true });
    l.slab('cargo')!.on = l.slab('bridge')!.on = false; if (part > 2 || w.back) this.lies(); if (part > 1 || w.back) this.dropped(); this.begins(part); this.furnish(w); if (part > 2 || w.back) this.home.part = 'over'; if (intro && !part) w.surf = new Surf(w, { sword: -10 * CELL, z: -2 * CELL, others: [['cairn1', -21.4 * CELL, -2 * CELL], ['cairn2', -18 * CELL, -2 * CELL], ['cairn3', -6 * CELL, -2 * CELL]] });
  }
  private furnish(w: World) {
    const y = w.yard!, top = -HIS.top, fought = (q: World) => !this.rest || !!q.scene; y.put({ name: 'shoe', pic: 'shoe', x: 7 * CELL, z: -5 * CELL, still: true, stays: true }); if (w.back) { this.rest = y.edge = this.spoke = true; y.put({ name: 'grave', pic: 'mound2', x: HIS.grave, z: top, still: true, stays: true }); return; }
    y.put({ name: 'shawl', pic: 'shawl', x: HIS.shawl, z: top, near: 30, waits: fought, done: q => { y.bag.add('shawl'); q.mood = 'cold'; q.cue('cloth', q.hero.x); y.later(24, r => r.say({ k: 'seen', pic: 'raid' })); y.later(60, r => r.voice('wife_in', true)); } }); // it still sounds like her
    y.put({ name: 'grave', pic: 'stones', then: 'mound2', x: HIS.grave, z: top, how: 'hold', pose: 'dig', need: 210, near: 44, stays: true, waits: q => fought(q) || !y.bag.has('shawl'),
      each: (q, me, n) => { me.pic = me.part > .66 ? 'mound1' : me.part > .3 ? 'mound' : 'stones'; if (n % 3 === 2) q.cue('gdrag', me.x, 1.2); if (n % 6 === 3) q.cue('effort', q.hero.x); }, done: q => { y.bag.add('grave'); y.edge = true; q.cue('cloth', q.hero.x); q.play(overHer(HIS.grave)); } });
  }
  tune(w: World): readonly [string, number, number] { const b = w.yard!.bag; return b.has('shawl') && !b.has('grave') ? ['years', .8, 2] : this.rest || w.surf && !w.surf.taken ? ['', 1, 3] : ['theme', this.stack.t >= 0 ? .4 : .8, 3]; }
  hum(w: World) { const y = (w.hero.at ?? 0) + w.hero.y, x = w.hero.x / CELL; return { hearth: this.hearths.hum(w), sea: Math.max(.12, .6 - y / 900), wind: Math.min(.8, .2 + y / 900), blaze: x > 48 && x < 100 || x > 146 && x < 170 ? .3 : 0 }; }

  mind(w: World, a: Actor) { if (a !== this.home.a) return super.mind(w, a); this.walksHome(w, a); return true; }
  protected goes(w: World) {
    const l = this.land; this.swings(w); this.birds.tick(w); this.rots(w); this.hangs(w); this.stands(w); if (this.fell < 0) this.thorns.tick(w, l); this.falls(w); this.finds(w); this.homing(w); this.hill(w);
    if (!this.spoke && this.stack.down && this.far < 4 && w.hero.x > 111 * CELL && w.hero.x < 120 * CELL && w.hero.y <= 0) { this.spoke = true; w.voice('demon_more', true); }
  }

  /* ---------- the net full of barrels ---------- */
  /** One blow at its knot, or at the net itself, and it comes down on whoever stands under it. */
  private hangs(w: World) {
    const q = this.cargo, h = w.hero, hit = w.now(h).hit; if (q.down >= 0) { q.down++; return; }
    if (q.cut < 0) { if (hit && !h.freeze && this.t - this.struckAt > 12 && (this.cuts(h, hit, CARGO.x, CARGO.knot) || this.cuts(h, hit, CARGO.x, CARGO.low))) { this.struckAt = this.t; q.cut = 0; w.cue('qrope', CARGO.x, 1.2); w.cue('chainsnap', CARGO.x, 1.3, .6); w.shake(3); w.say({ k: 'own', what: 'knot', x: CARGO.x, z: -CARGO.knot, y: 0, n: 0 }); } return; }
    if (++q.cut < 6) return; q.v += CARGO.g; q.y -= q.v; if (q.y > CARGO.ground) return; this.dropped(); w.cue('wood', CARGO.x, .7); w.cue('pcrash', CARGO.x, .8); w.cue('heavy', CARGO.x, .8); w.shake(12); w.kick(0, 0, 3); w.say({ k: 'own', what: 'bursts', x: CARGO.x, z: -CARGO.ground, y: 0, n: 0 });
    for (const a of w.actors) if (a.hp > 0 && !a.gone && a.at === CARGO.ground && a.y < 40 && Math.abs(a.x - CARGO.x) < CARGO.wide) w.hurt(a, { dmg: a === h ? 24 : CARGO.dmg, from: 0, to: 0, depth: 0, push: 3, up: 3, stop: 10, shake: 8, breaks: true }, h, a.x < CARGO.x ? -1 : 1);
  }
  private dropped() { const q = this.cargo; q.cut = Math.max(q.cut, 0); q.y = CARGO.ground; q.down = 0; this.land.slab('cargo')!.on = true; }

  /* ---------- the chimney ---------- */
  /** How far it leans out of its line, as a part of a quarter turn: a little with every blow, and then all at once. */
  lean() { const s = this.stack; if (s.down) return 1; if (s.t < 0) return s.n * .008 + (s.hit < 26 ? Math.sin(s.hit * .8) * .006 * (1 - s.hit / 26) : 0); return Math.min(1, STACK.takes * .008 + (s.t / STACK.falls) ** 2.6); }
  private stands(w: World) {
    const s = this.stack, h = w.hero, hit = w.now(h).hit, x = STACK.x + STACK.w / 2; s.hit++; if (s.down) return;
    if (s.t < 0) {
      if (!hit || h.freeze || this.t - this.struckAt < 12 || h.at !== STACK.foot || h.y > 30 || !this.cuts(h, hit, x + (h.x < x ? -8 : 8), STACK.foot + 10)) return; this.struckAt = this.t; s.n++; s.hit = 0; w.cue('wstone', x, 1.1 - s.n * .1); w.cue('dclang', x, 1.4, .4); w.shake(3 + s.n); w.say({ k: 'own', what: 'brick', x: x - h.face * 14, z: -STACK.foot, y: 22, n: s.n });
      if (s.n >= STACK.takes) { s.t = 0; w.cue('rbreak', x, .7); w.cue('gheave', x, .7); } return;
    }
    s.t++; if (s.t === 8) this.land.slab('stack')!.on = false; if (s.t % 9 === 4) w.shake(2 + s.t / 20); if (s.t < STACK.falls) return; this.lies(); const end = x + STACK.tall; w.cue('gfall', end, .8); w.cue('wstone', end, .6); w.cue('heavy', x, .6); w.cue('rbreak', end, .6); w.shake(16); w.kick(0, 0, 5); w.say({ k: 'own', what: 'lies', x, z: -STACK.foot, y: 0, n: 0 });
    for (const a of w.actors) if (a.hp > 0 && a.at! + a.y < STACK.foot + 40 && a.x > x + 24 && a.x < end + 20) w.hurt(a, { dmg: a === h ? 30 : 90, from: 0, to: 0, depth: 0, push: 3, up: 2, stop: 10, shake: 8, breaks: true }, h, 1);
  }
  private lies() { const s = this.stack, l = this.land; s.n = STACK.takes; s.down = true; l.slab('stack')!.on = false; l.slab('bridge')!.on = true; }

  /* ---------- the one who goes home ---------- */
  /** He comes up out of the sea on the other side and wants nothing from anybody. When his hand is on what is left of his door the sea runs off him, and he is a man. Whoever strikes him down sees what he always sees. */
  private homing(w: World) {
    const q = this.home, h = w.hero, a = q.a; if (a?.move === 'homes' && a.step === w.def(a).steps.length - 1) a.t = 0;
    if (q.part === 'sea') { if (h.x > DOOR.sees && h.at! < 14 * CELL) { const n = q.a = w.person('fisher', DOOR.from, 0, 1, 22); n.meek = true; w.actors.push(n); this.land.stands(n, DOOR.from, 10 * CELL); w.set(n, 'rise'); q.part = 'goes'; w.cue('seaplunge', DOOR.from, 1.2, .5); } return; }
    if (q.part === 'goes' && (a!.hp <= 0 || a!.gone)) { q.part = 'over'; w.say({ k: 'homed', is: false }); return; }
    if (q.part === 'home' && ++q.t === DOOR.light) { q.part = 'over'; w.say({ k: 'leaves', x: a!.x + 6, z: a!.z, n: 1 }); w.cue('chime', a!.x, .8, .4); }
  }
  private walksHome(w: World, a: Actor) {
    const q = this.home; if (q.part !== 'goes' || a.move !== 'walk') return; const d = DOOR.at - a.x; a.face = d >= 0 ? 1 : -1; if (Math.abs(d) > DOOR.pace) { a.x += Math.sign(d) * DOOR.pace; return; }
    a.x = DOOR.at; a.face = 1; q.part = 'home'; w.set(a, 'homes'); w.say({ k: 'homed', is: true });
  }

  /* ---------- on the hill ---------- */
  /** The last of them has fallen before what is left of his house. It is quiet. */
  private hill(w: World) {
    const h = w.hero; if (this.rest || this.far < 4 || h.y > 0 || h.hp <= 0 || w.great || w.foes().some(a => a.at! >= HIS.top - 4 && a.x > 186 * CELL)) return; this.rest = true; w.quiet = true; w.play(hisHouse());
  }
}

export const ROOFS: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 0, line: 262, air: ['#c4624a', .12], back: ['#ffb070', .5, 'ground'], echo: .12, beds: { sea: .5, wind: .4 }, far: [['creak', .7], ['wail', .5], ['thunder', .4]],
  lamps: [], pieces: true, art: ['roofs-far', 'roofs-mid', 'roofs-row1', 'roofs-row2', 'roofs-row3', 'roofs-row4', 'roofs-in1', 'roofs-in2', 'roofs-thumb'], thumb: { still: 'roofs-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 5, begins: (w, part, intro) => new Roofs(w, part, intro),
};
