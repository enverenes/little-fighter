// The ship of the raiders. It lies in the reeds since that night with a hole in its side, and somebody has slung her nets through all of it. In through the breach, along the hold, up on the grating, back along the guns, up through the rigging into the moonlight, and forward over the deck to where she sews.
// One thing after the other is new, and nobody says a word about it: nets that throw him up, nets that take whoever steps into them, an anchor whose fall lifts him, a needle through the deck, a gun that only a rope still holds, and a child with a lantern that isn't one.
// What it looks like is in keel.ts. The nets are in webs.ts, the needle in needle.ts, the gun in gun.ts, what she does when he has found her in snare.ts.
import { Gun, type Bore } from './gun';
import { CELL, type Slab } from './land';
import { Level, type Foe, type Load, type Site } from './level';
import { Needle, type Under } from './needle';
import { netStops } from './loft';
import type { Plan } from './stretch';
import { Noose, Sling, type Trap, type Web } from './webs';
import type { Actor, World } from './world';

const LEFT = -8, COLS = 114, HOLD = 5, GUNS = 21, DECK = 31;
const PLACE: Site['boxes'] = [
  // the mud outside, the side of the ship, and what closes the hold behind the shaft
  [LEFT, -1, 0, HOLD], [-2, -1, 10, DECK], [105, COLS, 0, 30], [111, COLS, 30, 34],
  // the hold: broken boards over the bilge, what they had taken, stacked as high as a house, and a half-deck
  [-1, 14, 0, HOLD], [21, 30, 0, 12], [30, 60, 0, HOLD], [40, 46, HOLD, 9], [49, 55, 13, 14, '='], [74, 94, 0, HOLD], [74, 85, 12, 13, '='], [97, 99, 0, HOLD], [99, 105, 0, 4],
  // the deck with the guns, with the hole for the grating, and the deck over it
  [-1, 99, 20, GUNS], [104, 105, 20, GUNS], [34, 111, 30, DECK],
  // the rigging: three yards, the nest on top, and one over the deck
  [13, 19, 29, 30, '='], [13, 21, 37, 38, '='], [27, 34, 36, 37, '='], [13, 16, 45, 46, '='], [55, 62, 39, 40, '='],
];
const ROOMS: Site['rooms'] = [{ x0: LEFT, x1: COLS - 3, y0: -1, y1: 62 }];
/** Where he begins: in the breach, before the snare, on the gun deck, behind the bulkhead, under the rigging, on deck, and before her net. In fields. */
export const BEGINS = [[1.5, HOLD], [47.4, HOLD], [100.6, GUNS], [48.6, GUNS], [31, GUNS], [37.5, DECK], [71, DECK]] as const;
/** Where he can wake a fire: up on the deck with the guns, and before her net. */
export const HEARTHS = [{ x: 97, y: GUNS }, { x: 73.4, y: DECK }] as const;
const FOES: readonly Foe[] = [
  { who: 'fisher', x: 10, y: HOLD, face: 1, way: 1 }, { who: 'fisher', x: 26, y: 12, face: -1, way: 2 }, { who: 'fisher', x: 34.4, y: 12, face: -1, way: 0 }, { who: 'hound', x: 37, y: HOLD, face: -1, way: 2 },
  { who: 'hound', x: 57.6, y: HOLD, face: -1, way: 1 }, { who: 'whaler', x: 78, y: 13, face: -1, way: 1 }, { who: 'fisher', x: 78.6, y: HOLD, face: -1, way: 1 }, { who: 'bearer', x: 89, y: HOLD, face: -1, way: 1 },
  { who: 'hound', x: 82, y: GUNS, face: 1, way: 2 }, { who: 'fisher', x: 79, y: GUNS, face: 1, way: 2 }, { who: 'bearer', x: 70, y: GUNS, face: 1, way: 1 }, { who: 'fisher', x: 66.6, y: GUNS, face: 1, way: 1 }, { who: 'whaler', x: 62, y: GUNS, face: 1, way: 1 },
  { who: 'fisher', x: 20, y: GUNS, face: 1, way: 3 }, { who: 'whaler', x: 31, y: 37, face: -1, way: 1 },
  { who: 'bearer', x: 46, y: DECK, face: -1, way: 1 }, { who: 'fisher', x: 50, y: DECK, face: -1, way: 2 }, { who: 'hound', x: 55, y: DECK, face: -1, way: 1 }, { who: 'fisher', x: 59.6, y: DECK, face: -1, way: 1 },
];
/** Which part of the way somebody belongs to. */
const partOf = (x: number, y: number) => y < 20 ? x < 46 ? 0 : 1 : y >= 31 && x > 34 ? x < 70 ? 5 : 6 : x > 56 ? 2 : x > 34 ? 3 : 4;
export const SEA = 74;
/** Where the bilge stands open, in fields. */
export const GAPS = [[14, 21], [60, 74], [94, 97]] as const;
export const WEBS: readonly Web[] = ([[14.8, 5.4, 7], [31.6, 6.4, 12, -1], [87, 4.4, 7.4], [5, 5, 23], [21, 5, 31], [7.4, 4.6, 39]] as const).map(([x, w, top, knot]) => ({ x: x * CELL, w: w * CELL, top: top * CELL, knot }));
export const TRAPS: readonly Trap[] = [{ x: 52 * CELL, y: HOLD * CELL, beam: 13 * CELL }, { x: 58.4 * CELL, y: DECK * CELL, beam: 39 * CELL }];
/** Casks that swim in the bilge: where, how high their tops are, how fast they go down under him and come up again. */
export const CASKS = { at: [62.3, 66.4, 70.5], w: 46, top: 88, sinks: .44, rises: .7, deep: 40 } as const;
/** The grating at the foot of the shaft, how high it goes, how it gets faster and how fast it is at most. The lashing that holds the anchor up, and where that hangs. */
export const HOIST = { x: 99 * CELL, w: 100, low: HOLD * CELL, high: GUNS * CELL, more: .2, most: 7.6, tosses: 4.4 } as const, LASH = { x: 104.4 * CELL, y: HOLD * CELL + 34 } as const, ANCHOR = { x: 95.5 * CELL, y: 18.6 * CELL } as const;
export const UNDER: Under = { from: 81 * CELL, to: 93.6 * CELL, at: GUNS * CELL, top: 30 * CELL }, BORE: Bore = { x: 77 * CELL, at: GUNS * CELL, wall: 55 * CELL, ends: 52.4 * CELL };
/** Between these it is dark, in units. Where a shawl sits with a light in front of it, and where she sits. How near he has to come before each of them is something else. */
export const GLOOM = { from: 36 * CELL, to: 55 * CELL, fades: 60 } as const, SHAWL = { x: 44.4 * CELL, near: 15 } as const, HERS = { x: 39.4 * CELL, near: 118 } as const;
/** Where her net hangs between the masts: from where to where nobody gets out, where she sits, and from where on she hears him. */
export const HALL = { from: 76 * CELL, to: 108 * CELL, at: DECK * CELL, sits: 93 * CELL, hears: 80 * CELL } as const;
const rope = { h: 12, far: 5, most: 22, slow: 84, leapt: .3, struck: .7, cues: ['qrope', 'creak'] } as const;
/** Two loose yards over the deck. From up there he gets to her when she hangs in her ropes. */
export const SPARS: readonly Load[] = [84, 100].map(x => ({ ...rope, x: x * CELL, w: 104, top: (DECK + 4) * CELL }));
export const STARS = [{ x: 35 * CELL, y: 17 * CELL }, { x: 75.4 * CELL, y: 13 * CELL }, { x: 14.4 * CELL, y: 46 * CELL }] as const;
/** A ring over the deck, beside the high yard nobody gets to without it. */
export const RINGS = [{ x: 53.2 * CELL, y: 40.6 * CELL, dir: 1 }] as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 64, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: SEA, gaps: GAPS, pools: [], rings: RINGS, trove: [{ what: 'shard', x: 52, y: HOLD }, { what: 'cord', x: 59, y: 40 }], rotten: [], stars: STARS, hearths: HEARTHS, loads: SPARS, nests: [{ x: 24, y: 41, face: -1, lo: 30, hi: 50, x0: 8, x1: 34 }], thorns: [] };

export class Hulk extends Level {
  readonly slings: readonly Sling[]; readonly nooses: readonly Noose[]; readonly needle = new Needle(UNDER); readonly gun: Gun; readonly casks = CASKS.at.map(x => ({ x: x * CELL, d: 0, on: false }));
  /** The grating waits, goes up, is up. How fast. And how far the anchor has fallen. */ hoist: 'waits' | 'goes' | 'up' = 'waits'; private speed = 0; fallen = 0; private sinks = 0; /** Ticks since the lashing was cut, -1: it still holds. */ loose = -1;
  /** Who sits there in the dark: the shawl, and she. */ shawl: Actor | null = null; she: Actor | null = null; /** Ticks since she has gone up through the deck, -1: she still sits there. */ left = -1;
  part: 'way' | 'net' = 'way'; private fell0 = 0;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land, slab = (...q: Parameters<Hulk['slab']>) => { const s = this.slab(...q); l.slabs.push(s); return s; };
    this.slings = WEBS.map((q, i) => new Sling(q, slab('web' + i, q.x, q.w, q.top, 6, true))); this.nooses = TRAPS.map(q => new Noose(q)); for (const [i, q] of this.casks.entries()) slab('cask' + i, q.x, CASKS.w, CASKS.top, 20, true);
    slab('grate', HOIST.x, HOIST.w, part > 1 ? HOIST.high : HOIST.low, 14, false); if (part > 1) { this.hoist = 'up'; this.loose = 999; this.fallen = 999; } this.gun = new Gun(BORE, slab('gun', 0, 60, 0, 20, true), slab('bulk', BORE.wall, 20, 30 * CELL, 9 * CELL, false), part > 2);
    this.begins(part); w.hero.face = part > 1 && part < 5 ? -1 : 1; if (w.back) return; if (part < 4) this.sits(w); if (part > 4) this.sews(w);
  }
  protected passed(f: { who: string; x: number; y: number }, part: number) { return partOf(f.x, f.y) < part; }
  protected reaches(h: Actor, i: number) {
    const x = h.x / CELL, at = h.at! / CELL; return i === 1 ? at === HOLD && x > 46.4 && x < 60 : i === 2 ? at === GUNS && x > 90 : i === 3 ? at === GUNS && x < 49.6 && x > 34 && this.gun.broken >= 0 : i === 4 ? at === GUNS && x < 32.4 : i === 5 ? at === DECK && x > 36 : at === DECK && x > 70;
  }
  /** How dark it is there. */
  dark(x: number, at: number) { return at < GUNS * CELL - 4 || at > 30 * CELL ? 0 : Math.max(0, Math.min(1, (x - GLOOM.from) / GLOOM.fades, (GLOOM.to - x) / GLOOM.fades)); }
  private open(w: World) { const h = w.hero, y = h.at! + h.y; return y > 28 * CELL ? 1 : y > 19 * CELL && h.x < 36 * CELL ? .7 : .16; }
  tune(w: World): readonly [string, number, number] { const m = w.mender; return this.part === 'net' && m ? [m.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.dark(w.hero.x, w.hero.at!) > .5 ? ['', 1, 3] : ['theme', .75, 3]; }
  hum(w: World) { const k = this.open(w); return { hull: Math.max(.16, 1 - k), wind: k * .7, sea: .1 + k * .1, marsh: k * .24, hush: this.dark(w.hero.x, w.hero.at!) * .5 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const l = this.land, h = w.hero, moves = (s: Slab, x: number, top: number) => this.moves(s, x, top), hit = w.now(h).hit, cuts = (x: number, at: number) => !!hit && !h.freeze && this.cuts(h, hit, x, at);
    for (const q of this.slings) q.tick(w, l, moves, cuts, this.fell0); this.fell0 = h.vy; for (const q of this.nooses) q.tick(w, cuts); this.swim(w, moves); this.hoists(w, moves, cuts); this.needle.tick(w, cuts); this.gun.tick(w, l, moves, cuts); this.swings(w); this.birds.tick(w); this.falls(w); this.finds(w); this.gloom(w); this.net(w);
  }
  private swim(w: World, moves: (s: Slab, x: number, top: number) => void) {
    for (const [i, q] of this.casks.entries()) { const s = this.land.slab('cask' + i)!, on = this.land.on(w.hero) === s; if (on && !q.on) { w.cue('plop', q.x, .8); w.say({ k: 'own', what: 'bobs', x: q.x + CASKS.w / 2, z: -SEA, y: 0, n: 1 }); q.d += 4; } q.on = on; q.d = Math.max(0, Math.min(CASKS.deep, q.d + (on ? CASKS.sinks : -CASKS.rises))); moves(s, q.x, CASKS.top - Math.round(q.d + Math.sin((this.t + i * 40) / 31) * 1.6)); }
  }
  /** He cuts what holds the anchor, and it is heavier than he is. */
  private hoists(w: World, moves: (s: Slab, x: number, top: number) => void, cuts: (x: number, at: number) => boolean) {
    const s = this.land.slab('grate')!, q = HOIST, h = w.hero, x = q.x + q.w / 2; s.up = 0; if (this.loose >= 0) this.loose++;
    if (this.hoist === 'waits') { if (this.land.on(h) !== s || !cuts(LASH.x, LASH.y)) return; this.hoist = 'goes'; this.loose = 0; this.speed = 0; w.cue('snap', LASH.x); w.cue('chainsnap', LASH.x, .8); w.cue('gchain', x, .8); w.shake(6); w.say({ k: 'own', what: 'lash', x: LASH.x, z: -s.top, y: 34, n: 1 }); return; }
    if (this.loose >= 0 && this.fallen < 900) { this.sinks = Math.min(11, this.sinks + .3); const was = this.fallen, sea = ANCHOR.y - 90 - SEA; this.fallen += this.sinks; if (was < sea && this.fallen >= sea) { w.cue('seaplunge', ANCHOR.x); w.cue('heavy', ANCHOR.x, .7); w.cue('pcrash', ANCHOR.x, .8); w.shake(12); w.say({ k: 'own', what: 'anchor', x: ANCHOR.x, z: -SEA, y: 0, n: 3 }); this.fallen = 999; } }
    if (this.hoist !== 'goes') return; if (this.loose < 6) return; this.speed = Math.min(q.most, this.speed + q.more); const to = Math.min(q.high, s.top + this.speed); if (this.loose % 8 === 0) w.cue('gchain', x, 1 + this.speed * .1, .5); moves(s, s.x, to); s.up = this.speed;
    if (to >= q.high) { this.hoist = 'up'; w.cue('dclang', x, .7); w.cue('wood', x, .6); w.shake(10); w.say({ k: 'own', what: 'stops', x, z: -q.high, y: 0, n: 1 }); if (h.y <= 0 && this.land.on(h) === s) { h.y = .1; h.vy = q.tosses; h.off = 900; w.set(h, 'rise'); } }
  }

  /* ---------- in the dark ---------- */
  /** A child with a lantern, twice. One of them is a net with a shawl over it, the other one is she. */
  private sits(w: World) { const put = (x: number, move: string) => { const a = w.spawn('mender', x, 0, -1, 1); a.max = 0; this.land.stands(a, x, GUNS * CELL); w.set(a, move); return a; }; this.shawl = put(SHAWL.x, 'doll'); this.she = put(HERS.x, 'huddle'); }
  private gloom(w: World) {
    const h = w.hero, d = this.shawl, a = this.she, at = GUNS * CELL; if (this.part === 'way') w.snare.dark = this.dark(h.x, h.at! + h.y) * .9;
    if (d) { if (d.gone || d.hp <= 0) { this.shawl = null; this.bites(w); } else if (h.at === at && h.y < 40 && Math.abs(h.x - d.x) < SHAWL.near && !w.now(h).safe) { w.snare.burst(w, d); } }
    if (!a) return; if (this.left < 0) { if (a.poise || h.at === at && Math.abs(h.x - a.x) < HERS.near && h.y < 60) { this.left = 0; a.poise = 1; a.hp = a.max = 540; w.set(a, 'climb'); w.cue('mwail', a.x, 1.1, .8); w.shake(4); w.wet(a.x, a.z, 14); } return; }
    this.left++; if (a.step > 0) { a.y += 5.2; a.vy = 0; } if (a.y > 10.6 * CELL || a.move !== 'climb') { a.gone = true; this.she = null; w.cue('plank', a.x, .7); w.cue('wood', a.x, .8, .6); }
  }
  /** Whoever strikes it or runs into it is in the net, and it wasn't laid there for nothing. */
  private bites(w: World) { for (const [who, x] of [['fisher', SHAWL.x + 96], ['hound', SHAWL.x - 92]] as const) { const a = w.person(who, x, 0, w.hero.x > x ? 1 : -1, who === 'hound' ? 18 : 38); w.actors.push(a); this.land.stands(a, x, GUNS * CELL); w.set(a, 'rise'); w.cue('emerge', x, 1, .7); } }

  /* ---------- her net ---------- */
  private sews(w: World) { if (w.mender) return; const a = w.mender = w.spawn('mender', HALL.sits, 0, 1, 540); this.land.stands(a, HALL.sits, HALL.at); w.set(a, 'sews'); w.snare.hall = HALL; }
  private net(w: World) {
    const h = w.hero; if (w.back) { this.goesOut(w, 107 * CELL, HALL.at); return; } if (!w.mender && h.at! + h.y > 30 * CELL) this.sews(w); if (this.part !== 'way' || !w.mender || h.at !== HALL.at || h.y > 0 || h.x < HALL.hears) return;
    this.part = 'net'; w.snare.dark = 0; w.wave = this.far = 6; w.rage = Math.max(w.rage, 30); for (const a of w.actors) if (a !== h && a !== w.mender && a.x > HALL.from - 260) a.gone = true; w.play(netStops());
  }
  /** Nobody gets out of her net while she is there. */
  holds(w: World, a: Actor) { if (this.part === 'net' && (a === w.hero && !w.over || a === w.mender)) a.x = a.lx = Math.max(HALL.from + 12, Math.min(HALL.to - 12, a.x)); }
}

export const HULK: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 0, line: 262, air: ['#7fa9b8', .1], back: ['#cfe2ff', .5, 'top'], echo: .22, beds: { hull: 1, wind: .1, sea: .1 }, far: [['creak', .7], ['plank', .3], ['msway', .24], ['wail', .2]],
  lamps: [], pieces: true, art: ['hulk-far', 'hulk-hold', 'hulk-guns', 'hulk-masts', 'hulk-net', 'hulk-thumb'], thumb: { still: 'hulk-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 7, begins: (w, part, intro) => new Hulk(w, part, intro),
};
