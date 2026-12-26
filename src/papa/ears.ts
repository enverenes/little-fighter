// Those with the shells over their heads see nothing at all. What they know of him is what they hear: a running step, a roll, a blow.
// Each sound runs out over the wet floor as a ring, and where it reaches one of them he knows for a while where it came from. Whoever stands still isn't there.
import { busy, lane, toward, within } from './pace';
import type { Actor, World } from './world';

/** `far`: how wide the ring gets before it is too faint. */
export interface Ring { x: number; z: number; r: number; far: number; loud: boolean }
export interface Heard { x: number; z: number; t: number }
/** How fast a sound runs. How far a step, a landing and a roll are heard, and a blow. Every how many ticks a running step is one of its own. */
const SPEED = 7.5, STEP = 150, LAND = 190, BLOW = 300, GAP = 18;
/** So long they remember where it was. */
const KEEPS = 300;
/** A ring lies flat on the street. */
export const FLAT = .3;
/** From how far they cry, and how near one has to be for their hands. */
const CRIES = { from: 62, to: 182 } as const, HANDS = 46;
const LISTENS = (a: Actor) => (a.who === 'listener' || a.who === 'collector') && a.hp > 0 && a.move !== 'shut';

export class Ears {
  rings: Ring[] = [];
  private readonly known = new Map<number, Heard>();
  /** Where somebody goes who hears nothing. */
  private readonly strolls = new Map<number, Heard>();
  private steps = 0; private was = '';

  /** Something makes a noise there. */
  sounds(x: number, z: number, far: number, loud = false) { this.rings.push({ x, z, r: 8, far, loud }); }
  hears(a: Actor, x: number, z: number) { this.known.set(a.id, { x, z, t: 0 }); }
  forgets(a: Actor) { this.known.delete(a.id); this.strolls.delete(a.id); }
  /** Where this one thinks he is, if it has heard anything lately. */
  of(a: Actor): Heard | null { const k = this.known.get(a.id); return k && k.t < KEEPS ? k : null; }

  /** One tick, after everybody has moved. */
  tick(w: World) {
    for (const m of [this.known, this.strolls]) for (const k of m.values()) k.t++; const h = w.hero, s = w.now(h), key = h.move + w.beat(h), all = w.actors.filter(LISTENS);
    if (all.length && !w.scene && !w.quiet && h.hp > 0 && !w.great) {
      if (h.move === 'run') { if (++this.steps % GAP === 1) this.sounds(h.x, h.z, STEP); } else this.steps = 0;
      if (key !== this.was) { if (s.hit) this.sounds(h.x + h.face * 20, h.z, BLOW, true); else if (key === 'roll0' || key === 'land0') this.sounds(h.x, h.z, LAND); }
    }
    this.was = key;
    for (const r of this.rings) { const before = r.r; r.r += SPEED; for (const a of all) { const d = Math.hypot(a.x - r.x, (a.z - r.z) / FLAT); if (d >= before - 8 && d < r.r) this.hears(a, r.x, r.z); } } this.rings = this.rings.filter(r => r.r < r.far);
  }
  /** Nothing to be heard: a few steps, and he listens again. */
  wanders(w: World, a: Actor) {
    const g = this.strolls.get(a.id); if (g && g.t < 170 && toward(a, g.x, g.z, .62)) { if (Math.abs(g.x - a.x) > 4) a.face = g.x > a.x ? 1 : -1; return; }
    this.strolls.set(a.id, { x: Math.max(w.cam + 60, Math.min(w.cam + 580, a.x + (w.rand() - .5) * 220)), z: 8 + w.rand() * 58, t: 0 }); w.set(a, 'hark');
  }
}

/** One tick of a buyer's thoughts. He goes for the place, not for the man. */
export function listener(w: World, a: Actor) {
  const e = w.ears, k = e.of(a); if (a.move === 'scream' && !a.step && a.t < 20) { if (k) { if (Math.abs(k.x - a.x) > 8) a.face = k.x > a.x ? 1 : -1; a.z += within(k.z - a.z, .55); } return; }
  if (a.move !== 'walk') return; if (!k) { e.wanders(w, a); return; }
  const gap = Math.abs(k.x - a.x), dz = k.z - a.z; if (gap > 4) a.face = k.x > a.x ? 1 : -1;
  if (a.wait <= 0 && busy(w) < 2 && Math.abs(dz) < 11) { if (gap < HANDS) { w.set(a, 'claw'); return; } if (gap > CRIES.from && gap < CRIES.to) { w.set(a, 'scream'); return; } }
  if (gap < 14 && Math.abs(dz) < 7 && k.t > 40) { e.forgets(a); w.set(a, 'hark'); return; } // it was here
  const back = a.wait > 0 ? 126 + a.id % 3 * 14 : a.id % 3 ? 116 : 34; toward(a, k.x - a.face * back, a.wait > 0 ? lane(a, k) : k.z, .98);
}
