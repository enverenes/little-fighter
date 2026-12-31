// A wound is not lost at once. Whoever strikes back before it has closed over him takes a part of it back.
import { BLOOD } from './given';
import { LEVELS } from './hard';
import type { Actor, World } from './world';

/** For how many ticks a wound waits for him once he can stand again, how much of it goes in every further one, and how much of a blow that lands comes back to him. */
export const OWED = { waits: 40, goes: .2, gives: .4 };
const DOWN = /^(hurt|thrown|floor|caught|gripped|dragged|seized|blown)$/;

export class Owed {
  /** So much of his life he can still take back, and for how many ticks it is safe. */
  left = 0; wait = 0;
  /** What the last blows gave him shines for a moment. And how often that has happened. */
  shine = 0; gave = 0; times = 0;
  /** He has lost so much. Of an older wound only half is left to him then. */
  struck(w: World, took: number) { const h = w.hero; this.shine = this.gave = 0; if (h.hp <= 0 || w.waif.known) { this.left = 0; return; } this.left = Math.min(h.max - h.hp, this.left * .5 + took * LEVELS[w.hard].owed); this.wait = OWED.waits; }
  /** A blow of his has gone home. */
  lands(w: World, b: Actor, dmg: number) {
    const h = w.hero, got = Math.min(this.left, dmg * OWED.gives * (w.given.has(w, 'blood') ? BLOOD : 1), h.max - h.hp); if (got <= 0 || w.great || h.hp <= 0) return;
    if (this.shine < 4) { this.times++; this.gave = 0; w.cue('beat', h.x, 1.25); } this.left -= got; h.hp += got; this.gave += got; this.shine = 16; w.say({ k: 'back', x: b.x, z: b.z, n: Math.max(2, Math.round(got * 1.2)) });
  }
  /** All of it at once. */
  all(w: World, b: Actor) { this.lands(w, b, this.left / OWED.gives); }
  tick(w: World) {
    if (this.shine) this.shine--; if (!this.left || w.scene || w.great || DOWN.test(w.hero.move)) return;
    if (this.wait > 0) this.wait--; else this.left = Math.max(0, this.left - OWED.goes); this.left = Math.min(this.left, w.hero.max - w.hero.hp);
  }
}
