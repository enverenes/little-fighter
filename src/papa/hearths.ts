// The fires of the coast. Every village kept one by the water for those who were still out there, and they went out when nobody came home any more. No flint wakes them: he goes down on his knee, draws his palm along the blade, and what falls out of his fist into the ashes catches.
// From then on that fire burns. He may sit down by it as often as he likes: it gives him back all his life, and whoever has an oath to give gives it there (oath.ts).
import { CELL } from './land';
import type { Actor, Pad, World } from './world';

/** Where one of them is built, in fields: the middle of its wood, and the ground it stands on. */
export interface Hearth { readonly x: number; readonly y: number }
/** How far from the middle of the wood he kneels, from how far he goes there, and how far away everybody has to be who means him harm. How long the way to his place takes, and how long he sits at least. */
export const SITS = { /** Nobody who only walks the coast comes nearer to one of them than that, on its own floor, or raises his hand against somebody who is: so far to either side, and up and down. */ calm: 236, high: 100, off: 47, near: 78, alone: 170, comes: 16, least: 24, asks: 52, /** For so long a push upwards is remembered while he still comes to a stand. */ hears: 24 } as const;
/** Which beat of `wakes` is what: he kneels, his palm goes along the blade, the fist is out over the wood, it falls, it catches, he sits down. */
export const BEATS = { kneels: 0, cuts: 1, holds: 2, falls: 3, burns: 4, sits: 5 } as const;
const HIS = /^(wakes|warms|sits|departs)$/, CALM = /^(idle|stand|low|ease|walk|run|pant|land)$/;

export class Hearths {
  /** For each of them: ticks since it caught. -1: it is cold. */ readonly lit: number[];
  /** By which of them he is just now (-1: by none), on which side of it, and since when he has been sitting there. */ at = -1; side: 1 | -1 = -1; sat = 0;
  private held = true; /** For how long he has been pushing upwards. */ private asks = 0; private t = 0; private from = 0; /** He is on his way down to it, and will stay there. */ private stays = false;
  constructor(w: World, readonly all: readonly Hearth[], /** How high the sea stands there. */ private readonly sea: (x: number) => number) { this.lit = all.map((_, i) => w.fires.includes(w.place + i) ? 999 : -1); }
  /** Which of them somebody stands by who is there: -1, by none. Cold or burning, it is a place of peace. */
  calm(x: number, y: number) { return this.all.findIndex(q => Math.abs(q.x * CELL - x) < SITS.calm && y > q.y * CELL - 30 && y < q.y * CELL + SITS.high); }
  /** By which of them he could go down on his knee. */
  near(w: World): number {
    const h = w.hero; if (!this.all.length || h.y > 0 || h.hp <= 0 || w.scene || w.over || !CALM.test(h.move) || w.foes().some(f => Math.abs(f.x - h.x) < SITS.alone && Math.abs((f.at ?? 0) + f.y - h.at!) < 90)) return -1;
    return this.all.findIndex(q => Math.abs(q.x * CELL - h.x) < SITS.near && Math.abs(q.y * CELL - h.at!) < 4);
  }
  /** What his keys mean by a fire. Up: he goes down to it. Once he sits there anything he does makes him get up again. */
  keys(w: World, p: Pad): Pad {
    const up = p.z < -.5, any = up || p.attack || p.jump || p.guard || p.rage || p.swap || Math.abs(p.x) > .5, fresh = any && !this.held; this.held = any; this.asks = up ? this.asks + 1 : 0;
    if (this.at >= 0) { if (fresh && w.hero.move === 'sits' && this.sat > SITS.least) { if (up) w.say({ k: 'rests', asks: true }); else this.rises(w); } return { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false }; }
    if (!up || this.asks > SITS.hears || p.attack || Math.abs(p.x) > .7) return p; const i = this.near(w); if (i < 0) return p; this.begins(w, i, this.lit[i] < 0 ? 'wakes' : 'warms'); return { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false };
  }
  /** He has sat long enough. */
  rises(w: World) { if (w.hero.move !== 'sits') return; w.set(w.hero, 'departs'); w.cue('cloth', w.hero.x); }
  /** He goes to his place beside it, on the side he comes from, if there is ground there. */
  begins(w: World, i: number, move: 'wakes' | 'warms' | 'sits' | 'departs') { const h = w.hero, x = this.all[i].x * CELL; this.at = i; this.t = this.sat = 0; this.stays = move === 'wakes' || move === 'warms'; const at = this.all[i].y * CELL, floor = (n: number) => !w.land || w.land.under(x + n * SITS.off, at + 2, 2) === at; this.side = h.x > x ? 1 : -1; if (!floor(this.side) && floor(-this.side)) this.side = this.side < 0 ? 1 : -1; this.from = h.x; h.face = this.side < 0 ? 1 : -1; h.vx = h.vy = 0; w.set(h, move); if (move !== 'wakes' && move !== 'warms') { this.t = SITS.comes; h.x = h.lx = x + this.side * SITS.off; } }
  tick(w: World) {
    for (let i = 0; i < this.lit.length; i++) if (this.lit[i] >= 0) { this.lit[i]++; const { x, y } = this.all[i]; if (this.sea(x * CELL) > y * CELL + 8) { this.lit[i] = -1; w.cue('quench', x * CELL); w.say({ k: 'own', what: 'drowns', x: x * CELL, z: -y * CELL, y: 0, n: i }); } } if (this.at < 0) return; const h = w.hero, q = this.all[this.at], x = q.x * CELL; if (h.move === 'idle' && this.stays) { w.set(h, 'sits'); this.stays = false; } if (!HIS.test(h.move)) { this.at = -1; return; }
    if (++this.t <= SITS.comes) { const k = this.t / SITS.comes; h.x = this.from + (x + this.side * SITS.off - this.from) * k * k * (3 - 2 * k); } h.vx = 0;
    const b = w.beat(h), n = w.into(h), says = (what: string, k = 0) => w.say({ k: 'own', what, x, z: -h.at!, y: 0, n: k });
    if (h.move === 'wakes') {
      if (b === BEATS.falls && n % 11 === 1) says('falls'); // drop by drop
      if (b === BEATS.falls && n === 14) { says('stirs'); w.cue('eglow', x, .8, .6); }
      if (b === BEATS.burns && n === 0) this.burns(w, h, says);
    }
    if (h.move === 'sits' && ++this.sat === SITS.asks) w.say({ k: 'rests' }); if (h.move === 'sits' && this.sat === 1) { if (h.hp < h.max) { w.cue('crelief', h.x, 1, .5); w.say({ k: 'mend', x: h.x, z: h.z }); } h.hp = h.max; }
  }
  private burns(w: World, h: Actor, says: (what: string, k?: number) => void) { this.lit[this.at] = 0; says('catches'); w.cue('eburst', this.all[this.at].x * CELL, .85); w.cue('gpull', h.x, .6, .5); w.shake(5); w.kick(-h.face as 1 | -1, 2); w.say({ k: 'woken', of: w.place + this.at }); }
  /** How loud the nearest of them is. */
  hum(w: World): number { const h = w.hero; return Math.min(.7, this.warms(h.x, h.at! + h.y)[0]); }
  /** How much of its warmth reaches somebody: 0 to 1, and from which side. */
  warms(x: number, y: number): readonly [on: number, side: number] { let best = 0, side = 0; for (const [i, q] of this.all.entries()) { if (this.lit[i] < 0) continue; const d = q.x * CELL - x, k = (1 - Math.hypot(d, (q.y * CELL + 20 - y) * .9) / 190) * Math.min(1, this.lit[i] / 24); if (k > best) { best = k; side = Math.abs(d) < 10 ? .8 : Math.sign(d); } } return [best, side]; }
}
