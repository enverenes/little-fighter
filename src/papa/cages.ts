// The one chain that runs through the whole prison, without an end: up out of the water, over its wheels from wall to wall, and down into the water again. Everything that is moved in there is moved by it.
// On it hang the cages, one behind the other, always at the same pace. Nobody can stop it. Whoever stands on the roof of one of them comes everywhere, if he gets off in time.
import { CELL, type Slab } from './land';

/** A cage: how wide its roof is and how deep it hangs under it, how far they hang apart, how fast they go. In units. */
export const CAGE = { w: 62, h: 60, apart: 196, goes: 1.24, roof: 10 } as const;
type Point = readonly [x: number, y: number];

export class Round {
  /** How long the chain is, and how far it has run. */ readonly long: number; run = 0; private readonly from: number[] = []; readonly count: number;
  /** Which of them have been torn off, and for how many ticks they have been falling. */ readonly torn = new Map<number, { x: number; y: number; t: number }>();
  constructor(/** Its corners one after the other, in fields. */ readonly way: readonly Point[], private readonly slabs: (i: number) => Slab) { let n = 0; way.forEach((a, i) => { const b = way[(i + 1) % way.length]; this.from.push(n); n += Math.hypot(b[0] - a[0], b[1] - a[1]) * CELL; }); this.long = n; this.count = Math.floor(n / CAGE.apart); }
  /** Where one is that far along the chain, and which way it goes there. */
  at(s: number): { x: number; y: number; dx: number; dy: number } { const q = ((s % this.long) + this.long) % this.long; let i = this.from.length - 1; while (this.from[i] > q) i--; const a = this.way[i], b = this.way[(i + 1) % this.way.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n, d = q - this.from[i]; return { x: a[0] * CELL + dx * d, y: a[1] * CELL + dy * d, dx, dy }; }
  /** Where that cage hangs just now. */
  cage(i: number) { return this.at(this.run + i * (this.long / this.count)); }
  slab(i: number) { return this.slabs(i); }
  /** One tick. `moves` puts a roof where it is now, and takes along whoever stands on it. */
  tick(moves: (s: Slab, x: number, top: number) => void) { this.run += CAGE.goes; for (let i = 0; i < this.count; i++) { const s = this.slabs(i), q = this.torn.get(i); if (q) { s.on = false; q.t++; q.y -= Math.min(9, q.t * .34); if (q.y < -80) { const p = this.cage(i); if (p.y < 4 * CELL) this.torn.delete(i); } continue; } const p = this.cage(i); s.on = true; moves(s, p.x - CAGE.w / 2, p.y); } }
  /** It is torn off its hook. */
  tears(i: number) { if (this.torn.has(i)) return false; const p = this.cage(i); this.torn.set(i, { x: p.x, y: p.y, t: 0 }); return true; }
}
