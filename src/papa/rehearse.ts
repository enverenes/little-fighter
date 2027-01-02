// What he would be able to do is not told him: he sees himself do it, on the roofs where it all began, with everything that belongs to it. It is the game itself, played by a hand that knows the keys, over and over.
// boughs.ts shows a piece of it over the water. This file knows which keys, against whom, and from where one has to look.
import { REST, World, type Actor, type Arm, type Pad } from './world';
import { CELL } from './land';
import type { Level } from './level';
import { MOVES, type Who } from './moves';
import { Given } from './given';
import { forkOf, type Oath } from './sworn';

type Keys = readonly (readonly [from: number, to: number, keys: Partial<Pad>])[];
interface Piece {
  /** What he holds, if it isn't clear, what else he has to have sworn, and what he presses when. */ arm?: Arm; also?: readonly Oath[]; s: Keys; /** Ticks until it begins anew. */ n: number;
  /** How many there are, who, how far from him the first and each next one, whether they look the other way, and what they bear. */ foes?: number; who?: Who; dx?: number; gap?: number; back?: boolean; life?: number;
  /** He is in the air when it begins: how high, and how fast he rises. How much life he has. */ lift?: number; vy?: number; hp?: number;
  /** When the first of them strikes. */ hits?: readonly number[]; /** What he does without a key, and when. */ does?: readonly [number, string]; /** Where he stands in the picture, 0 to 1. */ at?: number;
}
const A = { attack: true }, on = (...l: number[]): Keys => l.map(t => [t, t + 2, A] as const), run = (to: number, t: number): Keys => [[4, to, { x: 1 }], [t, t + 2, { x: 1, ...A }]], row = (n: number, each: number): Keys => on(...Array.from({ length: n }, (_, i) => 30 + i * each));
const PIECES: Partial<Record<Oath, Piece>> = {
  breath: { s: [[52, 56, { x: 1, guard: true }], [94, 98, { x: -1 }], ...on(102, 120, 140)], n: 230, dx: 52, foes: 2, gap: 60, hits: [26], at: .3 }, counter: { s: [[30, 34, { x: 1, guard: true }], [42, 44, { x: 1, ...A }]], n: 130, dx: 150, at: .16 },
  ghost: { s: on(30), n: 130, dx: 50 }, wing: { arm: 'shard', s: on(8, 20, 32, 44, 56, 68, 80), n: 170, lift: 22, vy: 3, dx: 34, life: 900 },
  turned: { s: [[50, 66, { guard: true }]], n: 140, dx: 52, hits: [26] }, steady: { also: ['heavy'], s: [], does: [30, 'slam'], n: 150, dx: 56, hits: [8] }, blood: { s: row(4, 20), n: 170, dx: 50, hp: 30 }, rises: { s: on(120, 140), n: 220, dx: 52, hits: [30], hp: 4 },
  hook: { s: [[30, 46, { guard: true }], [34, 36, { guard: true, jump: true }]], n: 150, who: 'yoke', dx: 170, at: .2 }, whirl: { s: [[30, 46, { guard: true }], [34, 36, { guard: true, jump: true }]], n: 150, dx: 150, foes: 2, gap: -205, at: .36 },
  trail: { s: row(3, 20), n: 150, dx: 50 }, ring: { s: [], does: [30, 'knell'], n: 150, foes: 0, at: .5 },
  heavy: { s: [[30, 90, A]], n: 170, dx: 60 }, round: { s: on(30, 50, 72, 100), n: 200, dx: 50 }, kindled: { s: [[50, 66, { guard: true }], ...on(84, 102, 124)], n: 200, dx: 50, hits: [26] }, fifth: { also: ['round'], s: on(30, 50, 72, 100, 128, 150, 170), n: 280, dx: 50, at: .2 },
  twice: { s: [[14, 28, { jump: true }], ...on(31, 49)], n: 160, dx: 62, at: .34 }, spring: { s: [[2, 30, { z: 1 }], [4, 6, { z: 1, ...A }]], n: 140, lift: 80, dx: 8, at: .42 }, lunge: { also: ['twice'], s: run(40, 26), n: 130, dx: 150, at: .1 }, parting: { also: ['twice'], s: [...on(30), [46, 60, { x: -1 }], [50, 52, { x: -1, ...A }]], n: 140, dx: 46, at: .5 },
  tremor: { s: [[24, 110, A]], n: 180, dx: 58, foes: 3, gap: -96, at: .48 }, mill: { s: [[24, 160, A]], n: 260, dx: 60, foes: 2, gap: -110, at: .44 }, crush: { also: ['tremor'], s: on(20, 50, 90, 146), n: 230, dx: 56, at: .26 }, gather: { also: ['tremor'], s: on(20, 50, 78, 112, 142, 170), n: 260, dx: 56, at: .2 },
  sweep: { s: run(40, 22), n: 150, dx: 150, foes: 2, gap: 70, at: .1 }, pounce: { s: run(24, 22), n: 150, dx: 210, at: .1 }, bulwark: { also: ['sweep'], s: [[24, 100, { guard: true }], ...on(112)], n: 190, who: 'bearer', dx: 50, hits: [26] }, answer: { also: ['sweep'], s: on(30, 62), n: 170, dx: 54, hits: [12] },
  bleed: { s: on(20, 36, 50, 64), n: 260, dx: 46 }, numb: { s: on(30, 60, 76), n: 170, dx: 40, back: true }, burst: { also: ['bleed'], s: on(20, 36, 50, 64, 82), n: 190, dx: 46 }, swift: { also: ['bleed'], s: [...on(20, 36), [50, 52, { swap: true }], ...on(84)], n: 180, dx: 46 },
  four: { s: on(4, 16, 26, 36, 46), n: 130, lift: 20, vy: 4, dx: 32 }, hop: { s: on(3), n: 150, foes: 3, dx: 36, gap: 80, lift: 26, at: .12 }, flicker: { also: ['four'], s: [[24, 26, { guard: true, x: 1 }], [44, 46, { guard: true, x: 1 }], [50, 52, { guard: true, x: 1 }]], n: 130, foes: 0, at: .12 }, through: { also: ['four'], s: [[20, 46, { x: 1 }], [26, 28, { guard: true, x: 1 }]], n: 130, foes: 2, dx: 64, gap: 48, at: .14 },
};
/** Where he stands on the roofs, in cells: it is level to both sides for longer than one can see. */
const SPOT = [197, 24] as const, PAUSE = 14;

export class Rehearsal {
  readonly w = new World('roofs', { wave: 4, back: true, seed: 5, gifts: ['chain'], arm: 'sword' }); t = 0; /** How often it has begun. */ round = 0; private piece: Piece = PIECES.ghost!; private others: Actor[] = []; private high = 0;
  /** Where the left edge of what is seen lies. */ x0 = 0;
  constructor(public of: Oath, /** How wide what is seen is, in units. */ private readonly wide: number) { const l = (this.w.stretch as Level).thorns; for (const t of l.all) l.bent.add(t); this.begins(); }
  /** Everything stands where it stood. */
  private begins() {
    const w = this.w, h = w.hero, l = w.land!, limb = forkOf(this.of)?.limb ?? 'all', p = this.piece = PIECES[this.of] ?? PIECES.ghost!; this.t = 0; this.round++; w.scene = null; w.arm = p.arm ?? (limb === 'all' ? 'sword' : limb); w.two.spare = w.arm === 'sword' ? 'anchor' : 'sword'; w.two.more = []; w.sworn = new Set([this.of, ...p.also ?? []]); w.rage = 100; w.hot = w.slow = 0; w.bolts = []; w.gifts.add('chain'); w.roped = true; Object.assign(w.given, new Given());
    h.x = SPOT[0] * CELL + this.wide * ((p.at ?? .32) - .5); l.stands(h, h.x, SPOT[1] * CELL); h.y = h.vy = h.vx = 0; h.freeze = h.daze = 0; h.face = 1; h.max = 100; h.hp = p.hp ?? 100; h.move = ''; w.set(h, 'idle'); this.x0 = SPOT[0] * CELL - this.wide / 2;
    w.actors.splice(0, w.actors.length, h); this.others = []; for (let i = 0; i < (p.foes ?? 1); i++) { const f = w.person(p.who ?? 'fisher', h.x + (p.dx ?? 50) + i * (p.gap ?? 46), 0, -1, 400); w.actors.push(f); l.stands(f, f.x, SPOT[1] * CELL); f.face = p.back || f.x < h.x ? 1 : -1; f.hp = f.max = p.life ?? 400; f.wait = 999; this.others.push(f); }
    l.sees(w, true); this.high = l.high; if (p.lift) { h.y = p.lift; h.vy = p.vy ?? 2; h.move = ''; w.set(h, 'rise'); } for (let i = 0; i < 2; i++) w.step(REST);
  }
  /** Another one. */
  shows(of: Oath) { if (of === this.of) return; this.of = of; this.begins(); }
  /** One tick. True: it has just begun anew, and nothing of the last time may be left. */
  tick(): boolean {
    const w = this.w, p = this.piece, h = w.hero; if (this.t >= p.n + PAUSE) { this.begins(); return true; } let q: Pad = REST; for (const [a, b, k] of p.s) if (this.t >= a && this.t < b) q = { ...q, ...k };
    for (const [i, f] of this.others.entries()) { f.pressed = 0; if (i === 0 && p.hits?.includes(this.t)) { f.face = f.x < h.x ? 1 : -1; w.set(f, STRIKES[f.who] ?? 'hook'); } else if (f.y <= 0 && WAITS.test(f.move)) { f.wait = 999; if (f.move !== 'stand' && MOVES[f.who].stand) w.set(f, 'stand'); } } const at = this.others.map(f => f.x); if (p.does && p.does[0] === this.t) w.set(h, p.does[1]);
    w.beats = []; w.step(q); w.land!.high = this.high; for (const [i, f] of this.others.entries()) if (f.y <= 0 && WAITS.test(f.move)) f.x = at[i]; this.t++; return false;
  }
  /** What it is about is how much life he has. */
  get bleeds() { return this.piece.hp !== undefined; }
  /** How much of it is there: it comes out of the dark and goes back into it. */
  get light() { return Math.min(1, this.t / 8, Math.max(0, (this.piece.n + PAUSE - this.t) / 8)); }
}
/** Whoever does this stays where he is. */
const WAITS = /^(stand|idle|walk|run)$/;
/** What each of them strikes with. */
const STRIKES: Partial<Record<Who, string>> = { fisher: 'hook', bearer: 'chop' };
