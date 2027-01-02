// A flat boat that somebody has left on its line, from one bank of the marsh to the other. The stream presses it along as soon as he stands on it, and without him the line draws it back.
// Where reeds stand in the water it runs into them and stops, until he cuts them. And whoever is down there comes on board.
import type { Canes } from './canes';
import { CELL, type Slab } from './land';
import type { Small } from './moves';
import type { Actor, World } from './world';

/** From where it goes to where, in units: its left end, how wide it is, how high its boards lie. How fast it goes and how softly it starts, how fast it goes back, and how long he has to be ashore for that. */
export interface Way { readonly x: number; readonly to: number; readonly w: number; readonly top: number }
const GOES = { fast: 1.3, back: 2.4, soft: .025, waits: 50 } as const;
/** Who comes on board, where the boat is then, and at which end. */
export interface Boards { readonly at: number; readonly who: Small; readonly side: 1 | -1 }

export class Punt {
  readonly slab: Slab; v = 0; /** He stands on it, or has just leapt from it. */ aboard = false; /** Ticks since it has run into something. */ bump = 999; /** How deep it lies with him. */ dip = 0; private ashore = 0; private readonly came = new Set<number>(); private t = 0; private there = false;
  constructor(readonly way: Way, slab: (id: string, x: number, w: number, top: number, h: number, plank: boolean) => Slab, readonly boards: readonly Boards[]) { this.slab = slab('punt', way.x, way.w, way.top, 14, true); }
  /** It lies where he has to go on from again, and nobody is on it. */
  back(w: World, over: boolean) { const s = this.slab; for (const a of w.actors) if (a !== w.hero && this.on(a)) { a.gone = true; a.hp = 0; } s.x = over ? this.way.to - this.way.w : this.way.x; this.v = 0; this.aboard = false; this.ashore = 0; this.there = over; this.came.clear(); }
  private on(a: Actor) { return a.at === this.slab.top && a.x > this.slab.x - 12 && a.x < this.slab.x + this.slab.w + 12; }
  tick(w: World, canes: Canes, moves: (s: Slab, x: number, top: number) => void, enters: (who: Small, x: number, at: number, face: 1 | -1) => Actor) {
    const s = this.slab, h = w.hero, l = w.land!, q = this.way, end = q.to - q.w, on = l.on(h) === s, before = s.x; this.t++; this.bump++; if (on && !this.aboard) { w.cue('wood', h.x, .8); w.cue('plop', h.x, .8, .6); this.dip = 4; } if (on) this.aboard = true; else if (h.y <= 0 || h.grip) this.aboard = false; this.ashore = this.aboard ? 0 : this.ashore + 1;
    let go: number = this.aboard && !w.scene ? GOES.fast : this.ashore > GOES.waits && !this.there && h.x < s.x - 40 ? -GOES.back : this.ashore > GOES.waits && h.x > s.x + q.w ? GOES.fast : 0; if (this.there) go = 0;
    this.v += (go - this.v) * GOES.soft; if (Math.abs(this.v) < .02 && !go) this.v = 0; let x = s.x + this.v; const reeds = canes.all.find(c => !c.cut && c.at < q.top && c.x > s.x + s.w / 2 && x + q.w > c.x - 20);
    if (reeds && this.v > 0) { x = Math.min(s.x, reeds.x - 20 - q.w); if (x < s.x - 1) x = s.x; if (this.v > .5) { this.bump = 0; reeds.stirs = 30; w.cue('reedrush', reeds.x, .7); w.cue('wood', s.x + q.w, .7, .7); w.shake(3); } this.v = 0; }
    if (x >= end) { if (!this.there) { this.there = true; this.bump = 0; w.cue('wood', s.x + q.w, .6); w.cue('gdrag', s.x + q.w, 1.2, .6); w.shake(4); } x = end; this.v = 0; } if (x < q.x) { x = q.x; this.v = 0; }
    this.dip += ((this.aboard ? 2 : 0) - this.dip) * .1; const top = q.top - Math.round(this.dip) + Math.round(Math.sin(this.t / 38) * .8), dx = x - before, dy = top - s.top, riders = w.actors.filter(a => a !== h && a.y <= 0 && this.on(a)); if (Math.abs(this.v) > .4 && this.t % 64 === 0) w.cue('creak', s.x + 30, .8, .5);
    moves(s, x, top); for (const a of riders) { a.x += dx; a.at = top; a.z = -top; a.lx = a.x; a.px = (a.px ?? a.x) + dx; } if (this.aboard && h.y > 0 && !h.grip && !l.blocked(h.x + dx, h.at! + h.y)) { h.x += dx; h.lx = h.x; } void dy;
    if (on) for (const [i, b] of this.boards.entries()) if (!this.came.has(i) && s.x + q.w > b.at) { this.came.add(i); const u = b.side < 0 ? s.x + 14 : s.x + q.w - 14, a = enters(b.who, u, top, b.side < 0 ? 1 : -1); w.set(a, 'rise'); w.cue('emerge', u); w.cue('seaplunge', u, 1.3, .5); w.say({ k: 'own', what: 'splash', x: u + b.side * 12, z: -q.top + 12, y: 0, n: 2 }); }
  }
}
export const fields = (n: number) => n * CELL;
