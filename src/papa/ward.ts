// The prison, from inside. He has lived here for three years and has never seen more of it than one wall. It is a well with cells all around, and through all of it runs one chain on which everything hangs: the doors, the cages, the stones that keep them moving.
// He comes in through the gate, and it falls shut. Up through the block, whose doors only open for whoever lets himself be seen; on the roofs of the cages up through the well; along the highest gallery, with somebody behind the wall who walks as fast as he does; through the floor, past his own cell; down again; and in the yard one waits who carries another one on his back.
// What it looks like is in irons.ts. The chain is in cages.ts, the doors are in keys.ts, what comes through the walls is in ball.ts.
import { Ball, type Blow } from './ball';
import { CAGE, Round } from './cages';
import { DOOR, hangs, Locks, type Door } from './keys';
import { CELL, type Slab } from './land';
import { Level, type Foe, type Site } from './level';
import { hisChain } from './scenes';
import type { Plan } from './stretch';
import type { Actor, Pad, World } from './world';

const LEFT = -12, COLS = 156, HALL = 6, TOP = 58, ROW = 40, YARD = 8;
/** Where the well is, and how high the water stands in it. */
export const WELL = { x0: 79, x1: 115, sea: 4 * CELL } as const;
/** The way of the chain, in fields: up, over, up, back, up, over, and down into the water. */
export const WAY = [[82, 2.6], [82, 24], [98, 24], [98, 42], [82, 42], [82, TOP], [112, TOP], [112, 2.6]] as const;
const PLACE: Site['boxes'] = [
  [LEFT, COLS, 0, 72],
  // the hall behind the gate, and the place from which one can see who comes in
  [LEFT, 44, HALL, 17, ' '], [23, 25, 12, 17], [-7, -5, 13, 17], [30, 36, 11, 12, '='],
  // the block: three storeys, and planks from one to the next
  [44, 78, HALL, 12, ' '], [44, 78, 13, 19, ' '], [44, 78, 20, 26, ' '], [74, 78, 7, 8, '='], [70, 75, 12, 13, '='], [44, 48, 14, 15, '='], [47, 52, 19, 20, '='],
  // the well, and what sticks out into it
  [78, 115, 0, 68, ' '], [78, 80, 0, 20], [78, 80, 26, 68], [89, 91, 25, 28], [101, 106, 28, 30], [106, 109, 28, 30, '='], [88, 92, 43, 46], [84, 88, 45, 46, '='], [92, 94, 59, 62], [105, 107, 59, 61],
  // the highest gallery, the shaft into which its floor falls, and the row with his cell
  [115, 152, TOP, 67, ' '], [143, 148, 49, TOP, ' '], [115, 152, ROW, 50, ' '], [115, 117, 47, 50],
  // the yard, and the way out of it
  [115, 118, YARD, 13, ' '], [118, 150, YARD, 30, ' '], [150, COLS, YARD, 14, ' '],
];
const ROOMS: Site['rooms'] = [{ x0: 118, x1: 150, y0: 7, y1: 33, low: 198 }, { x0: 115, x1: 154, y0: 36, y1: 72 }, { x0: LEFT, x1: 118, y0: -1, y1: 34 }, { x0: LEFT, x1: 118, y0: -1, y1: 72 }];
/** Where he begins: behind the gate, in the block, at the well, up on the gallery, in the row of cells, and before the yard. In fields. */
export const BEGINS = [[-3, HALL], [46, HALL], [76.6, 20], [116.6, TOP], [146, ROW], [116.4, YARD]] as const;
export const HEARTHS = [{ x: 48.6, y: HALL }, { x: 130.6, y: ROW }] as const;
const FOES: readonly Foe[] = [
  { who: 'jailer', x: 31.4, y: 12, face: -1 }, { who: 'jailer', x: 70.4, y: HALL, face: -1 }, { who: 'jailer', x: 48.6, y: 13, face: 1 }, { who: 'jailer', x: 74.6, y: 20, face: -1 },
  { who: 'jailer', x: 39, y: HALL, face: -1, way: 2 }, { who: 'wretch', x: 60.6, y: HALL, face: -1, way: 1 }, { who: 'warden', x: 58.6, y: 13, face: 1, way: 2 }, { who: 'jailer', x: 63, y: 20, face: -1, way: 2 }, { who: 'wretch', x: 60, y: 20, face: -1 },
  { who: 'warden', x: 104, y: 30, face: -1, way: 1 }, { who: 'jailer', x: 86.6, y: 46, face: 1 }, { who: 'jailer', x: 107.4, y: 30, face: -1, way: 1 },
];
/** Who has the keys to which chain: the numbers of those above. */
const KEEPERS = [0, 1, 2, 3] as const;
/** The doors. */
export const DOORS: readonly Door[] = ([[24, HALL, 6, false, 0], [56, HALL, 6, false, 1], [66, HALL, 6, true, 1], [64, 13, 6, false, 2], [54, 13, 6, true, 2], [57, 20, 6, false, 3], [69, 20, 6, true, 3]] as const).map(([x, y, h, up, chain]) => ({ x: x * CELL, at: y * CELL, h: h * CELL, up, chain }));
/** Doors of cells in the wall, out of which somebody comes when keys are lifted. */
export const CELLS = [[1.7, HALL], [17.9, HALL], [53.7, HALL], [69.9, HALL], [58.7, 13], [74.9, 13], [54, 20], [70.2, 20]].map(([x, y]) => [x * CELL, y * CELL] as const);
/** Where the iron comes through: once where the cages go, and then before him all along the gallery, and at last through the floor. */
export const BLOWS: readonly Blow[] = [{ x: 99 * CELL, at: TOP * CELL, lead: 56, tears: true }, { x: 125.4 * CELL, at: TOP * CELL, lead: 178 }, { x: 131 * CELL, at: TOP * CELL, lead: 128 }, { x: 137.4 * CELL, at: TOP * CELL, lead: 122 }, { x: 145.4 * CELL, at: TOP * CELL, lead: 66, breaks: true }];
export const FLOOR = { x: 143 * CELL, w: 5 * CELL, top: TOP * CELL, h: 8 * CELL } as const;
/** The stone at the end of the row that holds two gates down, the one beside it and the one of the yard: where the rope is that he cuts. */
export const WEIGHT = { x: 119.6 * CELL, y: ROW * CELL + 34, falls: 26 } as const;
/** The gate behind him, the two on the way of the cages that the stone holds down, and the two of the yard. */
export const GATES = { row: { x: 115.5 * CELL, at: ROW * CELL, h: 7 * CELL }, first: { x: -6 * CELL, at: HALL * CELL, h: 7 * CELL }, foot: { x: 115.5 * CELL, at: YARD * CELL, h: 5 * CELL }, into: { x: 117.4 * CELL, at: YARD * CELL, h: 5 * CELL }, out: { x: 150.6 * CELL, at: YARD * CELL, h: 6 * CELL } } as const;
/** The yard: from where to where it goes, where the one with the ball kneels, and from where on he hears him. */
export const COURT = { from: 118 * CELL, to: 150 * CELL, at: YARD * CELL, sits: 141 * CELL, hears: 126 * CELL } as const;
export const STARS = [{ x: 9.4 * CELL, y: 15 * CELL }, { x: 108.4 * CELL, y: 31.4 * CELL }, { x: 150.4 * CELL, y: TOP * CELL + 30 }] as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 72, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: WELL.sea, gaps: [[WELL.x0, WELL.x1]], pools: [], rings: [], rotten: [], stars: STARS, hearths: HEARTHS, thorns: [], strong: { warden: 62, jailer: 44, wretch: 20 },
  nests: [{ x: 95, y: 50, face: -1, lo: 44, hi: 57, x0: 82, x1: 112 }, { x: 105, y: 20, face: 1, lo: 10, hi: 27, x0: 90, x1: 113 }] };
const partOf = (x: number, y: number) => x >= 115 ? y >= 52 ? 3 : y >= 36 ? 4 : 5 : x >= 79 ? 2 : x >= 44 ? 1 : 0;

export class Ward extends Level {
  readonly round: Round; readonly locks: Locks; readonly ball: Ball;
  /** The gates of the hall and of the yard: how far each of them is down. */ readonly shut = { first: 0, row: 1, foot: 1, into: 0, out: 1 }; /** Ticks since he has cut the stone loose, -1: it still hangs. */ cut = -1; /** Ticks since the floor of the gallery has gone. */ broke = -1;
  part: 'way' | 'yard' | 'over' = 'way'; private came: number[] = []; /** How fast the cage goes sideways from which he has leapt: that much of it he still has in the air. */ private takes = 0;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land, slab = (...q: Parameters<Ward['slab']>) => { const s = this.slab(...q); l.slabs.push(s); return s; };
    this.round = new Round(WAY, i => l.slab('cage' + i)!); for (let i = 0; i < this.round.count; i++) slab('cage' + i, -999, CAGE.w, -999, CAGE.roof, true); this.round.run = 40; this.round.tick((s, x, top) => { s.x = x; s.top = top; });
    this.locks = new Locks(w, DOORS, KEEPERS.length, i => l.slab('door' + i)!); DOORS.forEach((d, i) => { const s = slab('door' + i, d.x - DOOR.thick / 2, DOOR.thick, d.at + d.h, d.h, false); s.bare = true; hangs(s, d.h, d.up ? 1 : 0); });
    for (const k of ['first', 'row', 'foot', 'into', 'out'] as const) { const g = GATES[k]; const s = slab(k, g.x - DOOR.thick / 2, DOOR.thick, g.at + g.h, g.h, false); s.bare = true; hangs(s, g.h, 1 - this.shut[k]); }
    slab('floor', FLOOR.x, FLOOR.w, FLOOR.top, FLOOR.h, false).bare = true; this.ball = new Ball(w, BLOWS, b => partOf(b.x / CELL, b.at / CELL) < part); if (part > 3) { this.broke = 999; l.slab('floor')!.on = false; } if (part) { this.shut.first = 1; hangs(l.slab('first')!, GATES.first.h, 0); } if (part > 4) { this.cut = 999; for (const k of ['row', 'foot'] as const) { this.shut[k] = 0; hangs(l.slab(k)!, GATES[k].h, 1); } }
    this.begins(part); for (const [i] of this.locks.chains.entries()) if (!this.locks.chains[i].keeper) { this.locks.frees(i); DOORS.forEach((d, k) => { if (d.chain === i) { this.locks.open[k] = 1; hangs(l.slab('door' + k)!, d.h, 1); } }); }
    w.hero.face = part === 4 ? -1 : 1; if (part > 4) this.kneels(w); l.sees(w, true);
  }
  protected waits(a: Actor, f: Foe) { super.waits(a, f); const i = KEEPERS.findIndex(k => FOES[k] === f); if (i >= 0) this.locks.chains[i].keeper = a; }
  protected passed(f: { readonly x: number; readonly y: number }, part: number) { return partOf(f.x, f.y) < part; }
  protected reaches(h: Actor, i: number) { const x = h.x / CELL, y = h.at! / CELL; return partOf(x, y) === i && (i === 1 ? y === HALL && x > 45 : i === 3 ? y === TOP && x > 115.4 : i === 4 ? y === ROW : i === 5 ? y === YARD && x > 115.4 : false) || i === 2 && y === 20 && x > 75.6 && x < 79; }
  tune(w: World): readonly [string, number, number] { const y = w.yoke; return this.part === 'yard' && y ? [y.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.ball.on > 0 ? ['fight', .9, 0] : ['theme', .6, 3]; }
  hum(w: World) { const h = w.hero, x = h.x / CELL, y = (h.at! + h.y) / CELL, well = x > 76 && x < 118 ? 1 : .3; return { gaol: 1, wind: .1 + well * .24, drag: well * .3, sea: Math.max(0, well * (.5 - y / 60)), hush: y > 38 && y < 48 && x > 115 ? .6 : 0 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const l = this.land; const on = l.on(w.hero); this.round.tick((s, x, top) => { if (s === on) this.takes = Math.max(-2, Math.min(2, x - s.x)); this.rides(s, x, top); }); this.floats(w, !!on?.id.startsWith('cage')); this.locks.tick(w, l); this.gates(w);
    this.ball.tick(w, (b) => { if (b.tears) this.tears(w, b); if (b.breaks) this.breaks(w); }); if (this.broke >= 0) this.broke++;
    this.birds.tick(w); this.falls(w); this.finds(w); this.yard(w);
  }
  /** Whoever rides on a cage and comes against a stone stays where he is, and the cage goes on without him. */
  private rides(s: Slab, x: number, top: number) { const h = this.w.hero, was = h.x; this.moves(s, x, top); if (h.x !== was && this.land.blocked(h.x, h.at! + h.y)) h.x = h.lx = was; }
  /** Whoever leaps off a cage goes on with it as long as he is in the air: he comes down on the same roof again. */
  private floats(w: World, on: boolean) { const h = w.hero; if (on || !this.takes) return; if (h.y <= 0 || h.grip || h.hook || this.fell >= 0) { this.takes = 0; return; } if (!this.land.blocked(h.x + this.takes, h.at! + h.y)) h.x += this.takes; }
  private tears(w: World, b: Blow) { for (let i = 0; i < this.round.count; i++) { const p = this.round.cage(i); if (Math.abs(p.y - b.at) < 6 && p.x > b.x - 36 && p.x < b.x + 230 && this.land.on(w.hero) !== this.round.slab(i) && Math.abs(p.x - w.hero.x) > 60 && this.round.tears(i)) { w.cue('chainsnap', p.x, .8); w.say({ k: 'own', what: 'torn', x: p.x, z: -p.y, y: 0, n: i }); } } }
  /** The iron takes the floor along, and whoever stands on it. */
  private breaks(w: World) { this.broke = 0; this.land.slab('floor')!.on = false; w.cue('pcrash', FLOOR.x, .6); w.cue('ground', FLOOR.x, .5); w.shake(14); w.say({ k: 'own', what: 'floor', x: FLOOR.x + FLOOR.w / 2, z: -FLOOR.top, y: 0, n: 1 }); }
  /** Three gates: the first falls behind him, the second when he stands in the yard, and the third goes up when nobody is left there. */
  private gates(w: World) {
    const h = w.hero, hit = w.now(h).hit; if (this.cut >= 0) { if (++this.cut === WEIGHT.falls) { w.cue('pcrash', WEIGHT.x, .7); w.cue('gchain', GATES.row.x, .7); w.shake(8); w.say({ k: 'own', what: 'weight', x: WEIGHT.x, z: -ROW * CELL, y: 0, n: 1 }); } } else if (hit && !h.freeze && this.cuts(h, hit, WEIGHT.x, WEIGHT.y)) { this.cut = 0; w.cue('snap', WEIGHT.x); w.cue('chainsnap', WEIGHT.x, .9); w.shake(3); w.say({ k: 'own', what: 'loose', x: WEIGHT.x, z: -WEIGHT.y, y: 0, n: 1 }); }
    const want = { first: h.x > GATES.first.x + 40 ? 1 : this.shut.first ? 1 : 0, row: this.cut < WEIGHT.falls ? 1 : 0, foot: this.cut < WEIGHT.falls ? 1 : 0, into: this.part === 'yard' ? 1 : 0, out: this.part === 'over' ? 0 : 1 };
    for (const k of ['first', 'row', 'foot', 'into', 'out'] as const) { const g = GATES[k], was = this.shut[k]; if (was === want[k]) continue; const now = Math.max(0, Math.min(1, was + Math.sign(want[k] - was) * DOOR.gate / g.h)); this.shut[k] = now; hangs(this.land.slab(k)!, g.h, 1 - now); if (now === 1) { w.cue('pcrash', g.x, 1.1, .8); w.cue('dclang', g.x, .6); w.shake(9); w.say({ k: 'own', what: 'shuts', x: g.x, z: -g.at, y: 0, n: 90 }); } else if (was === 0 || was === 1) w.cue('gchain', g.x, .8); }
  }

  /* ---------- those who wait there ---------- */
  protected near(a: Actor, h: Actor) { return Math.abs(a.at! - h.at!) > 4 || !this.locks.shut(a.x, h.x, a.at!); }
  mind(w: World, a: Actor) { return this.locks.minds(w, a) || this.locks.chain(a) < 0 && super.mind(w, a); }
  /** Keys are lifted: his chain turns, and out of the cells near him comes whoever still can. */
  keyed(w: World, a: Actor) {
    const i = this.locks.chain(a); if (i >= 0) this.locks.turns(w, i); const h = w.hero, most = 3, there = w.actors.filter(o => o.who === 'wretch' && o.hp > 0).length;
    const near = CELLS.map(([x, y], n) => ({ x, y, n })).filter(q => q.y === a.at && !this.came.includes(q.n) || i === 0 && q.y === HALL * CELL && q.x < 24 * CELL && !this.came.includes(q.n)).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x)); for (const q of near.slice(0, Math.max(0, Math.min(1, most - there)))) { this.came.push(q.n); const o = w.person('wretch', q.x, 0, h.x > q.x ? 1 : -1, 20); w.actors.push(o); this.land.stands(o, q.x, q.y); w.set(o, 'rise'); w.cue('creak', q.x, 1.1); w.say({ k: 'own', what: 'opens', x: q.x, z: -q.y, y: 0, n: q.n }); }
  }

  /* ---------- the yard ---------- */
  private kneels(w: World) { if (w.yoke) return; const a = w.yoke = w.spawn('yoke', COURT.sits, 0, -1, 540); this.land.stands(a, COURT.sits, COURT.at); a.face = 1; w.set(a, 'tend'); }
  private yard(w: World) {
    const h = w.hero, y = h.at! + h.y; if (!w.yoke && this.part === 'way' && y < 34 * CELL && h.x > 100 * CELL) this.kneels(w); if (this.part === 'way') { if (!w.yoke || h.at !== COURT.at || h.y > 0 || h.x < COURT.hears) return; this.part = 'yard'; w.locked = true; w.wave = this.far = BEGINS.length - 1; w.hero.hp = Math.max(h.hp, Math.ceil(h.max * .8)); for (const a of w.actors) if (a !== h && a !== w.yoke) a.gone = true; w.play(hisChain()); return; }
    if (this.part === 'yard' && !w.locked && !w.scene) this.part = 'over'; if (this.part === 'over') w.yard!.edge = true;
  }
  /** Nobody gets out of the yard while he is there. */
  holds(w: World, a: Actor) { if (this.part === 'yard' && (a === w.hero && !w.over || a === w.yoke || a === w.bond.kin)) a.x = a.lx = Math.max(COURT.from + 22, Math.min(COURT.to - 24, a.x)); }
  keys(w: World, p: Pad): Pad { return super.keys(w, p); }
}

export const WARD: Plan = {
  wide: 151 * CELL + 60, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'cold', rage: 0, line: 262, air: ['#7d9a96', .1], back: ['#cfe6dc', .4, 'top'], echo: .34, beds: { gaol: 1, wind: .1 }, far: [['hchain', .5], ['creak', .5], ['wail', .3], ['dclang', .24]],
  lamps: [], pieces: true, art: ['ward-far', 'ward-cells', 'ward-den', 'ward-yard', 'ward-mid', 'ward-thumb'], thumb: { still: 'ward-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 6, begins: (w, part, intro) => new Ward(w, part, intro),
};
