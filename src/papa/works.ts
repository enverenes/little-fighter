// The tower that burns. A quay under a launder that runs over, a gate that only the boy can hold, and behind it the place where they cast bells and hammers.
// Through the hall runs a river of iron, and beside it an old main with the sea in it: whoever lets it out can walk on what sets there (crust.ts). Whoever dives into the melt has a blade that burns, and only that opens what is sealed with lead.
// Then the one who is never warm (furnace.ts), with two of those valves over his head. Behind him the hammers go up through the whole tower on the count of three, and take along whoever stands on them (stamps.ts). On top sleeps the greatest of them (maul.ts), and when it breaks it takes the floor with it.
// The gate is in hoist.ts, what it all looks like is in soot.ts.
import { EMBER } from './flint';
import { Crust, CRUST, MELT, type Valve } from './crust';
import { GATE, Hoist, STONE, WHEEL } from './hoist';
import { DOOR, hangs } from './keys';
import { CELL, FLUNG } from './land';
import { Level, type Foe, type Site } from './level';
import { Maul } from './maul';
import type { Hit, Small } from './moves';
import { tooCold } from './scenes';
import { Stamps, STAMP, type Stamp } from './stamps';
import type { Plan } from './stretch';
import { Urchin } from './urchin';
import type { Actor, World } from './world';

const LEFT = -44, COLS = 210, HIGH = 62, QUAY = 12, LEDGE = 9, TOP = 36;
const PLACE: Site['boxes'] = [
  [LEFT, COLS, 0, HIGH], [LEFT, 24, 0, HIGH, ' '],
  // the quay, broken in two places, and a stack of casks under the stone on its chain
  [LEFT, -31, 0, QUAY], [-27, -16, 0, QUAY], [-12, 24, 0, QUAY], [8, 12, 14, 15, '='],
  // through the wall, and the hall with the river
  [24, 44, QUAY, 18, ':'], [44, 94, 1, 40, ' '], [44, 49, 0, QUAY], [49, 53, 0, LEDGE], [62, 68, 0, LEDGE], [84, 94, 0, LEDGE], [72, 79, 15, 16, '='], [88, 92, 17, 18, '='],
  [94, 104, LEDGE, 14, ':'],
  // his room
  [104, 136, LEDGE, 27, ' '], [107, 113, 12, 13, '='], [127, 133, 12, 13, '='], [117, 123, 15, 16, '='], [136, 140, LEDGE, 14, ':'],
  // the hammers, one over the other
  [140, 172, LEDGE, 58, ' '], [155, 172, 17, 18], [140, 158, 26, 27], [155, 172, 35, 36], [172, 176, TOP, 41, ':'],
  // where the greatest hangs, and what is under it
  [176, 208, TOP, 56, ' '], [184, 200, 4, TOP, ' '],
];
const ROOMS: Site['rooms'] = [{ x0: 0, x1: 32, y0: 6, y1: 40, low: 140 }, { x0: LEFT, x1: 0, y0: 5, y1: 40, low: 120 }, { x0: 104, x1: 136, y0: 6, y1: 27, low: 124 }, { x0: 32, x1: 104, y0: 2, y1: 40 }, { x0: 136, x1: 176, y0: 6, y1: 58 }, { x0: 176, x1: 208, y0: 34, y1: 56, low: 690 }, { x0: 176, x1: 208, y0: 4, y1: 36 }];
/** Where he begins: on the quay, behind the gate, before the fire, under the hammers, and before the greatest of them. */
export const BEGINS = [[-40, QUAY], [45.4, QUAY], [97, LEDGE], [141.4, LEDGE], [177.6, TOP]] as const;
export const HEARTHS = [{ x: 47.4, y: QUAY }, { x: 98.6, y: LEDGE }, { x: 143, y: LEDGE }, { x: 169, y: TOP }] as const;
const FOES: readonly Foe[] = [{ who: 'fisher', x: -21.6, y: QUAY, face: -1, way: 1.4 }, { who: 'whaler', x: -17.6, y: QUAY, face: -1, way: 1 }, { who: 'fisher', x: -8, y: QUAY, face: -1, way: 2 }, { who: 'ladler', x: 66, y: LEDGE, face: -1, way: 1 }, { who: 'ladler', x: 76, y: 16, face: -1, way: 1.6 }, { who: 'husk', x: 87.6, y: LEDGE, face: -1, way: 1.4 },
  { who: 'husk', x: 158, y: LEDGE, face: -1, way: 2 }, { who: 'ladler', x: 168.6, y: 18, face: -1, way: 1 }, { who: 'jailer', x: 144.4, y: 27, face: 1, way: 1 }, { who: 'ladler', x: 142.4, y: 27, face: 1 }];
export const STARS = [{ x: 74 * CELL, y: 16 * CELL + 28 }, { x: 170 * CELL, y: LEDGE * CELL + 28 }] as const;
/** How high the melt stands. */ export const LEVEL = 124;
const SITE: Site = { left: LEFT, cols: COLS, high: HIGH, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: 150, gaps: [], pools: [], rings: [], rotten: [], stars: STARS, hearths: HEARTHS, thorns: [], strong: { ladler: 34, husk: 60, jailer: 44, whaler: 34 }, nests: [] };
/** The valves over the river and those over him. */
export const VALVES: readonly Valve[] = [{ x: 51.6 * CELL, y: 11 * CELL, from: 53 * CELL, to: 62 * CELL }, { x: 91.2 * CELL, y: 19.6 * CELL, from: 68 * CELL, to: 84 * CELL }];
export const SHOWERS = [{ x: 110 * CELL, y: 14.7 * CELL, falls: 115 * CELL }, { x: 130 * CELL, y: 14.7 * CELL, falls: 125 * CELL }] as const, SHOWER = { half: 34, lasts: 110, fills: 760 } as const;
/** Where the launder over the quay runs over: how long until it does again, how long it drips before and how long it falls. */
export const LEAKS = [-23.4, -19, -6.4, -1.6].map(x => x * CELL), LEAK = { every: 250, drips: 48, falls: 34, half: 13, top: 27 * CELL } as const;
const SCALD: Hit = { dmg: 12, from: 0, to: 0, depth: 0, push: 3.4, lift: 2.6, stop: 6, shake: 5, breaks: true };
/** The ladle that travels over the river on its rail: between where and where its middle goes, how high its rim is, how wide it is and how long it takes there and back. */
export const LADLE = { from: 70.4 * CELL, to: 81.6 * CELL, top: 11.4 * CELL, w: 56, takes: 620 } as const;
/** The door that is sealed with lead, how high it is, and how many burning blows the lead takes. The door behind him who is cold. */
export const SEAL = { x: 94.6 * CELL, at: LEDGE * CELL, h: 5 * CELL, blows: 2 } as const, BEHIND = { x: 136.6 * CELL, at: LEDGE * CELL, h: 5 * CELL } as const;
/** His room: from where to where he goes, where he sits, from where on he feels that somebody warm is there, and his coal. */
export const HALL = { from: 104 * CELL, to: 136 * CELL, at: LEDGE * CELL, sits: 126 * CELL, feels: 112 * CELL, coal: [106.6 * CELL, 120 * CELL, 133.4 * CELL], life: 540 } as const;
/** The hammers: one before the way up, then one on each floor. */
export const HAMMERS: readonly Stamp[] = [{ x: 150 * CELL, w: 96, at: LEDGE * CELL, on: 0 }, { x: 163 * CELL, w: 96, at: 18 * CELL, on: 1 }, { x: 150 * CELL, w: 96, at: 27 * CELL, on: 2 }];
/** The room of the greatest: how far it goes, and the two small ones over the galleries. The floor under it. From where on it wakes. */
export const LOFT = { x0: 176.2 * CELL, x1: 207.8 * CELL, at: TOP * CELL, sides: [{ x: 179.6 * CELL, w: 64, at: 40 * CELL }, { x: 204.4 * CELL, w: 64, at: 40 * CELL }], floor: [184 * CELL, 200 * CELL], wakes: 181.4 * CELL } as const;

/** Somebody who comes while the boy turns: so long after the one before him, who, from where, and whether he goes for the boy. */
interface Call { readonly in: number; readonly who: Small; readonly from: 'quay' | 'gate'; readonly boy?: true }
const COMES: readonly (readonly Call[])[] = [
  [{ in: 60, who: 'fisher', from: 'quay', boy: true }, { in: 330, who: 'hound', from: 'quay', boy: true }, { in: 200, who: 'fisher', from: 'quay' }],
  [{ in: 40, who: 'hound', from: 'gate', boy: true }, { in: 260, who: 'fisher', from: 'quay', boy: true }, { in: 60, who: 'whaler', from: 'quay' }],
  [{ in: 40, who: 'ladler', from: 'gate' }, { in: 240, who: 'husk', from: 'gate', boy: true }, { in: 260, who: 'hound', from: 'quay', boy: true }, { in: 20, who: 'fisher', from: 'quay', boy: true }],
];
/** How fast each of them goes for the boy, how near he may come until the boy lets go, and from how near the man takes his mind off him. */
const PACE: Partial<Record<Small, number>> = { fisher: 1.05, hound: 1.9, husk: .8 }, GRIPS = 44, MINDS = 74;

export class Works extends Level {
  readonly hoist: Hoist; readonly crust: Crust; readonly stamps: Stamps; readonly maul: Maul; readonly imp: Urchin; readonly rival: Maul;
  /** How far each door is down. */ readonly shut = { seal: 1, behind: 1 }; /** How many burning blows the lead has had, and since when it is gone. When somebody struck it with a cold blade last. */ lead = 0; melted = -1; cold = -999;
  /** For each valve over his room: ticks since it was opened. */ readonly rains = [-1, -1];
  /** What is going on: on the quay, at the wheel, inside, the cold one, the hammers, the greatest, and after it. */ part: 'way' | 'turns' | 'in' | 'cold' | 'maul' | 'over' = 'way'; since = 0;
  /** The boy has his hands on the wheel. */ turning = false; private calls: Call[] = []; private wait = 0; private readonly hunts = new Set<number>(); private struck = -99; private scalds = 0; private ride = 0;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land, slab = (...q: Parameters<Works['slab']>) => { const s = this.slab(...q); s.bare = !/^(stone|ladle|gal\d)$/.test(q[0]); l.slabs.push(s); return s; };
    const door = slab('gate', GATE.x - DOOR.thick / 2, DOOR.thick, GATE.at + GATE.h, GATE.h, false); this.hoist = new Hoist(door, slab('stone', STONE.x - STONE.w / 2, STONE.w, STONE.high, 40, true)); if (part) this.hoist.opens();
    this.crust = new Crust(VALVES, VALVES.map((v, i) => slab('crust' + i, v.from, v.to - v.from, LEVEL + CRUST.thick, CRUST.thick, false)), LEVEL);
    for (const [k, d] of [['seal', SEAL], ['behind', BEHIND]] as const) { const s = slab(k, d.x - DOOR.thick / 2, DOOR.thick, d.at + d.h, d.h, false); this.shut[k] = part > (k === 'seal' ? 1 : 2) ? 0 : 1; hangs(s, d.h, 1 - this.shut[k]); } if (part > 1) this.melted = 999;
    slab('ladle', LADLE.from - LADLE.w / 2, LADLE.w, LADLE.top, 30, true); this.stamps = new Stamps(HAMMERS, HAMMERS.map((s, i) => slab('stamp' + i, s.x - s.w / 2, s.w, s.at + STAMP.high + STAMP.block, STAMP.block, false)));
    const floor = this.slab('floor', LOFT.floor[0], LOFT.floor[1] - LOFT.floor[0], TOP * CELL, 20, false); floor.bare = true; l.slabs.push(floor); this.maul = this.rival = new Maul(w, slab('maul', 190 * CELL, 92, 0, 138, false), LOFT, LOFT.sides.map((s, i) => slab('gal' + i, i ? 201 * CELL : 176 * CELL, 7 * CELL, s.at, CELL, true)));
    this.imp = new Urchin(w, -38.4 * CELL, QUAY * CELL, 1); this.begins(part); this.sends(part); if (part) this.part = 'in'; if (part < 3) this.sits(w); l.lower = part === 1 ? 46 : 0; l.sees(w, true);
  }
  protected passed(f: { readonly x: number; readonly y: number }, part: number) { return part > 0 && (f.x < BEGINS[part][0] || part === 4); }
  protected reaches(h: Actor, i: number) { const x = h.x / CELL; return i === 1 ? x > 44.4 && x < 49 && h.at === QUAY * CELL : i === 2 ? x > 96 && x < 104 : i === 3 ? x > 140.4 && x < 146 && h.at === LEDGE * CELL && this.shut.behind < 1 : i === 4 && x > 176.4 && h.at === TOP * CELL; }
  get guest() { return this.imp.hidden ? null : this.imp.a; }
  sea(x: number) { return x < 24 * CELL ? SITE.sea : x > 44 * CELL && x < 94 * CELL ? LEVEL : -999; }
  wet(x: number, at: number) { return x < 24 * CELL && this.sea(x) > at + 4; }
  tune(w: World): readonly [string, number, number] { const a = w.stoker; return this.part === 'cold' && a ? [a.hp <= 0 || w.scene ? '' : w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 'maul' ? [w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 'turns' ? ['fight', .8, 1] : this.part === 'over' ? ['', 1, 1] : ['theme', .5, 3]; }
  hum(w: World) { const x = w.hero.x / CELL, out = x < 24; return { sea: out ? .5 : 0, wind: out ? .45 : .05, forge: out ? .3 : 1, gaol: x > 136 ? .5 : 0 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const h = w.hero, go = (s: Parameters<Level['moves']>[0], x: number, top: number) => this.moves(s, x, top); this.since++; this.birds.tick(w); this.finds(w); this.imp.tick(); this.leaks(w, h);
    if (this.part === 'way' || this.part === 'turns') this.wheel(w, h, go); this.crust.tick(w, go); this.blade(w, h); this.doors(w); this.travels(go); this.stamps.tick(w, this.t, go, s => Math.abs(h.x - s.x) < 420 && Math.abs(h.at! - s.at) < 260); this.showers(w); this.chill(w, h); this.maul.tick(w, go); this.loft(w, h); this.falls(w); const down = (h.x > 43 * CELL && h.x < 95 * CELL ? 46 : 0) - this.land.lower; this.land.lower += Math.sign(down) * Math.min(1.2, Math.abs(down)); this.land.stays = this.part === 'cold' ? HALL.from : this.part === 'maul' ? 176 * CELL : null;
  }
  private travels(go: (s: Parameters<Level['moves']>[0], x: number, top: number) => void) { const u = .5 - Math.cos(++this.ride / LADLE.takes * Math.PI * 2) / 2, s = this.land.slab('ladle')!; go(s, LADLE.from + (LADLE.to - LADLE.from) * u - LADLE.w / 2, LADLE.top); }
  /** Ticks since that place of the launder began to drip, or -1. */
  leak(i: number) { const t = (this.t + i * 83) % LEAK.every; return t < LEAK.drips + LEAK.falls + 30 ? t : -1; }
  private leaks(w: World, h: Actor) {
    for (const [i, x] of LEAKS.entries()) { const t = this.leak(i), at = QUAY * CELL; if (t < 0 || Math.abs(h.x - x) > 420) continue; if (t === LEAK.drips) w.cue('cpour', x, 1, .8); if (t === LEAK.drips + 6) { w.cue('lsplash', x); w.slag.burn(x, -at, 19, 130); }
      if (t > LEAK.drips + 2 && t < LEAK.drips + LEAK.falls) for (const a of w.actors) if (Math.abs(a.x - x) < LEAK.half && a.hp > 0 && a.at! + a.y < LEAK.top && !/^(thrown|floor|dying)$/.test(a.move) && !(a === h && (w.great || w.scene))) if (w.hurt(a, a === h ? SCALD : { ...SCALD, dmg: 40 }, { ...a, id: -1, who: 'ram', move: 'idle', struck: [] }, a.x < x ? -1 : 1)) w.cue('burnt', x); }
  }
  /** Whoever falls into the melt comes out of it again faster than he went in. */
  protected falls(w: World) {
    const h = w.hero; for (const a of w.actors) if (a !== h && !a.gone && a.x > 44 * CELL && a.x < 94 * CELL && a.at! + a.y < LEVEL - 8) { a.gone = true; a.hp = 0; w.cue('lsplash', a.x); w.cue('burnt', a.x, .8); w.say({ k: 'own', what: 'melts', x: a.x, z: -LEVEL, y: 0, n: 2 }); w.rage = Math.min(100, w.rage + 8); }
    if (h.x < 44 * CELL || h.x > 94 * CELL) { super.falls(w); return; } if (this.scalds > 0) this.scalds--; if (h.at! + h.y > LEVEL + 4 || h.vy > 0 || h.hp <= 0) return;
    const first = /^(dive|plunge)$/.test(h.move); h.y = LEVEL + 4 - h.at!; h.grip = undefined; h.off = FLUNG; w.rests(); w.cue('lsplash', h.x, first ? 1.1 : .9); w.say({ k: 'own', what: 'melts', x: h.x, z: -LEVEL, y: 0, n: first ? 3 : 2 });
    if (first) { h.vy = MELT.bounces; w.hot = EMBER.burns; w.cue('quench', h.x, 1.3); w.cue('ehit', h.x); w.shake(5); w.set(h, 'rise'); return; } h.hp -= MELT.costs; h.flash = 5; w.cue('burnt', h.x); w.shake(6); if (h.hp <= 0) { h.hp = 0; h.vy = 0; w.set(h, 'dying'); w.slow = 30; return; } h.vy = MELT.throws; this.scalds = 40; w.set(h, 'rise');
  }

  /* ---------- the gate ---------- */
  private wheel(w: World, h: Actor, go: (s: Parameters<Level['moves']>[0], x: number, top: number) => void) {
    const a = this.imp.a, wheel = WHEEL.x, there = Math.abs(a.x - wheel + 26) < 3; if (this.part === 'way') { if (there && h.x > 1.6 * CELL && h.at === QUAY * CELL) { this.part = 'turns'; this.since = 0; this.calls = [...COMES[0]]; this.wait = this.calls[0].in; } else { this.hoist.tick(w, false, go); return; } }
    const near = w.actors.some(q => q !== h && q.hp > 0 && !q.gone && Math.abs(q.x - a.x) < GRIPS && !/^(thrown|floor)$/.test(q.move)); this.turning = !near && !this.imp.afraid && this.since > 50; const was = this.hoist.notch; this.hoist.tick(w, this.turning, go);
    if (this.hoist.notch !== was) { if (this.hoist.notch < 3) { this.calls.push(...COMES[this.hoist.notch]); this.wait = Math.min(this.wait, COMES[this.hoist.notch][0].in); } else { this.part = 'in'; this.calls = []; w.cue('whistle', a.x); this.goesIn(); } }
    if (this.calls.length && w.actors.length < 5 && --this.wait <= 0) { const c = this.calls.shift()!, gate = c.from === 'gate', q = w.person(c.who, gate ? 30 * CELL : -1 * CELL, 0, gate ? -1 : 1, SITE.strong?.[c.who] ?? (c.who === 'hound' ? 18 : 38)); w.actors.push(q); this.land.stands(q, q.x, QUAY * CELL); w.set(q, 'walk'); if (c.boy) this.hunts.add(q.id); this.wait = this.calls[0]?.in ?? 0; }
  }
  /** They go for the boy, as long as the man doesn't stand in their way or hasn't struck them. */
  mind(w: World, a: Actor) {
    if (this.hunts.has(a.id) && this.part === 'turns') { const h = w.hero, b = this.imp.a, d = b.x - a.x; if (Math.abs(h.x - a.x) < MINDS && Math.abs(h.at! + h.y - a.at!) < 50) return false; if (a.move !== 'walk' && a.move !== 'stand') return false; a.face = d > 0 ? 1 : -1; if (Math.abs(d) < GRIPS - 14) { w.set(a, 'stand'); return true; } a.x += a.face * (PACE[a.who as Small] ?? 1); w.set(a, 'walk'); return true; }
    return super.mind(w, a);
  }

  /* ---------- what his blade does here ---------- */
  private blade(w: World, h: Actor) {
    const hit = w.now(h).hit; if (!hit || h.freeze > 0 || this.t - this.struck < 14) return;
    for (const [i, v] of VALVES.entries()) if (this.cuts(h, hit, v.x, v.y - 34) && this.crust.opens(w, i)) { this.struck = this.t; h.freeze = 4; w.cue('dclang', v.x, 1.2); w.shake(3); }
    for (const [i, v] of SHOWERS.entries()) if (this.rains[i] < 0 && this.cuts(h, hit, v.x, v.y - 34)) { this.struck = this.t; this.rains[i] = 0; h.freeze = 4; w.cue('dclang', v.x, 1.2); w.cue('quench', v.falls, .7); w.shake(3); w.say({ k: 'own', what: 'valve', x: v.x, z: -v.y, y: 0, n: 2 + i }); }
    if (this.melted < 0 && this.cuts(h, hit, SEAL.x, SEAL.at + 6)) { this.struck = this.t; h.freeze = 5; if (w.hot > 0) { this.lead++; w.cue('lsplash', SEAL.x, 1.2); w.cue('burnt', SEAL.x, .8, .6); w.shake(4); w.say({ k: 'own', what: 'lead', x: SEAL.x, z: -SEAL.at, y: 40, n: this.lead }); if (this.lead >= SEAL.blows) { this.melted = 0; w.cue('gchain', SEAL.x, .9); } } else { this.cold = this.t; w.cue('dclang', SEAL.x, .8); w.shake(2); w.say({ k: 'spark', x: SEAL.x - 10, z: -SEAL.at, y: 40, dir: -1, kind: 'iron', big: false }); } }
  }
  private doors(w: World) {
    if (this.melted >= 0 && this.melted < 999) this.melted++; const want = { seal: this.melted > 26 ? 0 : 1, behind: this.part === 'cold' || w.stoker && w.stoker.hp > 0 ? 1 : 0 };
    for (const [k, d] of [['seal', SEAL], ['behind', BEHIND]] as const) { const was = this.shut[k]; if (was === want[k]) continue; const now = Math.max(0, Math.min(1, was + Math.sign(want[k] - was) * DOOR.gate * .5 / d.h)); this.shut[k] = now; hangs(this.land.slab(k)!, d.h, 1 - now); if (now === want[k]) { w.cue('dclang', d.x, .7); w.shake(3); } else if (was === 1) w.cue('gchain', d.x, .8); }
  }

  /* ---------- the one who is never warm ---------- */
  private sits(w: World) { const a = w.stoker = w.spawn('stoker', HALL.sits, 0, -1, HALL.life); this.land.stands(a, HALL.sits, HALL.at); w.set(a, 'sit'); w.furnace.pile(HALL.coal, -HALL.at); }
  private chill(w: World, h: Actor) {
    const a = w.stoker; if (!a) return; if (this.part === 'in' && a.hp > 0 && h.x > HALL.feels && h.x < HALL.to && h.y <= 0 && h.hp > 0) { this.part = 'cold'; this.since = 0; w.locked = true; h.hp = Math.max(h.hp, Math.ceil(h.max * .8)); for (const q of w.actors) if (q !== h && q !== a && q.who !== 'ram' && q.x < HALL.to) q.gone = true; w.play(tooCold()); return; }
    if (this.part === 'cold' && !w.locked && !w.scene) { this.part = 'in'; this.since = 0; w.quiet = false; w.phase = 1; }
  }
  /** What the valves over him let down puts him out, wherever it finds him. It takes a while until they are full again. */
  private showers(w: World) {
    const a = w.stoker; for (const [i, v] of SHOWERS.entries()) { if (this.rains[i] < 0) continue; const t = ++this.rains[i]; if (t > SHOWER.fills) { this.rains[i] = -1; w.cue('creak', v.x, 1.3); continue; } if (t > SHOWER.lasts) continue; if (t % 18 === 0) w.cue('quench', v.falls, .8 + w.rand() * .3, .6);
      for (const p of w.slag.pools) if (Math.abs(p.x - v.falls) < SHOWER.half) p.life = Math.min(p.life, p.t + 12); if (t > 10 && a && a.hp > 0 && w.up && !w.scene && Math.abs(a.x - v.falls) < SHOWER.half + 16 && t % 34 === 12) this.douse(w, a); }
  }
  private douse(w: World, a: Actor) { const f = w.furnace; if (f.heat <= 0 && a.move === 'shiver') return; f.heat = Math.max(0, f.heat - 2); a.hp = Math.max(1, a.hp - 6); a.y = 0; a.vx = a.vy = 0; a.move = ''; w.set(a, 'hurt'); w.cue('quench', a.x, .6); w.shake(4); w.say({ k: 'own', what: 'douse', x: a.x, z: -HALL.at, y: 50, n: 2 }); }
  /** Nobody gets out of a room in which it isn't over yet. */
  holds(w: World, a: Actor) { if (this.part === 'cold' && (a === w.hero && !w.over || a === w.stoker)) a.x = a.lx = Math.max(HALL.from + 26, Math.min(HALL.to - 30, a.x)); if (this.part === 'maul' && a === w.hero && !w.over) a.x = a.lx = Math.max(176 * CELL + 30, Math.min(208 * CELL - 30, a.x)); }

  /* ---------- the greatest of them ---------- */
  private loft(w: World, h: Actor) {
    const m = this.maul, floor = this.land.slab('floor')!; if (this.part === 'in' && this.far === 4 && m.state === 'sleeps' && h.x > LOFT.wakes && h.hp > 0) { this.part = 'maul'; this.since = 0; w.locked = true; h.hp = Math.max(h.hp, Math.ceil(h.max * .8)); m.wakes(w); }
    if (this.part === 'maul' && m.state === 'broken') { this.part = 'over'; this.since = 0; w.locked = false; for (const q of w.actors) if (q.who === 'ram') q.hp = 0; }
    if (this.part !== 'over') return; if (m.t < 90 && m.t % 22 === 8) { w.cue('rcrack', m.a.x, .7 + m.t / 200); w.shake(4 + m.t / 20); } if (m.t === 90) { floor.on = false; w.cue('ground', m.a.x, .6); w.cue('rfall', m.a.x, .7); w.shake(18); w.say({ k: 'own', what: 'floor', x: (LOFT.floor[0] + LOFT.floor[1]) / 2, z: -TOP * CELL, y: 0, n: 9 }); }
    if (h.at! + h.y < 22 * CELL && h.x > 180 * CELL && !w.over) { w.over = true; w.say({ k: 'cleared' }); }
  }

  /* ---------- the boy ---------- */
  private sends(part: number) {
    const b = this.imp, past = (x: number) => (w: World) => w.hero.x > x * CELL, Q = QUAY * CELL;
    if (!part) { b.now({ until: past(-37.4), does: 'idle' }, { to: -31.6 * CELL }, { hops: -26 * CELL, at: Q, for: 30 }, { until: past(-28) }, { to: -16.6 * CELL }, { hops: -11 * CELL, at: Q, for: 30 }, { until: past(-15) }, { to: WHEEL.x - 26 }, { until: w => this.winds(w) }); return; }
    b.stands(-60 * CELL, Q); b.hidden = true; if (part === 1) this.goesIn(); else b.now({ until: () => false }); if (part > 1) b.hidden = true;
  }
  /** He turns until somebody comes too near. */
  private winds(w: World) { const a = this.imp.a, want = this.imp.afraid ? '' : this.part === 'way' ? 'idle' : this.turning ? 'pull' : 'cower'; a.face = 1; if (want && a.move !== want) { a.move = ''; w.set(a, want); } return this.part === 'in'; }
  /** He is through the gate before the man, and through the wall before both of them: there he sits beside the valve nobody else gets to, and turns it when the man stands at the river. */
  private goesIn() {
    const b = this.imp, from = b.hidden ? [] : [{ to: 43 * CELL }]; b.now(...from, { into: 60, x: 90 * CELL, at: 18 * CELL, face: -1 as const }, { until: w => {
      const h = w.hero, v = VALVES[1], a = b.a, wants = this.crust.t[1] < 0 && h.y <= 0 && h.at === LEDGE * CELL && (h.x > v.from - 90 && h.x < v.from + 10 || h.x < v.to + 60 && h.x > v.to - 10) && !this.melted_; if (b.afraid) return false;
      if (wants && a.move !== 'pull') { a.face = 1; a.move = ''; w.set(a, 'pull'); this.pulls = 0; } if (a.move === 'pull') { if (++this.pulls === 30) this.crust.opens(w, 1); if (this.pulls > 60) { a.face = -1; w.set(a, 'idle'); } return false; }
      const does = h.x > 60 * CELL && h.x < v.from && this.t % 200 < 40 ? 'whistle' : 'idle'; if (a.move !== does) { a.move = ''; w.set(a, does); } a.face = h.x > a.x ? 1 : -1; return h.x > 96 * CELL; } }, { into: 1e9, x: a0, at: 0 });
  }
  private pulls = 0; private get melted_() { return this.melted > 60 && this.w.hero.x > 84 * CELL; }
}
const a0 = -60 * CELL;

export const WORKS: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'hope', rage: 0, boy: true, line: 262, air: ['#6b5a4a', .1], back: ['#ffd9a0', .4, 'top'], echo: .3, beds: { forge: 1, wind: .1 }, far: [['gchain', .4], ['creak', .5], ['dclang', .3], ['uslam', .2]],
  lamps: [], pieces: true, art: ['works-far', 'works-hall', 'works-oven', 'works-well', 'works-loft', 'works-blaze', 'works-thumb', 'works-fire', 'works-maul'], thumb: { still: 'works-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 5, begins: (w, part, intro) => new Works(w, part, intro),
};
