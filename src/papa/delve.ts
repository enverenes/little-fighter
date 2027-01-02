// The mountain that hears. He has fallen through the tower into the hollow under it, and the great iron face has come down with him.
// Rails lead through it, and on them a train that nobody has braked for a hundred years (tram.ts). On the second way the face comes after it. Where the rails end there is a shaft, and in it a floor on four chains, of which only three still hold (plumb.ts).
// Down there it is dark. Only what makes a sound can be seen, and it is heard as well (echoes.ts). Far off somebody strikes iron, and he counts: Sevrin, in his hall, with the great crucible between him and whoever comes in (bowl.ts, smith.ts).
// Everything here goes from the left to the right, and under it from the right to the left. What it all looks like is in lode.ts.
import { Bowl } from './bowl';
import { Echoes, FORGE, type Gong, type Sleeper } from './echoes';
import { CELL } from './land';
import { Level, type Foe, type Site } from './level';
import { LIFT, Plumb } from './plumb';
import { DRAG } from './smith';
import type { Plan } from './stretch';
import { CAR, FACE, Tram, type Line } from './tram';
import type { Script } from './scenes';
import type { Actor, Pad, World } from './world';

const COLS = 324, HIGH = 204, CAVE = 186, STOP = 174, EDGE = 150, FLOOR = 12;
/** The first way, and the second one that ends over the shaft. */
export const FIRST: Line = {
  points: [[22, CAVE], [38, CAVE], [48, 183], [58, 183], [66, 179], [84, 179], [96, 181], [104, 181], [112, 177], [126, STOP], [138, STOP]], gaps: [[104, 112]], stands: 37, pace: 4, end: 'buffers', fork: { lever: 60.4, points: [[66, 179], [74, 184], [90, 186], [100, 181.4], [103, 181]] },
  tubs: [54, 78, 119], blocks: [92], hops: [{ who: 'jailer', x: 70, y: 187 }, { who: 'ladler', x: 127, y: 181 }], rests: [[30, CAVE], [54, 183], [80, 179], [101, 181], [115, 176.2], [130, STOP]],
};
export const SECOND: Line = {
  points: [[156, STOP], [173, STOP], [183, 169], [194, 169], [201, 165], [209, 162], [224, 162], [236, 157], [246, 157], [256, 153], [268, 153], [279, EDGE], [287.5, EDGE]], gaps: [[201, 209]], stands: 171.4, pace: 4.2, end: 'edge',
  tubs: [191, 215, 233, 251, 266], blocks: [197, 226, 243, 261], hops: [{ who: 'jailer', x: 220, y: 170 }, { who: 'jailer', x: 247, y: 165 }], rests: [[160, STOP], [188, 169], [198, 166.8], [212, 162], [230, 159.6], [242, 157], [262, 153], [283, EDGE]], face: { x: 176, from: 185 },
};
const PLACE: Site['boxes'] = [
  [0, COLS, 0, HIGH],
  // where he comes to himself, and the hollow the first way leads through
  [1, 30, CAVE, 199, ' '], [28, 60, 150, 199, ' '], [60, 112, 146, 198, ' '], [112, 134, 142, 192, ' '], [134, 158, STOP, 190, ' '], [67.5, 72.5, 186, 187, '='], [125, 129, 180, 181, '='],
  // where one waits, and somebody has waited before him
  [140, 145, 177, 178, '='], [147, 151, 181, 182, '='],
  // the second way
  [158, 206, 132, 186, ' '], [206, 288, 120, 178, ' '], [280, 288, 0, EDGE], [217.5, 222.5, 169, 170, '='], [245, 249, 164, 165, '='],
  // the shaft
  [288, 320, FLOOR, 172, ' '], [288, 293, 127, 128, '='], [314, 320, 116, 117, '='], [288, 291, 107, 108, '='], [314, 320, 99, 100, '='], [318, 320, FLOOR, 172, '#'],
  // the vein: from the right to the left
  [282, 288, FLOOR, 17, ':'], [262, 282, FLOOR, 22, ' '], [236, 262, 0, 26, ' '], [236, 257, 0, 10], [240, 252, 14, 15, '='], [200, 236, 0, 27, ' '], [230, 236, 0, 14], [206, 230, 0, 8], [213, 230, 17, 18, '='], [186, 206, 0, 22, ' '], [186, 202, 0, FLOOR], [178, 186, FLOOR, 17, ':'],
  // where he counts
  [146, 178, FLOOR, 29, ' '], [148, 153, 14, 15, '='], [171, 176, 14, 15, '='],
].map(b => b.map((q, i) => i < 4 ? Math.round(q as number) : q) as unknown as Site['boxes'][number]);
const ROOMS: Site['rooms'] = [{ x0: 288, x1: 320, y0: 8, y1: 172 }, { x0: 146, x1: 178, y0: 10, y1: 30, low: 206 }, { x0: 178, x1: 288, y0: 2, y1: 40 }, { x0: 0, x1: 288, y0: 118, y1: HIGH }];
/** Where he begins: under the tower, where the second train stands, over the shaft, under it, and before the hall. */
export const BEGINS = [[7, CAVE], [141, STOP], [282, EDGE], [281, FLOOR], [184.6, FLOOR]] as const;
export const HEARTHS = [{ x: 153, y: STOP }, { x: 278.6, y: FLOOR }, { x: 183, y: FLOOR }] as const;
const FOES: readonly Foe[] = [{ who: 'jailer', x: 47, y: 183.3, face: -1 }, { who: 'fisher', x: 57, y: 183, face: -1 }, { who: 'jailer', x: 86, y: 179.4, face: -1 }, { who: 'fisher', x: 88, y: 179.7, face: -1 },
  { who: 'husk', x: 138, y: STOP, face: -1, way: 2 }, { who: 'ladler', x: 143, y: 178, face: -1, way: 1.4 }, { who: 'jailer', x: 185, y: 169, face: -1 }, { who: 'fisher', x: 213, y: 162, face: -1 }, { who: 'fisher', x: 239, y: 157, face: -1 }];
/** What lies hidden: over the upper rails, over where one waits, in the shaft, and on the upper way through the vein. */
export const STARS = [{ x: 86 * CELL, y: 185.5 * CELL + 92 }, { x: 149 * CELL, y: 182 * CELL + 28 }, { x: 289.4 * CELL, y: 108 * CELL + 28 }, { x: 216 * CELL, y: 18 * CELL + 28 }] as const;
const SITE: Site = { left: 0, cols: COLS, high: HIGH, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: -999, gaps: [], pools: [], rings: [{ x: 292 * CELL, y: 156.6 * CELL }], rotten: [], stars: STARS, hearths: HEARTHS, thorns: [], strong: { fisher: 34, jailer: 44, ladler: 34, husk: 60 }, nests: [] };
const LIFE = (who: string) => ({ jailer: 40, ladler: 34, fisher: 34, husk: 58 } as Record<string, number>)[who] ?? 40;
/** Who sleeps down there, and what hangs there. */
export const SLEEPERS: readonly Sleeper[] = [{ who: 'ladler', x: 264.4 * CELL, y: FLOOR * CELL, face: -1 }, { who: 'husk', x: 245 * CELL, y: 10 * CELL, face: 1 }, { who: 'ladler', x: 243 * CELL, y: 15 * CELL, face: 1 }, { who: 'husk', x: 223 * CELL, y: 8 * CELL, face: 1 }, { who: 'husk', x: 213.4 * CELL, y: 8 * CELL, face: 1 }, { who: 'ladler', x: 220 * CELL, y: 18 * CELL, face: 1 }, { who: 'husk', x: 196.4 * CELL, y: FLOOR * CELL, face: 1, roams: 70 }];
export const GONGS: readonly Gong[] = [{ x: 254 * CELL, y: 10 * CELL }, { x: 208.6 * CELL, y: 8 * CELL, roof: { x: 213 * CELL, top: 17 * CELL, at: 8 * CELL } }];
/** His hall: from where to where, its ground, where he stands and works, from where on he has counted the steps. */
export const HALL = { x0: 146 * CELL, x1: 178 * CELL, at: FLOOR * CELL, stands: 153 * CELL, mid: 162 * CELL, feels: 173.4 * CELL, life: 900 } as const;
/** So far under the rails there is nothing any more. */
const DEPTH = 250;

/** He has heard every one of his steps. He strikes once more, lays down what he was making, and turns around. */
const counts = (): Script => {
  const he = (w: World) => w.sevrin!; return {
    len: 214, beats: [{ at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); he(w).face = -1; he(w).move = ''; w.set(he(w), 'forges'); w.set(w.hero, 'lower'); } }, { at: 23, act: w => w.cue('vcount', he(w).x, 1.42) }, { at: 74, act: w => { he(w).move = ''; w.set(he(w), 'knows'); } }, { at: 112, act: w => { he(w).face = 1; } }, { at: 148, act: w => w.set(he(w), 'closes') }, { at: 172, act: w => { w.set(he(w), 'one'); w.set(w.hero, 'idle'); } }],
    done: w => { w.up = true; w.lead = null; w.set(w.hero, 'idle'); he(w).face = 1; w.set(he(w), 'idle'); he(w).wait = 20; },
  };
};

export class Delve extends Level {
  readonly first: Tram; readonly second: Tram; readonly lift: Plumb; readonly echoes: Echoes; readonly bowl: Bowl;
  /** On the rails, in the shaft, in the dark, with him who counts. */ part: 'rails' | 'shaft' | 'dark' | 'counts' = 'rails'; since = 0; protected readonly rock = true; private rest: { x: number; at: number };
  /** How the picture goes with a train: how far its left edge is behind the front. */ private lags = 0; private kind = '';
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land; this.first = new Tram(FIRST, l); this.second = new Tram(SECOND, l); const s = this.slab('lift', LIFT.x - LIFT.w / 2, LIFT.w, part > 2 ? LIFT.to : LIFT.from, LIFT.thick, false); l.slabs.push(s); this.lift = new Plumb(s, l);
    l.bend = (x, feet = 1e9) => feet > 2300 ? this.first.floor(x, feet) ?? this.second.floor(x, feet) : null; this.echoes = new Echoes(l, HALL.mid, 178 * CELL, 288 * CELL, 40 * CELL, GONGS); this.bowl = new Bowl(HALL.mid, HALL.at);
    if (part) this.first.arrived(); if (part > 1) { this.second.arrived(); this.lift.broke[0] = 999; } if (part > 2) this.lift.lies(); this.begins(part); const life = LIFE as (who: Actor['who']) => number; if (!part) this.first.posts(w, life); if (part < 2) this.second.posts(w, life); if (part < 3) this.lift.posts(w, life); if (part < 4) this.echoes.posts(w, SLEEPERS.filter(q => part < 3 || q.x < BEGINS[part][0] * CELL), life);
    this.part = part < 2 ? 'rails' : part < 3 ? 'shaft' : 'dark'; this.rest = { ...l.safe }; l.sees(w, true);
  }
  protected passed(f: { readonly x: number; readonly y: number }, part: number) { return part > 0 && (part > 1 || f.x < BEGINS[part][0] - 2); }
  protected reaches(h: Actor, i: number) { const x = h.x / CELL, y = h.at! / CELL; return i === 1 ? x > 138.6 && y > 100 && y < 179 : i === 2 ? x > 280.6 && y > 130 && y < 151 : i === 3 ? this.lift.s === 'lies' && y < 40 && x < 287.6 && x > 240 : i === 4 && y < 40 && x < 186 && x > 178; }
  sea() { return -999; } wet() { return false; }
  /** What lies under somebody: under the rails, under the floor on its chains, and in the clefts of the vein. */
  protected depth(a: Actor) {
    const x = a.x, y = a.at! + a.y; if (y < 44 * CELL && x < 288 * CELL) return x > 178 * CELL ? 3.4 * CELL : -999; if (x > 288 * CELL) return this.lift.s === 'lies' || a !== this.w.hero && a.y <= 0 ? -999 : Math.min(LIFT.from, this.lift.top) - DEPTH; return (x < 157 * CELL ? this.first : this.second).rail(x) - DEPTH;
  }
  tune(w: World): readonly [string, number, number] { const f = this.second.face.s; return this.part === 'counts' ? [w.smith.grasp || w.scene ? '' : 'march', 1, 0] : this.part === 'dark' ? ['', 1, 2] : this.lift.s === 'falls' ? ['', 1, 0] : f === 'breaks' || f === 'comes' ? ['fight', 1, .6] : this.first.s === 'rolls' || this.second.s === 'rolls' ? ['fight', .7, 1.6] : ['theme', .45, 3]; }
  hum(w: World) { const g = this.riding, v = g ? g.v / 5 : 0, low = w.hero.at! < 44 * CELL; return { wind: low ? 0 : .12 + v * .7, plunge: this.lift.s === 'falls' ? .9 : 0, forge: this.part === 'counts' ? .8 : 0, abyss: low && this.part === 'dark' ? .35 : .12, sea: 0 }; }
  /** The train that is on its way with him. */
  get riding() { return [this.first, this.second].find(q => q.s === 'rolls' && (q.aboard || q.with.has(this.w.hero.id))) ?? null; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const h = w.hero, hit = w.now(h).hit, cuts = (x: number, at: number) => !!hit && this.cuts(h, hit, x, at), l = this.land; this.since++; this.finds(w);
    for (const q of [this.first, this.second]) { q.strikes(w, h, hit, cuts); q.tick(w); } if (this.second.face.s === 'falls' && this.lift.broke[0] < 0 && this.second.face.x > LIFT.x - LIFT.w / 2 - 70) { this.lift.snaps(w, 0); this.lift.lean = -.1; }
    this.lift.strikes(w, h, hit, cuts); this.lift.tick(w, (s, x, top) => this.moves(s, x, top)); this.echoes.strikes(w, h, hit, cuts); this.echoes.tick(w); this.stands(w, h); this.smith(w, h, hit, cuts); this.falls(w); this.looks(w, h);
    if (this.part === 'rails' && h.x > 280 * CELL && h.at! > 100 * CELL && (h.y <= 0 || h.x > 289 * CELL)) this.part = 'shaft'; if (this.part === 'shaft' && this.lift.s === 'lies' && h.at! < 44 * CELL) this.part = 'dark';
  }
  /** Where he comes to himself again after a fall. Never on what goes by itself. */
  private stands(w: World, h: Actor) {
    const l = this.land; if (h.at! < 5 * CELL) { l.safe = { ...this.rest }; return; } if (h.x > 288 * CELL && h.at! + h.y > 20 * CELL && this.lift.s !== 'lies') { if (this.lift.s !== 'hangs') this.rest = { x: LIFT.x - 40, at: this.lift.top }; l.safe = { ...this.rest }; return; }
    const rail = h.at! > 100 * CELL && [this.first, this.second].find((q, i) => (i ? h.x > 158 * CELL : h.x < 136 * CELL && h.x > 24 * CELL) && q.near(h)); if (rail) { if (h.y <= 0) { const p = rail.line.rests.filter(([x]) => x * CELL < h.x + 10).pop(); if (p) this.rest = { x: p[0] * CELL, at: rail.rail(p[0] * CELL) }; } l.safe = { ...this.rest }; return; }
    if (this.fell < 0) this.rest = { ...l.safe }; void w;
  }
  /** With a train the picture goes as fast as the train does, so that whoever walks on it walks, and the mountain goes by. */
  private looks(w: World, h: Actor) {
    const l = this.land, r = this.riding, kind = this.part === 'counts' ? 'hall' : r ? 'ride' : ''; if (kind !== this.kind) { this.kind = kind; if (r) this.lags = r.front - (l.stays ?? w.cam); }
    if (r) { const f = r.line.face && (r.face.s === 'comes' || r.face.s === 'breaks'), want = r.long + (f ? 196 : 130); this.lags += (Math.min(610, want) - this.lags) * .02; l.stays = r.front - this.lags + r.v / .09; } else l.stays = kind === 'hall' ? HALL.x0 : null;
    const low = this.lift.s === 'sinks' ? 40 : this.lift.s === 'falls' ? 70 : r ? 34 : 0; l.lower += Math.sign(low - l.lower) * Math.min(1.2, Math.abs(low - l.lower)); void h;
  }

  /* ---------- those who wait there ---------- */
  mind(w: World, a: Actor) { if (this.first.has(a) || this.second.has(a) || this.lift.has(a)) return true; if (this.echoes.has(a)) return this.peace(w.hero) && /^(walk|stand)$/.test(a.move) && this.echoes.forgets(a) ? this.parts(w, a, { x: a.x, way: 0, saw: 0 }, -1) : this.echoes.mind(w, a); return super.mind(w, a); }

  /* ---------- he who counts ---------- */
  private smith(w: World, h: Actor, hit: ReturnType<World['now']>['hit'], cuts: (x: number, at: number) => boolean) {
    if (!w.sevrin && h.at! < 44 * CELL && h.x < 212 * CELL) { const a = w.sevrin = w.spawn('sevrin', HALL.stands, 0, -1, HALL.life); this.land.stands(a, HALL.stands, HALL.at); w.set(a, 'idle'); w.phase = 1; w.up = false; w.smith.grasp = null; }
    const a = w.sevrin; this.bowl.strikes(w, h, hit, cuts); this.bowl.tick(w, !!w.smith.grasp); if (!a) return;
    if (this.part !== 'counts') { if (this.echoes.next === FORGE.beat - 1 || !this.echoes.next) { a.move = ''; w.set(a, 'forges'); } if (h.x < HALL.feels && h.at! < 20 * CELL && h.y <= 0 && h.hp > 0) { this.part = 'counts'; this.since = 0; w.locked = true; this.echoes.still = true; h.hp = Math.max(h.hp, Math.ceil(h.max * .8)); for (const q of w.actors) if (q !== h && q !== a) q.gone = true; w.play(counts()); } return; }
    const g = w.smith.grasp; if (g && g.t === DRAG.come + 1) this.land.safe = { x: h.x, at: HALL.at };
  }
  /** Nobody gets out of a room in which it isn't over yet. */
  holds(w: World, a: Actor) { if (this.part === 'counts' && (a === w.hero && !w.over || a === w.sevrin)) a.x = a.lx = Math.max(HALL.x0 + 26, Math.min(HALL.x1 - 30, a.x)); }
  keys(w: World, p: Pad): Pad { return super.keys(w, p); }
}
export { CAR, FACE };

export const DELVE: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 0, line: 262, air: ['#4a5160', .1], back: ['#9fb0c4', .3, 'top'], echo: .34, beds: { wind: .15 }, far: [['gchain', .4], ['creak', .6], ['mdrip', .7]],
  lamps: [], pieces: true, art: ['delve-far', 'delve-tunnel', 'delve-shaft', 'delve-vein', 'delve-forge', 'delve-thumb', 'delve-fall', 'delve-ore', 'delve-bowl'], thumb: { still: 'delve-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 5, begins: (w, part, intro) => new Delve(w, part, intro),
};
