// A dead tree in the marsh. They have hung their traps in it, for eels and for whatever else came, and the line that goes over the water is all that still holds it. He climbs up to where that line is tied, and cuts it.
// Then it goes over with him: slowly at first. It comes to lie on the dike, and he is where he couldn't have climbed.
import { CELL, type Slab } from './land';
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** In units: its foot; from where to where each of its boughs carries him and how high; the last of them is its crown. Where the line is tied. How far it goes over, as an angle, for how long it only creaks, and how long it takes to come down. */
export interface Tree { readonly x: number; readonly y: number; readonly boughs: readonly (readonly [x0: number, x1: number, top: number])[]; readonly knot: readonly [x: number, y: number]; readonly over: number; /** What carries him when it lies there. */ readonly lies: readonly (readonly [x0: number, x1: number, top: number])[]; readonly crown: number }
export const GOES = { creaks: 34, falls: 112, bends: 2.5 } as const;

export class Bole {
  /** Ticks since the line was cut. */ cut = -1; down = false; readonly boughs: Slab[]; readonly lies: Slab[];
  constructor(readonly tree: Tree, slab: (id: string, x: number, w: number, top: number, h: number, plank: boolean) => Slab, fallen: boolean) {
    this.boughs = tree.boughs.map(([a, b, y], i) => slab('bough' + i, a, b - a, y, 10, true)); this.lies = tree.lies.map(([a, b, y], i) => slab('lies' + i, a, b - a, y, 10, true)); for (const s of this.lies) s.on = false; if (fallen) this.rests();
  }
  get crown() { return this.boughs[this.boughs.length - 1]; }
  /** How far it has gone over. */
  lean() { if (this.down) return this.tree.over; if (this.cut < 0) return 0; const t = this.cut - GOES.creaks; return t <= 0 ? .012 * Math.sin(Math.max(0, this.cut) * .5) * (this.cut / GOES.creaks) + .02 * this.cut / GOES.creaks : .02 + (this.tree.over - .02) * Math.min(1, t / GOES.falls) ** GOES.bends; }
  /** Where a point of it is now that it leans so far. */
  at(x: number, y: number, a = this.lean()): [number, number] { const u = x - this.tree.x, v = y - this.tree.y, c = Math.cos(a), s = Math.sin(a); return [this.tree.x + u * c + v * s, this.tree.y - u * s + v * c]; }
  private rests() { this.down = true; this.cut = Math.max(this.cut, 999); for (const s of this.boughs) s.on = false; for (const s of this.lies) s.on = true; const c = this.crown, [x, y] = this.at(c.x + c.w / 2, c.top); c.on = true; c.x = x - c.w / 2; c.top = Math.max(this.tree.crown, Math.round(y)); }
  tick(w: World, moves: (s: Slab, x: number, top: number) => void, cuts: (h: Actor, hit: Hit, x: number, at: number) => boolean, loads: () => void) {
    const h = w.hero, hit = w.now(h).hit, [kx, ky] = this.tree.knot; if (this.down) return;
    if (this.cut < 0) { if (hit && !h.freeze && cuts(h, hit, kx, ky)) { this.cut = 0; w.cue('chainsnap', kx, .7); w.cue('qrope', kx, .7); w.cue('rbreak', kx, .8, .7); w.shake(7); h.freeze = Math.max(h.freeze, 6); w.say({ k: 'own', what: 'line', x: kx, z: -ky, y: 0, n: 0 }); } return; }
    const t = ++this.cut - GOES.creaks; if (t < 0) { if (t % 12 === -6) w.cue('creak', this.tree.x, .6, 1.2); return; } if (t === 0) { loads(); w.cue('gheave', this.tree.x, .5); w.cue('rbreak', this.tree.x, .5); for (const s of this.boughs) if (s !== this.crown) s.on = false; }
    const c = this.crown, [x0, y0] = [this.tree.boughs[this.boughs.length - 1][0], this.tree.boughs[this.boughs.length - 1][2]], [x, y] = this.at(x0 + c.w / 2, y0); moves(c, x - c.w / 2, Math.max(this.tree.crown, Math.round(y))); if (t % 10 === 5) { w.shake(1.5 + t / 26); w.cue(t < 70 ? 'creak' : 'hoardswing', c.x, .5 + t / 200, .8); }
    if (t > 30 && h.move === 'idle' && w.land!.on(h) === c && t < GOES.falls) w.set(h, 'braces');
    if (t < GOES.falls) return; const on = w.land!.on(h) === c, end = c.x + c.w / 2; this.rests(); if (on) { h.at = this.crown.top; h.z = -h.at; w.set(h, 'land'); } w.cue('gfall', end, .6); w.cue('pcrash', end, .7); w.cue('heavy', end, .5); w.cue('birds', end); w.shake(18); w.kick(0, 0, 6); w.say({ k: 'own', what: 'treefall', x: end, z: -this.tree.crown, y: 0, n: 0 });
    for (const a of w.actors) if (a !== h && a.hp > 0 && !a.gone && Math.abs(a.x - end) < 5 * CELL && a.at! + a.y < this.tree.crown + 70 && a.at! > this.tree.crown - 90) w.hurt(a, { dmg: 120, from: 0, to: 0, depth: 0, push: 3, up: 3, stop: 10, shake: 6, breaks: true }, h, a.x < end ? -1 : 1);
  }
}
