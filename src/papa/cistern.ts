// Under the prison. The chain on which everything up there hangs goes down here into black water, and nobody has pumped it out since the sea came in. He has no time here, he only has breath.
// Down some steps and through a drowned row of cells; into a shaft that is too deep for one breath, and with him goes a bell that has the air still in it; a fire on an island in a bubble; a chamber he lets run empty, so that what he has swum through he has to climb, before it is full again; and then the place where that lives which has eaten here for three years.
// How he swims is in swim.ts, the bell in dome.ts, those in their chains in chained.ts, the eel in eel.ts. What it looks like is in murk.ts.
import { deep } from './hard';
import { EEL } from './breath';
import { Chained, type Bound } from './chained';
import { Dome } from './dome';
import { Eel } from './eel';
import { DOOR, hangs } from './keys';
import { CELL } from './land';
import { Level, type Foe, type Site } from './level';
import type { Plan, Rival } from './stretch';
import { AIR, Swim, type Pool } from './swim';
import type { Actor, Pad, World } from './world';

const LEFT = -12, COLS = 214;
/** How high the water stands: in the row and the shaft, in the bubble, and where it lives. In the chamber: full, and empty. */
export const STANDS = { open: 854, bubble: 134, lair: 930, full: 1040, empty: 130 } as const;
/** The chamber: from where to where it goes, how fast it runs out and in again, and how long it stays empty. Under `shuts` the float is so low that the gate up there stands open. */
export const LOCK = { x0: 110, x1: 138, runs: 2.3, fills: [.4, .47, .55], rests: 170, shuts: 930 } as const;
/** So long they lie there in the dry before they get up. */
const RISES = 52;
/** The wheel at the bottom of it that lets it run out. */
export const VALVE = { x: 133 * CELL, y: 2 * CELL + 34 } as const;
/** The bell on its crane, and where the rope is made fast that holds it. */
export const CRANE = { x: 74 * CELL, y: 48 * CELL, top: 59 * CELL, tied: { x: 61.4 * CELL, y: 44 * CELL + 36 } } as const;
/** The stone that holds the gate at the bottom of the shaft, and how long it falls. */
export const STONE = { x: 89.6 * CELL, y: 19 * CELL + 62, falls: 30 } as const;
export const GATES = { foot: { x: 84.5 * CELL, at: 2 * CELL, h: 4 * CELL }, high: { x: 139.5 * CELL, at: 50 * CELL, h: 7 * CELL }, out: { x: 197.5 * CELL, at: 50 * CELL, h: 7 * CELL } } as const;
/** Where it lives: from where to where, its ground, the two old gates over it, and the drain. */
export const LAIR = { x0: 158 * CELL, x1: 190 * CELL, floor: 32 * CELL, bars: [167 * CELL, 181 * CELL], clear: 64, drain: 174 * CELL, mouth: 77 } as const;
const PLACE: Site['boxes'] = [
  [LEFT, COLS, 0, 64],
  // the steps, the row of cells under water, and a hole in its floor
  [LEFT, 22, 44, 54, ' '], [6, 22, 42, 44, ' '], [10, 22, 40, 42, ' '], [14, 22, 30, 40, ' '], [22, 50, 30, 37, ' '], [32, 37, 24, 30, ' '], [43, 45, 30, 32],
  // where the bell hangs, and the shaft under it
  [50, 56, 30, 60, ' '], [56, 82, 44, 60, ' '], [66, 82, 2, 44, ' '], [66, 76, 27, 29], [72, 82, 14, 16], [56, 66, 20, 27, ' '], [82, 92, 19, 25, ' '], [82, 88, 2, 6, ' '],
  // the bubble with the fire
  [88, 104, 2, 15, ' '], [92, 100, 0, 8], [104, 110, 2, 6, ' '],
  // the chamber that runs empty
  [110, 138, 2, 61, ' '], [110, 116, 6, 8], [119, 124, 10, 11, '='], [128, 138, 13, 15], [120, 126, 18, 19, '='], [110, 118, 21, 23], [121, 126, 27, 28, '='], [130, 138, 31, 33], [122, 127, 37, 38, '='], [110, 119, 40, 42], [122, 127, 45, 46, '='], [130, 138, 46, 50],
  // the way to it, and where it lives
  [138, 158, 50, 57, ' '], [158, 190, 32, 61, ' '], [152, 158, 36, 44, ':'], [190, 196, 36, 44, ':'], [190, COLS, 50, 57, ' '],
];
const ROOMS: Site['rooms'] = [{ x0: 158, x1: 190, y0: 31, y1: 62 }, { x0: 82, x1: 114, y0: 0, y1: 18 }, { x0: 109, x1: 141, y0: 0, y1: 62 }, { x0: 52, x1: 94, y0: 0, y1: 61 }, { x0: LEFT, x1: 58, y0: 22, y1: 56 }, { x0: 136, x1: 168, y0: 42, y1: 62 }, { x0: 182, x1: COLS, y0: 42, y1: 62 }];
/** Where he begins: on the steps, beside the crane, at the fire in the bubble, and before the place where it lives. In fields. */
export const BEGINS = [[-9, 44], [58.6, 44], [94.6, 8], [141.6, 50]] as const;
export const HEARTHS = [{ x: 96.4, y: 8 }, { x: 147, y: 50 }] as const;
const FOES: readonly Foe[] = [
  { who: 'wretch', x: 3, y: 44, face: -1 }, { who: 'jailer', x: 63.6, y: 44, face: -1, way: 1 }, { who: 'wretch', x: 57.6, y: 44, face: 1 },
];
/** Those in their chains. */
export const BOUND: readonly Bound[] = ([[26.6, 30, 40, 0], [34.6, 24, 44, 1, true], [40, 30, 62, 1], [47.6, 30, 36, 0, true], [59.4, 20, 30, 1], [63.4, 20, 44, 0, true], [70, 2, 56, 0, true], [79.6, 2, 84, 1], [70, 29, 40, 1, true], [87, 19, 26, 1], [118, 2, 60, 0, true], [125.4, 2, 92, 1], [114, 8, 36, 0], [113.4, 23, 38, 1], [134.6, 33, 46, 0], [114.4, 42, 34, 1], [163, 32, 56, 1], [186, 32, 40, 0]] as const).map(([x, y, long, who, wakes]) => ({ x: x * CELL, y: y * CELL, long, who, wakes: !!wakes }));
export const STARS = [{ x: 33.4 * CELL, y: 25.4 * CELL }, { x: 57.4 * CELL, y: 24.4 * CELL }, { x: 136.4 * CELL, y: 34.4 * CELL }] as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 64, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: -999, gaps: [], pools: [], rings: [], rotten: [], stars: STARS, hearths: HEARTHS, thorns: [], strong: { jailer: 46 } };

export class Cistern extends Level {
  /** Its waters: the bubble, the row and the shaft, the chamber, and where it lives. */ readonly pools: readonly Pool[]; readonly swim: Swim; readonly dome = new Dome(CRANE); readonly bound: Chained; readonly eel: Eel;
  /** How far each gate is down. */ readonly shut = { foot: 1, high: 1, out: 1 }; /** Ticks since the stone was cut loose, -1: it still hangs. */ cut = -1;
  /** The chamber: whether it runs out, how long it has been empty, and how far its wheel is turned, 0 to 1. */ runs = false; private rests = 0; turned = 0; /** When the wheel was struck. */ struck = -99;
  part: 'way' | 'lair' | 'over' = 'way'; readonly rival: Rival; private through = false; /** Ticks since the last one of its strength was gone. */ gone = -1;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land; this.pools = [{ x0: 86, x1: 107, y0: 0, y1: 16, top: STANDS.bubble }, { x0: LEFT, x1: 93, y0: 0, y1: 50, top: STANDS.open }, { x0: 107, x1: LOCK.x1, y0: 0, y1: 61, top: STANDS.full }, { x0: 150, x1: 198, y0: 30, y1: 61, top: STANDS.lair }];
    this.swim = new Swim(this.pools); this.swim.other = (x, y) => this.dome.airs(x, y); this.bound = new Chained(BOUND); if (part > 1) { this.cut = 999; this.shut.foot = 0; this.dome.lies(70 * CELL, 2 * CELL); } if (part > 2) this.through = true;
    for (const k of ['foot', 'high', 'out'] as const) { const g = GATES[k], s = this.slab(k, g.x - DOOR.thick / 2, DOOR.thick, g.at + g.h, g.h, false); s.bare = true; l.slabs.push(s); hangs(s, g.h, 1 - this.shut[k]); }
    const base = LAIR.floor; this.eel = new Eel(w, { bars: LAIR.bars, clear: LAIR.clear, drain: LAIR.drain, mouth: LAIR.mouth, top: STANDS.lair - base, high: h => h.at! + h.y + 28 - base, draws: (h, dx, dy) => { h.vx += dx * .12; h.vy += dy * .12; }, hurt: (q, dmg, vx, vy) => this.bites(q, dmg, vx, vy), exhale: (q, x, y) => this.bound.exhale(q, x, base + y), last: () => { this.gone = 0; } });
    const a = this.eel.a; a.at = base; a.z = -base; this.rival = { a, get up() { return w.up && a.hp > 0; }, think: () => {}, after: () => {}, wear: () => {}, stagger: () => {} };
    this.begins(part); l.sees(w, true);
  }
  get swims() { return this.swim.on; }
  get air() { return this.swim.on || this.swim.air < AIR.most ? this.swim.air : null; }
  wades(w: World, a: Actor, p: Pad) { if (this.fell >= 0 || !this.swim.leads(w, a, p)) return false; this.holds(w, a); return true; }
  /** The water stands over that point. */
  wet(x: number, at: number) { return this.swim.top(x, at + 4) !== null; }
  sea(x: number) { return this.pools.find(p => x >= p.x0 * CELL && x < p.x1 * CELL)?.top ?? -999; }
  protected reaches(h: Actor, i: number) { const [x, y] = BEGINS[i]; return h.x > (x - 2) * CELL && h.at! >= y * CELL - 1 && h.at! < (y + 6) * CELL && (i !== 2 || h.x < 101 * CELL); }
  tune(w: World): readonly [string, number, number] { return this.part === 'lair' ? [w.phase === 2 ? 'boss2' : 'boss', 1, 0] : ['theme', this.swim.on ? .3 : .55, 3]; }
  hum(w: World) { const under = this.swim.on && !this.swim.breathes; return { sunk: under ? 1 : 0, gaol: under ? .1 : .5, sea: under ? 0 : .3, drag: this.runs ? .8 : 0, wind: 0 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const h = w.hero; this.dome.tick(w, this.land, STANDS.open); this.bound.tick(w, h, this.swim); this.crawl(w); this.blade(w, h); this.chamber(w); this.gates(w); this.birds.tick(w); this.finds(w); this.lair(w, h);
    for (const a of w.actors) if (a !== h && a !== this.eel.a && !a.gone && a.hp > 0) { const top = this.swim.top(a.x, a.at! + a.y + 2); if (top !== null && a.at! + a.y < top - 26) { a.gone = true; a.hp = 0; w.cue('seaplunge', a.x); w.say({ k: 'own', what: 'splash', x: a.x, z: -top, y: 0, n: 2 }); w.rage = Math.min(100, w.rage + 8); } }
  }
  /** Whom he hasn't cut loose lies there when the water is gone, and doesn't stay lying. */
  private crawl(w: World) {
    const all = this.bound.souls; for (let i = all.length; i--;) { const s = all[i]; if (s.dry < RISES || s.state === 'free' || s.x < LOCK.x0 * CELL || s.x > LOCK.x1 * CELL) continue; all.splice(i, 1); const a = w.person('wretch', s.x, 0, w.hero.x > s.x ? 1 : -1, 20); this.land.stands(a, s.x, s.y); w.actors.push(a); w.set(a, 'rise'); w.cue('seachain', s.x, .8); }
  }
  /** What his blade meets besides flesh: ropes, chains, the bell, the wheel, and that thing. */
  private blade(w: World, h: Actor) {
    const hit = w.now(h).hit; if (!hit || h.freeze > 0) return; const y = h.at! + h.y + 30, meets = (x: number, at: number, r = 44) => { const d = (x - h.x) * h.face; return d > hit.from - 14 && d < hit.to + 14 && Math.abs(y - at) < r; };
    if (this.dome.state === 'hangs' && meets(CRANE.tied.x, CRANE.tied.y)) { this.dome.loose(w); h.freeze = 5; }
    if (this.cut < 0 && meets(STONE.x, STONE.y)) { this.cut = 0; h.freeze = 5; w.cue('seachain', STONE.x); w.cue('chainsnap', STONE.x, .7, .7); w.shake(5); }
    if (this.t - this.struck > 24 && meets(VALVE.x, VALVE.y, 52)) { this.struck = this.t; h.freeze = 6; w.cue('dclang', VALVE.x, .6); w.shake(6); w.kick(h.face, 3.4); w.say({ k: 'own', what: 'valve', x: VALVE.x, z: -VALVE.y, y: 0, n: 1 }); if (!this.runs) { this.runs = true; this.rests = 0; w.cue('seasurge', VALVE.x, .7); w.cue('seagate', VALVE.x, .7); } }
    if (this.swim.on && w.now(h) !== null && h.t === 1 && this.dome.rings(w, h, hit.from, hit.to)) h.freeze = 5; if (this.swim.on && h.t === 1 && this.bound.cut(w, h, hit, this.swim)) h.freeze = 4; if (this.swim.on && this.eel.cut(w, h)) h.freeze = Math.max(h.freeze, 4);
  }
  /** It runs out as long as the wheel is open. The wheel turns back by itself, and when it is shut the chamber fills again. */
  private chamber(w: World) {
    const p = this.pools[2], h = w.hero, full = STANDS.full, empty = STANDS.empty; if (this.runs) { this.turned += (1 - this.turned) * .06; if (p.top > empty) { p.top = Math.max(empty, p.top - LOCK.runs); if (this.t % 40 === 0) { w.cue('seasurge', LAIR.drain, .8, .5); w.shake(2); } if (p.top === empty) this.rests = LOCK.rests; } else if (--this.rests <= 0) { this.runs = false; w.cue('seagate', VALVE.x, .8); w.shake(4); } }
    else { this.turned = Math.max(0, Math.min(this.turned, (full - p.top) / (full - empty))); if (p.top < full) p.top = Math.min(full, p.top + LOCK.fills[w.hard]); }
    if (!this.through && h.x > 142 * CELL && h.at! >= 50 * CELL && h.y <= 0) { this.through = true; w.cue('seagate', GATES.high.x); }
  }
  private gates(w: World) {
    if (this.cut >= 0 && this.cut < 999 && ++this.cut === STONE.falls) { w.cue('seagate', STONE.x, .8); w.cue('ground', STONE.x, .5); w.shake(7); w.say({ k: 'own', what: 'silt', x: STONE.x, z: -19 * CELL, y: 0, n: 2 }); }
    const want = { foot: this.cut >= STONE.falls ? 0 : 1, high: this.through || this.pools[2].top > LOCK.shuts ? 1 : 0, out: this.part === 'over' ? 0 : 1 };
    for (const k of ['foot', 'high', 'out'] as const) { const g = GATES[k], was = this.shut[k]; if (was === want[k]) continue; const now = Math.max(0, Math.min(1, was + Math.sign(want[k] - was) * DOOR.gate * .7 / g.h)); this.shut[k] = now; hangs(this.land.slab(k)!, g.h, 1 - now); if (now === 1 || now === 0) { w.cue('seagate', g.x, now ? .9 : 1.15); w.shake(3); } }
  }

  /* ---------- that thing ---------- */
  private bites(w: World, dmg: number, vx: number, vy: number) {
    const h = w.hero, s = this.swim; if (w.scene || w.over || s.soft > 0 || h.hp <= 0 || !s.on && h.y > 60) return false; s.soft = 48; h.hp -= deep(dmg > 9 ? dmg : Math.min(4, dmg), 'great', w.bright); s.air = Math.max(0, s.air - 7); s.held = false; h.vx = vx; h.vy = vy; h.freeze = 5; h.flash = 5;
    w.say({ k: 'spark', x: h.x, z: h.z, y: h.y + 28, dir: vx > 0 ? 1 : -1, kind: 'blood', big: dmg > 9 }); w.shake(dmg > 9 ? 9 : 4); w.kick(vx > 0 ? 1 : -1, 2.8 + dmg / 7); w.cue('seahurt', h.x); if (h.hp <= 0) h.hp = 0; w.set(h, h.hp > 0 ? 'hurt' : 'dying'); return true;
  }
  private lair(w: World, h: Actor) {
    const e = this.eel; if (this.part === 'way') { if (h.x > LAIR.x0 + 70 && h.x < LAIR.x1 && this.swim.on && h.at! + h.y < STANDS.lair - 60) { this.part = 'lair'; w.locked = w.up = true; e.begin(); w.cue('eelcry', LAIR.drain, .8); w.shake(8); } else return; }
    if (this.part !== 'lair') { return; } if (this.gone < 0) { e.fly(w, h); e.a.z = -LAIR.floor; if (this.gone < 0) return; e.comes(w); w.set(e.a, 'hung'); }
    // it has nothing left. Whoever he has cut loose comes up out of the deep, they hang themselves on it, and it goes down with them
    const t = ++this.gone; if (t < 150) e.drag(-1.1, 0); else e.drag(.1, Math.min(1.1, (t - 150) * .014)); if (t === 40) w.cue('seachoir', LAIR.drain, .9); if (t === 150) { w.set(e.a, 'dying'); w.cue('eelcry', LAIR.drain, .7); w.shake(7); e.a.hp = 0; } if (t > 300) { this.part = 'over'; w.locked = w.up = false; w.yard!.edge = true; w.cue('crelief', h.x, 1, .5); h.hp = Math.min(h.max, h.hp + 40); }
  }
  /** As long as it lives nobody gets out of its water. */
  holds(w: World, a: Actor) { if (this.part === 'lair' && a === w.hero && !w.over) a.x = a.lx = Math.max(LAIR.x0 + 14, Math.min(LAIR.x1 - 14, a.x)); }
  mind(w: World, a: Actor) { return a === this.eel.a || super.mind(w, a); }
}
export const lair = { strong: EEL.band * EEL.bands } as const;

export const CISTERN: Plan = {
  wide: 211 * CELL + 60, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'cold', rage: 0, line: 262, air: ['#6fa09a', .1], back: ['#bfe8de', .36, 'top'], echo: .4, beds: { gaol: .5, sea: .3 }, far: [['hchain', .5], ['creak', .5], ['gurgle', .4]],
  lamps: [], pieces: true, art: ['cistern-far', 'cistern-lock', 'cistern-lair', 'ward-cells', 'ward-den', 'cistern-thumb'], thumb: { still: 'cistern-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 4, begins: (w, part, intro) => new Cistern(w, part, intro),
};
