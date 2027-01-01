// Where his way begins: the cell under the cathedral in which he has hung for three years. What comes before is a film. Here he hangs in his chain for the last time, somebody's strength is in his arms, and it is the player who pulls.
// Then only water is under him. He has no sword, no breath to spare and nobody he could strike: down the hole in his own floor, through a drowned row of cells, across a hall in which something very large goes past him, up to where there is air, and over old stones to the mouth of a drain. Under it lies the sea.
// What it was that gave him the strength goes before him with its small light, as far as it likes. What it looks like is in moonless.ts.
import { Chained, type Bound } from './chained';
import { CELL } from './land';
import { Level, type Site } from './level';
import type { Plan } from './stretch';
import { AIR, Swim, type Pool } from './swim';
import { PARTS } from './bonds';
import type { Actor, Pad, World } from './world';

const LEFT = -6, COLS = 152;
/** How high the sea stands in there, and under the two vaults that have kept some air. */
export const STANDS = { open: 906, first: 612, second: 596 } as const;
const PLACE: Site['boxes'] = [
  [LEFT, COLS, 0, 66],
  // his cell, and the hole in its floor over which they have hung him
  [-3, 29, 44, 61, ' '], [9, 17, 24, 44, ' '],
  // the drowned row under it: one wall comes down from above, one stands up from below, and behind them there is air
  [9, 48, 21, 28, ' '], [22, 24, 25, 28], [30, 33, 21, 24], [37, 43, 28, 32, ' '],
  // down between its foundations
  [47, 55, 9, 28, ' '], [47, 51, 18, 20], [52, 55, 13, 15],
  // the hall
  [55, 100, 6, 29, ' '], [62, 67, 6, 9], [76, 83, 6, 12], [66, 68, 22, 29], [71, 77, 29, 32, ' '], [86, 89, 19, 29],
  // up, out of the water, and over what has fallen down there
  [93, 100, 29, 47, ' '], [93, 124, 46, 62, ' '], [100, 124, 40, 46], [107, 112, 46, 49], [101, 105, 52, 53, '='], [108, 115, 54, 56], [118, 124, 54, 56], [122, 124, 46, 56], [93, 97, 53, 62], [124, 127, 40, 56],
  // the drain, and the sea under it
  [124, 130, 56, 60, ' '], [130, COLS, 30, 66, ' '],
];
const ROOMS: Site['rooms'] = [{ x0: -3, x1: 29, y0: 41, y1: 62 }, { x0: 4, x1: 58, y0: 18, y1: 40 }, { x0: 44, x1: 102, y0: 4, y1: 34 }, { x0: 90, x1: 126, y0: 27, y1: 63 }, { x0: 112, x1: COLS, y0: 36, y1: 66 }];
/** Where he begins: in his chain, beside the hole as long as he hasn't come through, and where he has air again. In fields. */
export const BEGINS = [[13, 44], [6.4, 44], [102.4, 46]] as const;
/** Where he hangs, how far to either side his hands are and how high over his feet, and where the two rings sit in the walls. In units. */
export const HANGS = { x: 13 * CELL, at: 44 * CELL + 12, hands: 30, high: 46, rings: [-3 * CELL + 8, 29 * CELL - 8], ring: 54 * CELL } as const;
/** How much of it one tick of pulling is worth, how much he loses in one without; from where on dust comes out of the wall, and for how long after it has broken he still stands in the air before he falls. */
export const PULL = { up: 1 / 104, down: 1 / 70, hears: [.16, .4, .62, .82], falls: 24 } as const;
export const BOUND: readonly Bound[] = ([[19.4, 21, 54, 0], [27, 21, 46, 1, true], [35.4, 21, 58, 0], [45, 21, 44, 1, true], [53, 15, 40, 0], [58.6, 6, 84, 1], [72, 6, 120, 0, true], [80, 12, 66, 1], [91, 6, 150, 0], [97.4, 6, 190, 1, true]] as const).map(([x, y, long, who, wakes]) => ({ x: x * CELL, y: y * CELL, long, who, wakes: !!wakes }));
/** Its light goes before him, from one of these to the next as soon as he is near. In fields. */
export const LEADS: readonly (readonly [x: number, y: number])[] = [[13, 40.5], [13, 25], [20, 23.4], [28, 26.4], [35, 23.6], [45, 24], [51.4, 22.5], [49, 15.6], [54, 11]];
/** All of it: from where it sets out behind him and where it is gone again, how high it swims, how fast, and how strongly the water goes along with it. */
export const PASSES = { from: 38 * CELL, to: 124 * CELL, at: 16.5 * CELL, v: 1.9, near: 260, draws: .05 } as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 66, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: [], sea: -999, gaps: [], pools: [], rings: [], rotten: [], stars: [] };

export class Pit extends Level {
  readonly pools: readonly Pool[]; readonly swim: Swim; readonly bound = new Chained(BOUND);
  /** How far he has pulled it, 0 to 1. Ticks since it has broken, -1: it still holds. */ pulled = 0; broke = -1; private pulls = false; private was = false;
  /** Its light: where it is, how bright, and to which of its places it goes. */ readonly lure = { x: LEADS[0][0] * CELL, y: LEADS[0][1] * CELL, k: 1, n: 0 };
  /** And it: how far it has come, or nothing while nobody has seen it. */ beast: { x: number; t: number } | null = null; private passed_ = false;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); this.pools = [{ x0: 37, x1: 43, y0: 27, y1: 33, top: STANDS.first }, { x0: 71, x1: 77, y0: 28, y1: 33, top: STANDS.second }, { x0: LEFT, x1: COLS, y0: 0, y1: 62, top: STANDS.open }]; this.swim = new Swim(this.pools);
    const s = this.slab('holds', HANGS.x - 20, 40, HANGS.at, 4, true); s.bare = true; this.land.slabs.push(s); if (part) { this.broke = 999; s.on = false; this.lure.k = part > 1 ? 0 : 1; this.lure.n = 1; }
    this.begins(part); if (!part) { this.land.stands(w.hero, HANGS.x, HANGS.at); w.hero.face = 1; w.set(w.hero, 'shackled'); } this.passed_ = part > 1; this.land.sees(w, true);
  }
  /** Nothing is in his hands here. */
  readonly unarmed = true;
  get swims() { return this.swim.on; }
  get air() { return this.swim.on || this.swim.air < AIR.most ? this.swim.air : null; }
  wades(w: World, a: Actor, p: Pad) { if (this.broke >= 0 && !this.swim.held) w.take('attack'); return this.broke >= 0 && this.swim.leads(w, a, p); }
  wet(x: number, at: number) { return this.swim.top(x, at + 4) !== null; }
  sea(x: number) { return x > 130 * CELL || x < 100 * CELL ? STANDS.open : -999; }
  protected reaches(h: Actor, i: number) { return i === 1 ? this.broke >= 0 : i === 2 ? h.x > 100 * CELL && h.at! >= 46 * CELL : super.reaches(h, i); }
  /** He can go, leap, climb and swim. In the chain he can only pull. */
  keys(w: World, p: Pad): Pad {
    for (const k of ['rage', 'swap'] as const) w.take(k); if (this.broke < 0) { this.pulls = p.attack || p.jump || p.guard; for (const k of ['attack', 'jump', 'guard'] as const) w.take(k); return { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false }; }
    const q = super.keys(w, p); if (this.swim.on) return { ...q, attack: this.swim.held && q.attack, rage: false, swap: false }; w.take('attack'); w.take('guard'); return { ...q, attack: false, guard: false, rage: false, swap: false };
  }
  tune(): readonly [string, number, number] { return this.far > 1 ? ['theme', .45, 5] : ['', 1, 3]; }
  hum(w: World) { const under = this.swim.on && !this.swim.breathes, x = w.hero.x / CELL; return { sunk: under ? 1 : 0, gaol: under ? .1 : .6, sea: under ? 0 : x > 112 ? .2 + Math.min(.5, (x - 112) / 40) : .14, wind: x > 118 ? .3 : 0 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const h = w.hero; if (this.broke < 0) { this.chain(w, h); return; } if (this.broke < 999 && ++this.broke === PULL.falls) { const s = this.land.slab('holds')!; s.on = false; h.y = .2; h.off = 99; }
    this.bound.tick(w, h, this.swim); this.light(h); this.passes(w, h); if (!w.over && h.hp > 0 && this.swim.on && h.x > 133 * CELL && this.swim.t > 34) { w.over = true; w.say({ k: 'cleared' }); }
  }
  /** He pulls, and as long as he does everything gives a little. When he lets go it draws him back. At the end it isn't the chain that breaks but what it hangs from. */
  private chain(w: World, h: Actor) {
    const from = this.pulled, k = this.pulled = Math.max(0, Math.min(1, from + (this.pulls ? PULL.up : -PULL.down))); h.vx = 0; h.y = 0; h.face = 1; if (k <= 0) { if (h.move !== 'shackled') w.set(h, 'shackled'); this.was = false; return; } if (h.move !== 'tears') { h.move = ''; w.set(h, 'tears'); w.cue('hchain', h.x, .8); }
    if (this.pulls && !this.was) w.cue('effort', h.x, .9); this.was = this.pulls; const n = Math.min(PARTS.breaks - 1, Math.floor(k * PARTS.breaks)); if (h.step !== n) h.step = n; h.t = 0;
    for (const [i, at] of PULL.hears.entries()) if (from < at && k >= at) { w.cue(i % 2 ? 'hchain' : 'creak', h.x, .9 - i * .08); w.cue('pebble', HANGS.rings[i % 2], .8); if (i > 1) w.cue('effort', h.x, .84); w.shake(1 + i); w.say({ k: 'own', what: 'gives', x: HANGS.rings[i % 2], z: -HANGS.ring, y: 0, n: i }); } if (this.pulls && this.t % 9 === 0 && k > .3) w.shake(k * 2);
    if (k < 1) return; this.broke = 0; w.stepTo(h, PARTS.breaks); w.cue('chainsnap', h.x, .8); w.cue('chainsnap', h.x, 1.1); w.cue('rbreak', h.x, .8); w.cue('effort', h.x, .8); w.shake(13); w.slow = Math.max(w.slow, 18); h.freeze = 7; w.say({ k: 'own', what: 'tears', x: h.x, z: -h.at!, y: HANGS.high, n: 0 });
  }
  /** The light: always so far ahead that he just sees it. */
  private light(h: Actor) {
    const q = this.lure; if (this.beast || this.passed_ || q.k <= 0) { q.k = Math.max(0, q.k - .03); return; } const [x, y] = LEADS[q.n], dx = x * CELL - q.x, dy = y * CELL - q.y, d = Math.hypot(dx, dy), v = Math.min(4.2, d * .05 + .4); if (d > 4) { q.x += dx / d * v; q.y += dy / d * v; }
    if (d < 60 && Math.hypot(h.x - q.x, h.at! + h.y + 30 - q.y) < 190 && this.swim.on) { if (q.n < LEADS.length - 1) q.n++; else q.k = Math.max(0, q.k - .02); }
  }
  /** It goes past behind him. It wants nothing, now. */
  private passes(w: World, h: Actor) {
    if (!this.beast) { if (!this.passed_ && h.x > 57.6 * CELL && h.at! + h.y < 28 * CELL) { this.beast = { x: PASSES.from, t: 0 }; w.cue('osob', h.x, .5, .7); w.cue('seasurge', h.x, .5); } return; }
    const b = this.beast, d = b.x - h.x; b.t++; b.x += PASSES.v; if (b.t % 130 === 60) w.cue('seasurge', b.x, .45, Math.max(.2, 1 - Math.abs(d) / 700)); if (Math.abs(d) < PASSES.near) { const k = 1 - Math.abs(d) / PASSES.near; if (this.swim.on) h.vx += PASSES.draws * k; if (b.t % 12 === 0) w.shake(k * 2.2); } if (b.x > PASSES.to) { this.beast = null; this.passed_ = true; }
  }
}

export const PIT: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'cold', rage: 0, line: 262, air: ['#6a68b0', .1], back: ['#c8cdf0', .4, 'top'], echo: .34, beds: { gaol: .6, sea: .14 }, far: [['hchain', .4], ['creak', .5], ['gurgle', .4]],
  lamps: [], pieces: true, art: ['pit-cells', 'pit-hall', 'pit-body', 'roofs-far', 'pit-thumb'], thumb: { still: 'pit-thumb', pan: -200, put: [] }, parts: 3, begins: (w, part, intro) => new Pit(w, part, intro),
};
