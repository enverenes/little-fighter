// He made a deal with the being in the deep (tale.ts), and since then it speaks in his head. This decides when it does, and what it says.
import type { Place, World } from './world';

export const LINES = { use: 'demon_use', more: 'demon_more', die: 'demon_die', up: 'demon_up' } as const;
type Line = typeof LINES[keyof typeof LINES];
/** Ticks it stays silent after it has spoken, and after a scene. */
const SILENCE = 14 * 60, AFTER_SCENE = 4 * 60;

export class Pact {
  private quiet = AFTER_SCENE; private used = false; private pleased = new Set<Place>(); private falls = 0;
  /** One tick of the fight. Returns what it says now, if anything. */
  listen(w: World): Line | null {
    if (w.scene || w.great || w.hero.hp <= 0) { this.quiet = Math.max(this.quiet, AFTER_SCENE); return null; }
    if (this.quiet > 0) { this.quiet--; return null; }
    const g = w.giant, blood = g ? w.phase === 2 && g.hp < g.max * .3 : w.wave === 1 && !w.locked;
    if (blood && !this.pleased.has(w.place)) { this.pleased.add(w.place); return this.say(LINES.more); }
    if (w.rage >= 100 && !this.used) { this.used = true; return this.say(LINES.use); }
    return null;
  }
  private say(l: Line) { this.quiet = SILENCE; return l; }
  /** He has fallen. It does not let him go: that is part of the deal. */
  fallen(): Line { return this.falls++ % 2 ? LINES.up : LINES.die; }
}
