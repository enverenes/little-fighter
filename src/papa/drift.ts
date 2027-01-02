// Whoever is that heavy doesn't set off at full speed, and doesn't stand still from one tick to the next. The rules know where they are; the eye sees them gather speed and come to rest. But when their blow lands they are where the rules say.
import type { Who } from './moves';
import type { World } from './world';

/** They whose weight is seen. The small ones hang on hooks and on him, and his likeness is as quick as he is. */
const HEAVY = new Set<Who>(['giant', 'mender', 'morrow', 'sevrin', 'veyra', 'yoke', 'stoker', 'collector', 'crowned']);
/** In one tick they come nearer to their real speed by this part of what is missing when they set off, by this one when they stop, and by so many units more. By this part they make up for how far they have stayed behind; that is never more than so many units, and in a blow no more than this. Whoever goes further than that in one tick has not gone there. */
const GAINS = .3, BRAKES = .45, MORE = .3, MAKES = .08, BEHIND = 10, STRIKES = 2, LEAPS = 24;
const within = (v: number, most: number) => Math.max(-most, Math.min(most, v));
interface Body { x: number; was: number; v: number }

export class Drift {
  private readonly all = new Map<number, Body>();
  fresh() { this.all.clear(); }
  tick(w: World) {
    for (const a of w.actors) {
      if (!HEAVY.has(a.who)) continue; const b = this.all.get(a.id), goes = b ? a.x - b.was : 0, s = w.now(a); if (!b || Math.abs(goes) > LEAPS || s.gone || w.def(a).heaves) { this.all.set(a.id, { x: a.x, was: a.x, v: 0 }); continue; }
      b.was = a.x; if (a.freeze > 0) { b.x += goes; continue; } const d = goes + (a.x - goes - b.x) * MAKES - b.v, thrown = a.flash > 0 && Math.abs(goes) > Math.abs(b.v), stops = b.v * d < 0;
      b.v += thrown ? d : within(d, (stops ? BRAKES : GAINS) * Math.abs(d) + MORE); b.x = a.x + within(b.x + b.v - a.x, s.hit ? STRIKES : BEHIND); // whoever is thrown back is thrown back at once
    }
    if (this.all.size) for (const id of this.all.keys()) if (!w.actors.some(a => a.id === id)) this.all.delete(id);
  }
  /** So far beside their real place they are seen, in units. */
  off(a: { id: number; x: number }) { const b = this.all.get(a.id); return b ? b.x - a.x : 0; }
  /** While something is painted they stand where they are seen. */
  shown<T>(w: World, does: () => T): T {
    const l = w.actors.filter(a => this.all.has(a.id)), was = l.map(a => a.x); for (const a of l) a.x += this.off(a); try { return does(); } finally { l.forEach((a, i) => { a.x = was[i]; }); }
  }
}
