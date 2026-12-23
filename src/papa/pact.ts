// He made a deal with the being in the deep (tale.ts). Since then, very rarely, it whispers from behind him. This decides when.
import type { World } from './world';

export const LINES = { more: 'demon_more', up: 'demon_rise' } as const;
type Line = typeof LINES[keyof typeof LINES];
/** Ticks the street has been silent before it dares to whisper. */
const SILENCE = 80;

export class Pact {
  private still = 0; private said = false; private falls = 0;
  /** One tick of the fight. Once in the whole village, after the second fight, it asks for more. */
  listen(w: World): Line | null {
    const over = w.place === 'village' && w.wave === 1 && !w.locked && !w.scene && !w.great && w.hero.hp > 0;
    this.still = over ? this.still + 1 : 0; if (this.said || this.still < SILENCE) return null;
    this.said = true; return LINES.more;
  }
  /** He has fallen. The first time it tells him to rise, and after that every third time. Otherwise he hears his daughter. */
  fallen(): Line | null { return this.falls++ % 3 ? null : LINES.up; }
}
