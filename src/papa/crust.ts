// Molten iron, and the sea that is let on it. An old water main runs along the wall. Whoever strikes one of its valves lets it pour on the river: a black crust sets, bears him for a while, cracks and goes under.
// Whoever falls into the melt is thrown out of it by the pain. Whoever comes down on it with the blade first takes some of it along: the blade burns.
import type { Slab } from './land';
import type { World } from './world';

/** Where the valve sits, and which stretch of the river it lets the water on. */
export interface Valve { readonly x: number; readonly y: number; readonly from: number; readonly to: number }
/** For so many ticks it pours. After so many it bears, for so many. For the last of them it cracks. Then it sinks. */
export const CRUST = { pours: 96, sets: 40, bears: 300, cracks: 96, sinks: 30, thick: 12 } as const;
/** What the melt costs, and how high it throws him. With the blade first it costs nothing. */
export const MELT = { costs: 14, throws: 8.4, bounces: 9 } as const;

export class Crust {
  /** For each valve: ticks since it was struck. */ readonly t: number[];
  constructor(readonly valves: readonly Valve[], readonly slabs: readonly Slab[], readonly level: number) { this.t = valves.map(() => -1); for (const s of slabs) s.on = false; }
  /** Says whether it gives anything: as long as it pours or bears it doesn't. */
  opens(w: World, i: number) { if (this.t[i] >= 0) return false; const v = this.valves[i]; this.t[i] = 0; w.cue('quench', v.x, .8); w.cue('lsplash', (v.from + v.to) / 2, .7, .7); w.say({ k: 'own', what: 'valve', x: v.x, z: -v.y, y: 0, n: i }); return true; }
  /** 0 to 1: how much water falls on it, how hard it is, and how far it has cracked. */
  water(i: number) { const t = this.t[i]; return t < 0 ? 0 : Math.max(0, Math.min(1, t / 8, (CRUST.pours - t) / 18)); }
  hard(i: number) { const t = this.t[i], end = CRUST.sets + CRUST.bears; return t < 0 ? 0 : Math.max(0, Math.min(1, t / CRUST.sets, (end + CRUST.sinks - t) / CRUST.sinks)); }
  cracks(i: number) { const t = this.t[i] - CRUST.sets - CRUST.bears + CRUST.cracks; return this.t[i] < 0 ? 0 : Math.max(0, Math.min(1, t / CRUST.cracks)); }
  tick(w: World, moves: (s: Slab, x: number, top: number) => void) {
    for (const [i, s] of this.slabs.entries()) {
      if (this.t[i] < 0) continue; const t = ++this.t[i], v = this.valves[i], mid = (v.from + v.to) / 2, end = CRUST.sets + CRUST.bears; if (t === CRUST.sets) { s.on = true; w.cue('quench', mid, .6); }
      if (t < CRUST.pours && t % 20 === 0) w.cue('quench', v.from + w.rand() * (v.to - v.from), .9 + w.rand() * .4, .6); if (t > end - CRUST.cracks && t < end && (t - end) % 24 === 0) { w.cue('rcrack', mid, 1.3 + this.cracks(i) * .4, .7); w.shake(1 + this.cracks(i) * 2); }
      if (t >= end) moves(s, s.x, this.level + CRUST.thick - (t - end) / CRUST.sinks * 20); if (t >= end + CRUST.sinks) { this.t[i] = -1; s.on = false; s.top = this.level + CRUST.thick; }
    }
  }
}
