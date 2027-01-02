// Reeds that stand in the way: a blade goes through them, and whoever runs against them only shakes them. A few rows of them stand behind the last house of the village,
// and further on there is nothing else (reeds.ts). What they look like is in sedge.ts.
import type { Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

export interface Clump {
  x: number; z: number;
  /** Ticks since it was cut, 0 as long as it stands, and to which side it fell. */
  cut: number; dir: 1 | -1;
  /** For so long its tips still shake, and for so long it is pushed open because somebody has just come out. */
  stirs: number; opens: number;
  /** Who is in there. */
  by: number;
  /** What sits in it, or lies behind it. */
  keeps: '' | 'birds' | 'bread';
}
/** Three in a row don't stand quite in a row. */
export const LOOSE = [0, 7, -6] as const;
/** So long ago that they already lie there. */
export const LONG = 999;
/** Half of them, as far as one runs against them, and in the depth of the street. How hard they hold. */
const THICK = { x: 25, z: 15, holds: 3 } as const;

export class Stand {
  readonly clumps: Clump[]; t = 0;
  /** So many he has cut himself. */
  felled = 0;
  private heard = -1;

  /** Where they stand: how far along, and then how deep in the street each of them. Where three stand side by side nobody gets past. */
  constructor(rows: readonly (readonly number[])[], cut = false) { this.clumps = rows.flatMap(([x, ...deep], n) => deep.map((z, i): Clump => ({ x: x + (deep.length > 1 ? LOOSE[i] : 0), z, cut: cut ? LONG : 0, dir: cut && (n + i) % 2 ? -1 : 1, stirs: 0, opens: 0, by: 0, keeps: '' }))); }

  /* ---------- a blade goes through them ---------- */
  struck(w: World, a: Actor, hit: Hit) {
    if (a.y > 60) return; let n = 0; for (const c of this.clumps) { const far = (c.x - a.x) * a.face; if (c.cut || Math.abs(c.z - a.z) > hit.depth + 18 || far < hit.from - 30 || far > hit.to + 26) continue; this.fells(w, c, a.face, a, hit); n++; }
    if (n) a.freeze = Math.max(a.freeze, 3);
  }
  fells(w: World, c: Clump, dir: 1 | -1, by: Actor, _hit?: Hit) {
    c.cut = 1; c.dir = dir; c.stirs = c.opens = 0; if (by.who === 'hero') this.felled++; if (this.heard !== this.t) { this.heard = this.t; w.cue('reedcut', c.x); }
    w.say({ k: 'reeds', x: c.x, z: c.z, dir, n: c.keeps === 'birds' ? 7 : 0 }); if (c.keeps === 'birds') w.cue('birds', c.x);
  }
  /** Something so big comes down that nothing in the picture keeps standing. */
  sweeps(w: World) { const h = w.hero; for (const c of this.clumps) if (!c.cut && c.x > w.cam - 20 && c.x < w.cam + 660 && this.falls(c)) this.fells(w, c, c.x > h.x ? 1 : -1, h); }
  protected falls(_c: Clump) { return true; }

  /* ---------- one tick, after everybody has moved ---------- */
  fly(w: World) {
    this.t++; for (const c of this.clumps) { if (c.cut) { c.cut++; continue; } if (c.stirs > 0) c.stirs--; if (c.opens > 0) c.opens--; }
    for (const a of w.actors) if (a.hp > 0 && a.y < 40 && !w.now(a).gone) for (const c of this.clumps) if (!c.cut && c.stirs < 4 && Math.abs(c.x - a.x) < 24 && Math.abs(c.z - a.z) < 12) c.stirs = 8;
  }
  /** Where he doesn't get through. */
  protected stops(a: Actor) { return a.who === 'hero'; }
  holds(w: World, a: Actor) {
    if (!this.stops(a) || a.y > 46 || w.scene) return; for (const c of this.clumps) { const d = a.x - c.x; if (c.cut || Math.abs(d) >= THICK.x || Math.abs(c.z - a.z) > THICK.z) continue; const to = c.x + (d >= 0 ? 1 : -1) * THICK.x; a.x += within(to - a.x, THICK.holds); if (c.stirs < 3) c.stirs = 6; }
  }
}
