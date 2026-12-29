// The town that has sunk between the prison and the tower that burns. The water stands still in its streets, there is fog, and on every corner somebody has left a lantern on a pole.
// Nothing drives the raft: he throws his chain at the next lantern and hauls (skiff.ts). Where the raft fits through and he doesn't he goes over the roofs and lands on it on the other side; where a gate is down he dives under the wall; where a house leans over the way he takes from under it what still holds it.
// Some lights lie low on the water and have teeth. And the last lantern hangs on a forehead (gullet.ts).
// The boy is in urchin.ts, how he swims in swim.ts, what it all looks like in awash.ts.
import { Gullet, type Perch as Stack } from './gullet';
import { DOOR, hangs } from './keys';
import { CELL } from './land';
import { Level, type Foe, type Site } from './level';
import { RAFT, Skiff } from './skiff';
import type { Plan, Rival } from './stretch';
import { AIR, Swim, type Pool } from './swim';
import { Urchin } from './urchin';
import type { Actor, Pad, World } from './world';

const LEFT = -16, COLS = 278, QUAY = 12, JETTY = 13;
export const SEA = 10 * CELL;
const PLACE: Site['boxes'] = [
  [LEFT, COLS, 0, 1], [LEFT, 0, 0, QUAY],
  // the first houses, a gallery between them, and the low bridge the raft fits under
  [33, 42, 1, 18, ':'], [32, 43, 18, 19], [42, 45, 15, 16, '='], [46, 52, 13, 14], [53, 56, 16, 17, '='], [57, 66, 1, 20, ':'], [56, 67, 20, 21],
  // the wall of the town: the way for boats with its gate, the drain under it, and the room of the winch over it
  [96, 100, 4, 6], [100, 108, 0, 34], [100, 108, 6, 14, ' '], [92, 114, 0, 1], [96, 100, 0, 1], [100, 108, 1, 4, ' '], [108, 114, 4, 6], [101, 108, 25, 30, ' '],
  [108, 113, 12, 13, '='], [112, 116, 15, 16, '='], [108, 111, 18, 19, '='], [112, 116, 21, 22, '='],
  // behind the wall: a landing with two of them, the house that leans over the way, and a square
  [118, 123, 12, 13, '='], [156, 163, 1, 17, ':'], [155, 164, 17, 18], [152, 155, 14, 15, '='], [167, 173, 12, 13, '='],
  // the last arch, the jetty with the fire, and where there is no town any more
  [177, 183, 16, 40], [177, 183, 1, 16, ':'], [184, 191, 12, 13, '='], [268, COLS, 0, QUAY],
];
/** The street is seen from always the same height, unless he dives. */
const LINE = 108;
const ROOMS: Site['rooms'] = [{ x0: 216, x1: 248, y0: 4, y1: 24, low: LINE }, { x0: LEFT, x1: 95, y0: 8, y1: 40, low: LINE }, { x0: LEFT, x1: 95, y0: -1, y1: 20 }, { x0: 95, x1: 117, y0: -1, y1: 36 }, { x0: 117, x1: 216, y0: 8, y1: 40, low: LINE }, { x0: 117, x1: COLS, y0: -1, y1: 20 }, { x0: 248, x1: COLS, y0: 4, y1: 24, low: LINE }];
/** The lanterns: where, and how high. In fields. */
export const POSTS: readonly (readonly [x: number, y: number])[] = [[21, 17], [36, 15.6], [56.4, 19], [73, 17], [89, 17], [122.6, 17], [128.2, 18.4], [148, 19], [162, 15.6], [176, 17.6], [187.4, 15.6], [202, 17.4], [217, 17]];
/** And the last one, which isn't one. */
export const LURE = { x: 232 * CELL, y: 334 } as const;
/** Where he begins: on the quay, beside the winch, and at the fire on the jetty. In fields. */
export const BEGINS = [[-9, QUAY], [104.4, 25], [184.8, JETTY]] as const;
export const HEARTHS = [{ x: 105.6, y: 25 }, { x: 186.2, y: JETTY }] as const;
export const STARS = [{ x: 64 * CELL, y: 21 * CELL + 28 }, { x: 110.4 * CELL, y: 2 * CELL }, { x: 160 * CELL, y: 18 * CELL + 28 }] as const;
const FOES: readonly Foe[] = [
  { who: 'fisher', x: 49, y: 14, face: -1, way: 1 }, { who: 'whaler', x: 61, y: 21, face: -1, way: 2 }, { who: 'fisher', x: 110.6, y: 13, face: 1 }, { who: 'bearer', x: 120, y: 13, face: -1 }, { who: 'whaler', x: 161, y: 18, face: -1, way: 1 }, { who: 'fisher', x: 169, y: 13, face: -1 }, { who: 'bearer', x: 171.4, y: 13, face: -1 },
  { who: 'lurer', x: 64, y: 10, face: -1, way: 5 }, { who: 'lurer', x: 81, y: 10, face: -1, way: 5 }, { who: 'lurer', x: 131, y: 10, face: -1, way: 4 }, { who: 'lurer', x: 169, y: 10, face: -1, way: 6 }, { who: 'lurer', x: 179, y: 10, face: -1, way: 4 },
];
/** The gate in the wall, and the rope up there that holds its weight. */
export const GATE = { x: 101.4 * CELL, at: 6 * CELL, h: 8 * CELL } as const, WINCH = { x: 102.6 * CELL, y: 25 * CELL + 34 } as const;
/** The house that leans over the way, how far it goes down, how slowly, and the beam under water that still holds it. */
export const HOUSE = { x: 137 * CELL, w: 7 * CELL, top: 24 * CELL, low: 8.6 * CELL, lasts: 210, prop: { x: 135.2 * CELL, y: 4 * CELL }, blows: 3 } as const;
/** The place where it hunts: from where to where, and the two chimneys. The iron quay behind it. */
export const ARENA = { x0: 216 * CELL, x1: 248 * CELL, stacks: [219.6 * CELL, 244.4 * CELL], top: 270 } as const, SHORE = 268 * CELL;
/** So long the lantern hangs quietly over them before its eyes open, and so long until it falls on them. */
export const OPENS = { eyes: 70, mouth: 150, falls: 214 } as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 40, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: -999, gaps: [], pools: [], rings: [], rotten: [], stars: STARS, hearths: HEARTHS, thorns: [], strong: { lurer: 30, fisher: 38, whaler: 34, bearer: 60 }, nests: [{ x: 139, y: 27.4, face: -1, lo: 9, hi: 24, x0: 122, x1: 150 }, { x: 144, y: 25.6, face: -1, lo: 9, hi: 24, x0: 126, x1: 156 }] };
/** How far his chain reaches, and how far the end of the raft comes in under whoever hauls it to himself. How soon small lights come at him, and how far beside the wood they wait. */
const CASTS = { far: RAFT.reach, under: 46 } as const, LURKS = { off: 46, sees: 300, bites: 88, pause: 70 } as const;

export class Tideway extends Level {
  readonly pools: readonly Pool[]; readonly swim: Swim; readonly skiff: Skiff; readonly imp: Urchin; readonly beast: Gullet; readonly rival: Rival; readonly stacks: Stack[];
  /** How far the gate is down. Ticks since the rope was cut, -1: it holds. */ readonly shut = { gate: 1 }; rope = -1; /** How many blows the beam has had, and ticks since it broke. */ blows = 0; broken = -1; private hitAt = -99;
  part: 'way' | 'bait' | 'fight' | 'over' = 'way'; since = 0; /** He has thrown his chain at the last lantern. */ baited = false; /** How much of the beast can be seen in the fog: its eyes, and all of it. 0 to 1. */ eyes = 0; seen = 0; /** The boy carries its light. */ carries = false;
  /** He has hauled at least once. */ knows = false; private seat = -22; private carried = 0;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, { ...SITE, rooms: ROOMS.map(r => ({ ...r })) }); const l = this.land; this.pools = [{ x0: LEFT, x1: COLS, y0: 0, y1: 24, top: SEA }]; this.swim = new Swim(this.pools);
    this.skiff = new Skiff([6.6, 89, 187.4][part] * CELL, SEA, (...q) => this.slab(...q)); l.slabs.push(this.skiff.slab);
    const g = this.slab('gate', GATE.x - DOOR.thick / 2, DOOR.thick, GATE.at + GATE.h, GATE.h, false); g.bare = true; l.slabs.push(g); if (part > 1) { this.rope = 999; this.shut.gate = 0; this.broken = 999; } hangs(g, GATE.h, 1 - this.shut.gate);
    const top = this.broken < 0 ? HOUSE.top : HOUSE.low, r = this.slab('house', HOUSE.x, HOUSE.w, top, top, false); r.bare = true; l.slabs.push(r); const q = this.slab('prop', HOUSE.prop.x - 9, 18, 122, 102, false); q.bare = true; q.on = this.broken < 0; l.slabs.push(q);
    this.stacks = ARENA.stacks.map((x, i) => { l.slabs.push(this.slab('stack' + i, x - 34, 68, ARENA.top, 10, true)); return { x, top: ARENA.top, gone: -1 }; });
    this.imp = new Urchin(w, this.skiff.mid + this.seat, this.skiff.slab.top, 1); this.rides();
    this.beast = this.rival = new Gullet(w, this.skiff, { x0: ARENA.x0, x1: ARENA.x1, sea: SEA, perches: this.stacks }, LURE.x); this.beast.a.y = 0; w.set(this.beast.a, 'glare');
    this.begins(part); for (const a of w.actors) if (a.who === 'lurer') this.floats(a); l.sees(w, true);
  }
  get guest() { return this.imp.a; }
  get swims() { return this.swim.on; }
  get air() { return this.swim.on || this.swim.air < AIR.most ? this.swim.air : null; }
  wades(w: World, a: Actor, p: Pad) { if (!this.swim.leads(w, a, p)) return false; this.holds(w, a); return true; }
  wet(_x: number, at: number) { return at < SEA - 4; }
  sea(_x: number) { return SEA; }
  protected reaches(h: Actor, i: number) { const x = h.x / CELL; return i === 1 ? x > 102 && x < 109 && h.at === 25 * CELL : i === 2 && x > 183 && x < 192 && h.at === JETTY * CELL; }
  tune(w: World): readonly [string, number, number] { return this.part === 'fight' ? [w.phase === 2 ? 'boss2' : 'boss', 1, 0] : this.part === 'bait' ? ['', 1, 1] : ['theme', w.hero.x > 192 * CELL ? 0 : this.swim.on ? .3 : .5, 4]; }
  hum(w: World) { const under = this.swim.on && !this.swim.breathes, out = w.hero.x > 192 * CELL; return { sunk: under ? 1 : 0, sea: under ? 0 : out ? .5 : .3, wind: under ? 0 : out ? .25 : .12, drag: this.rope >= 0 && this.shut.gate > 0 ? .8 : 0 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const h = w.hero; this.since++; this.birds.tick(w); this.finds(w); this.gate(w); this.leans(w); this.blade(w, h);
    const s = this.skiff, go = s.tick(w, this.land, (q, x, top) => this.moves(q, x, top), w.actors.filter(a => a.who !== 'angler' && a.who !== 'lurer')); if (go && s.bears(h) && this.land.blocked(h.x, h.at! + 1)) { h.x -= go; h.lx = h.x; } // what the raft fits under he doesn't
    this.imp.a.x += go; this.imp.a.at = s.slab.top; this.imp.a.z = -s.slab.top; this.imp.tick(); this.carried = go;
    this.hunts(w, h); for (const a of w.actors) if (a.who === 'lurer') this.floats(a); this.drowns(w); if (this.part === 'over') this.drifts(w, h); if (h.x > SHORE + 7 * CELL && h.at === QUAY * CELL && this.part === 'over') w.yard!.edge = true;
  }
  /** Whoever falls into it here doesn't come up again, but for him and for what lives in it. */
  private drowns(w: World) { for (const a of w.actors) if (a !== w.hero && a.who !== 'angler' && a.who !== 'lurer' && !a.gone && a.at! + a.y < SEA - 14) { a.gone = true; a.hp = 0; w.cue('seaplunge', a.x); w.say({ k: 'own', what: 'splash', x: a.x, z: -SEA, y: 0, n: 2 }); w.rage = Math.min(100, w.rage + 8); } }

  /* ---------- the chain ---------- */
  /** What his chain could take hold of from here: a lantern ahead while he stands on the raft, a light on the water, what hangs over the beast's eyes, and from anywhere else the raft itself. */
  hung(w: World, h: Actor): { x: number; y: number; pulls: () => void } | null {
    if (h.y > 0) return null; const s = this.skiff, on = s.bears(h), y = h.at! + 50, b = this.beast, ahead = (x: number, far: number) => (x - h.x) * h.face > 8 && Math.abs(x - h.x) < far;
    if (this.part === 'fight') {
      const q = b.light(h.x, h.face, 300); if (q) return { x: q.x, y: SEA + 40, pulls: () => this.picks(w, q) }; const lamp = b.lamp(w); if (lamp && Math.abs(lamp.x - h.x) < 300 && (lamp.x - h.x) * h.face > -46) return { ...lamp, pulls: () => b.torn(w) };
      if (on) { const i = this.stacks.findIndex(q => q.gone < 0 && ahead(q.x, 420)); if (i >= 0) { const q = this.stacks[i]; return { x: q.x, y: q.top + 14, pulls: () => s.hauls(q.x + (i ? -1 : 1) * (RAFT.wide / 2 + 46)) }; } }
    }
    const fish = w.actors.filter(a => a.who === 'lurer' && a.hp > 0 && a.move === 'walk' && ahead(a.x, 220)).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0];
    if (on && this.part === 'way') {
      const posts = [...POSTS.map(([x, v], i) => ({ x: x * CELL, y: v * CELL, i })), { x: LURE.x, y: LURE.y, i: -1 }].filter(q => ahead(q.x, CASTS.far) && Math.abs(q.x - s.mid) > 26 && this.land.clear(h.x, y, q.x, q.y) && this.open(h.x, q.x)).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x)), q = posts[0];
      if (q && (!fish || Math.abs(q.x - h.x) < Math.abs(fish.x - h.x))) return { x: q.x, y: q.y, pulls: () => { s.hauls(q.x); this.knows = true; if (q.i < 0) this.baited = true; } };
    }
    if (fish) return { x: fish.x + fish.face * 26, y: SEA + 16, pulls: () => this.lands(w, fish) };
    if (on) return null; const near = h.x < s.mid ? s.lo : s.hi; if (!ahead(near, CASTS.far) || !this.land.clear(h.x, h.at! + 14, near, s.slab.top + 12) || !this.open(h.x, near)) return null;
    return { x: near, y: s.slab.top + 8, pulls: () => s.hauls(h.x + (near > h.x ? 1 : -1) * (RAFT.wide / 2 - CASTS.under)) };
  }
  /** Neither the gate nor the house stands between these two. */
  private open(x: number, u: number) { const cuts = (q: number) => (x - q) * (u - q) < 0; return !(this.shut.gate > .3 && cuts(GATE.x)) && !(this.broken < HOUSE.lasts * .8 && cuts(HOUSE.x + HOUSE.w / 2)); }
  /** A small one comes flying out of the water and lies on the wood before him. */
  private lands(w: World, a: Actor) { const h = w.hero; a.y = 12; a.vy = 6.2; a.vx = (h.x + h.face * 34 - a.x) / 34; a.wait = 90; w.set(a, 'thrown'); w.cue('nhurt', a.x); w.cue('emerge', a.x, 1.3, .7); w.say({ k: 'own', what: 'splash', x: a.x, z: -SEA, y: 0, n: 2 }); }
  /** One of three lights: its own one, or one of the small ones. */
  private picks(w: World, q: { x: number; its: boolean }) { if (this.beast.picks(w, q)) return; const a = w.person('lurer', q.x, 0, q.x > w.hero.x ? -1 : 1, 24); this.land.stands(a, q.x, SEA); this.posts.set(a.id, { from: -999, x: q.x, way: 60, dir: 1, saw: 0, rest: 0 }); w.actors.push(a); this.lands(w, a); }

  /* ---------- the small lights ---------- */
  /** They lie at the skin of the water, or on the wood when they have leapt too far. */
  private floats(a: Actor) { const s = this.skiff, feet = a.at! + a.y, on = a.x > s.lo - 4 && a.x < s.hi + 4 && feet > SEA + 2, base = on ? s.slab.top : SEA - 3; a.y = Math.max(0, feet - base); a.at = base; a.z = -base; if (a.y <= 0) { a.vy = Math.max(0, a.vy); if (a.move === 'thrown') { a.vx = 0; this.w.set(a, on ? 'open' : 'drag'); this.w.cue(on ? 'nslap' : 'plop', a.x); } } if (a.hp <= 0 && !on) a.y = 0; }
  mind(w: World, a: Actor) {
    if (a.who !== 'lurer') return a === this.beast.a || super.mind(w, a); const h = w.hero, s = this.skiff, p = this.posts.get(a.id), out = a.x < s.mid ? -1 : 1;
    if (a.move === 'drag') { if (a.x > s.lo - LURKS.off && a.x < s.hi + LURKS.off) { a.x += out * 1.7; a.face = out as 1 | -1; } a.wait = LURKS.pause; return true; }
    if (a.move === 'lunge') { if (!w.beat(a) && w.into(a) < 15) a.face = h.x > a.x ? 1 : -1; return true; } if (a.move !== 'walk') return true;
    const sees = h.hp > 0 && this.part !== 'over' && Math.abs(h.x - a.x) < LURKS.sees && h.at! + h.y < SEA + 110, side = a.x < s.mid ? s.lo - LURKS.off : s.hi + LURKS.off, inside = a.x > s.lo - LURKS.off && a.x < s.hi + LURKS.off;
    const goal = inside ? side : !sees ? (p ? p.x + Math.sin(this.t / 90 + a.id) * p.way : a.x) : s.bears(h) ? side : h.x + (a.x < h.x ? -1 : 1) * 60, d = goal - a.x; a.x += Math.sign(d) * Math.min(Math.abs(d), inside ? 3.4 : sees ? 1.5 : .6); if (Math.abs(d) > 3) a.face = d > 0 ? 1 : -1; if (sees && Math.abs(h.x - a.x) < 130) a.face = h.x > a.x ? 1 : -1;
    if (sees && a.wait <= 0 && !inside && Math.abs(h.x - a.x) < LURKS.bites && !w.actors.some(o => o !== a && o.who === 'lurer' && o.move === 'lunge')) { a.wait = LURKS.pause + (a.id % 3) * 24; w.set(a, 'lunge'); } return true;
  }

  /* ---------- the gate, and the house ---------- */
  private blade(w: World, h: Actor) {
    const hit = w.now(h).hit; if (!hit || h.freeze > 0) return; const y = h.at! + h.y + 30, meets = (x: number, at: number, r = 44) => { const d = (x - h.x) * h.face; return d > hit.from - 14 && d < hit.to + 14 && Math.abs(y - at) < r; };
    if (this.rope < 0 && meets(WINCH.x, WINCH.y)) { this.rope = 0; h.freeze = 5; w.cue('chainsnap', WINCH.x, .8); w.cue('chaul', WINCH.x, .7); w.shake(5); w.say({ k: 'own', what: 'rope', x: WINCH.x, z: -WINCH.y, y: 0, n: 1 }); }
    if (this.broken < 0 && this.t - this.hitAt > 22 && meets(HOUSE.prop.x, HOUSE.prop.y, 60)) { this.hitAt = this.t; h.freeze = 5; this.blows++; w.cue('wood', HOUSE.prop.x, .6); w.cue('creak', HOUSE.prop.x, .6); w.shake(3 + this.blows * 2); w.say({ k: 'own', what: 'prop', x: HOUSE.prop.x, z: -y, y: 0, n: this.blows }); if (this.blows >= HOUSE.blows) { this.broken = 0; this.land.slab('prop')!.on = false; w.cue('splint', HOUSE.prop.x, .7); w.cue('ground', HOUSE.x + 60, .6); w.shake(12); for (const q of w.actors) if (q.who === 'shrike') q.wait = 0; } }
    if (this.part === 'fight') { const q = this.beast.light(h.x, h.face, hit.to + 24); if (q && h.at! + h.y < SEA + 60) { h.freeze = 5; this.picks(w, q); } }
  }
  private gate(w: World) {
    if (this.rope >= 0 && this.rope < 999) { if (++this.rope === 34) { w.cue('seaplunge', WINCH.x, .7); w.cue('dclang', WINCH.x, .6); w.shake(7); } } const want = this.rope > 20 ? 0 : 1, was = this.shut.gate; if (was === want) return;
    const now = Math.max(0, was - DOOR.gate * .55 / GATE.h); this.shut.gate = now; hangs(this.land.slab('gate')!, GATE.h, 1 - now); if (now === 0) { w.cue('seagate', GATE.x, 1.1); w.shake(4); }
  }
  /** With nothing under it the house goes where the others have gone, and what it presses away lifts the raft. */
  private leans(w: World) {
    if (this.broken < 0 || this.broken > 900) return; const s = this.land.slab('house')!, n = ++this.broken, k = Math.min(1, Math.max(0, (n - 24) / HOUSE.lasts)), top = HOUSE.top + (HOUSE.low - HOUSE.top) * k * k * (3 - 2 * k); s.dy = top - s.top; s.top = top; s.h = top; if (n < HOUSE.lasts + 30) { if (n % 16 === 0) { w.shake(3 + 6 * Math.sin(k * Math.PI)); w.cue('rfall', HOUSE.x + w.rand() * HOUSE.w, .7 + w.rand() * .4, .7); w.say({ k: 'own', what: 'sinks', x: HOUSE.x + HOUSE.w / 2, z: -SEA, y: 0, n: Math.round(k * 9) }); } if (n % 50 === 10) w.cue('seasurge', HOUSE.x, .7, .7); this.skiff.v -= .016 * Math.sin(k * Math.PI) * (this.skiff.mid < HOUSE.x ? 1 : -1); if (n % 40 === 0) this.skiff.sways(3, .03 * (n % 80 ? 1 : -1)); const h = w.hero; if (this.swim.on && Math.abs(h.x - HOUSE.x - HOUSE.w / 2) < 260 && k > .1 && k < .95) h.vy -= .02; }
    if (n > HOUSE.lasts + 60) this.broken = 999;
  }

  /* ---------- the boy ---------- */
  /** He sits where the raft carries him, points ahead, rows a little, and lies down where it gets low. */
  private rides() {
    this.imp.now({ until: w => {
      const a = this.imp.a, h = w.hero, s = this.skiff, l = this.land; if (this.imp.afraid) return false; if (this.part === 'fight') { if (a.move !== 'cower') w.set(a, 'cower'); const x = s.mid + (this.beast.a.x > s.mid ? -22 : 22); a.x += Math.max(-1.4, Math.min(1.4, x - a.x)); return false; }
      const lies = (x: number) => l.cell(Math.floor(x / CELL), Math.floor((s.slab.top + 34) / CELL)) === '=', low = lies(a.x) || lies(a.x + 30 * Math.sign(this.carried || 1)) || l.blocked(a.x + 30 * Math.sign(this.carried || 1), s.slab.top + 26, 14, 26) || l.blocked(a.x, s.slab.top + 26, 14, 26), fast = Math.abs(s.v) > .8, fish = w.actors.some(q => q.who === 'lurer' && q.hp > 0 && Math.abs(q.x - a.x) < 170), gone = !s.bears(h) && !this.swim.on && Math.abs(h.x - a.x) > 330;
      const want = this.part === 'bait' ? this.since < OPENS.eyes ? 'listen' : 'gapes' : low ? 'cower' : fish && this.t % 240 < 60 ? 'start' : this.baited && this.part === 'way' ? 'point' : fast ? 'row' : gone ? this.t % 300 < 40 ? 'whistle' : 'listen' : 'idle'; if (a.move !== want) { a.move = ''; w.set(a, want); }
      if (fast) a.face = s.v > 0 ? 1 : -1; else if (Math.abs(h.x - a.x) > 12) a.face = this.baited ? 1 : h.x > a.x ? 1 : -1; const seat = s.mid + this.seat; if (Math.abs(a.x - seat) > 2) a.x += Math.sign(seat - a.x) * .8; return false;
    } });
  }

  /* ---------- what lives there ---------- */
  private to(p: Tideway['part']) { this.part = p; this.since = 0; }
  private hunts(w: World, h: Actor) {
    const b = this.beast, s = this.skiff;
    if (this.part === 'way') { this.eyes = 0; if (h.x > 226 * CELL && Math.abs(s.mid - LURE.x) < 12 && Math.abs(s.v) < .6 && h.hp > 0) { this.to('bait'); w.locked = true; w.quiet = true; w.cue('creak', s.mid, .7, .5); for (const a of w.actors) if (a.who === 'lurer') a.gone = true; } }
    if (this.part === 'bait') {
      const t = this.since; s.goal = null; s.v *= .9; if (t === OPENS.eyes - 26) w.cue('gurgle', LURE.x, .6); this.eyes = Math.max(0, Math.min(1, (t - OPENS.eyes) / 26)); if (t === OPENS.eyes) w.cue('oshade', LURE.x, .7); if (t === OPENS.mouth) { w.cue('mawopen', LURE.x, .8); w.cue('emerge', LURE.x, .7); w.shake(8); s.sways(4, .04); } this.seen = Math.max(0, Math.min(1, (t - OPENS.mouth + 20) / 44));
      if (t >= OPENS.falls) { this.seen = 1; w.quiet = false; w.up = true; this.to('fight'); s.pen = [ARENA.x0 + 100, ARENA.x1 - 100]; b.begins(w); w.rage = Math.max(w.rage, 30); }
    }
    if (this.part === 'fight' || this.part === 'over') this.seen = 1; b.fly(w);
  }
  mounted() { return null; }
  /** It has nothing left. */
  wins(w: World) { if (this.part !== 'fight') return; this.to('over'); this.skiff.pen = null; w.up = false; w.locked = false; for (const a of w.actors) if (a.who === 'lurer') a.gone = true; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); }
  /** What is left of the raft goes on, and beside it, with its belly up, goes the beast. The boy has taken the lantern off it. */
  private drifts(w: World, h: Actor) {
    const s = this.skiff, b = this.beast, rooms = this.land.rooms as unknown as { x0: number; x1: number; y0: number; y1: number; low?: number }[]; if (b.a.move === 'belly' && rooms[0].x1 < COLS) rooms[0] = { x0: 216, x1: COLS, y0: 7, y1: 26, low: LINE }; if (b.a.move !== 'belly') return; if (b.a.move === 'belly' && b.over > 330 && !this.carries) { this.carries = true; w.cue('gchain', this.imp.a.x, 1.3); w.cue('plamp', this.imp.a.x); }
    if (this.carries && s.goal === null && Math.abs(s.hi - SHORE) > 20 && s.bears(h)) s.hauls(SHORE - 12 - (s.hi - s.mid)); if (s.v > 1.5) s.v = 1.5; b.a.x = b.a.lx = b.a.x + this.carried * .92;
  }
  holds(w: World, a: Actor) {
    if (a !== w.hero || w.over) return; const edge = this.part === 'way' && this.skiff.mid < 214 * CELL ? 220 * CELL : COLS * CELL; if (a.x > edge) a.x = a.lx = edge; if (this.part === 'bait' || this.part === 'fight') { const x = Math.max(ARENA.x0 + 16, Math.min(ARENA.x1 - 16, a.x)); if (x !== a.x) { a.x = a.lx = x; a.vx = 0; } }
  }
}

export const TIDEWAY: Plan = {
  wide: COLS * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'cold', rage: 0, line: 262, air: ['#aab6bc', .14], back: ['#eef0ea', .4, 'top'], echo: .3, beds: { sea: .4, wind: .15 }, far: [['creak', .5], ['gurgle', .4], ['wood', .24]],
  lamps: [], pieces: true, art: ['tideway-far', 'tideway-mist', 'tideway-loft', 'tideway-under', 'tideway-row', 'tideway-thumb', 'angler', 'lurer'], thumb: { still: 'tideway-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 3, begins: (w, part, intro) => new Tideway(w, part, intro),
};
