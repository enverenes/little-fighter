// What a blow does to the picture. It is pushed the way the blow goes, swings back past where it was, and is still again after a tenth of a second, a hard one after a quarter.
// Whole dots only. What stands on the glass (hud.ts) stays where it is, so that nobody loses sight of his own life.
import type { Actor } from './world';

/** Ticks from one side to the other and back, how fast it dies away, and how much of it goes up and down. */
const SWING = 5.2, FADES = { least: 3, more: .5 } as const, UP = { side: .45, heavy: .75 } as const, MOST = 9;
interface One { dir: number; v: number; up: number; /** Ticks since the first picture of it; -1 until that has come. */ t: number }

export class Kicks {
  private all: One[] = []; /** Now, in dots. */ x = 0; y = 0;
  rest() { this.all = []; this.x = this.y = 0; }
  /** `v`: how far it goes, in dots. `up`: 1 for a blow that comes down from above, -1 for one that lifts somebody off the ground, 0 for one from the side. */
  hit(dir: number, v: number, up = 0) {
    const one = this.all.find(k => k.t < 0); if (one) { one.v = Math.max(one.v, v) + .3; one.up ||= up; } else this.all.push({ dir: Math.sign(dir) || 1, v, up, t: -1 }); // three struck by one blow are still one blow
    if (this.all.length > 4) this.all.shift(); this.adds();
  }
  tick() { for (const k of this.all) k.t++; this.all = this.all.filter(k => k.v * Math.exp(-k.t / (FADES.least + k.v * FADES.more)) > .45); this.adds(); }
  private adds() {
    let x = 0, y = 0;
    for (const k of this.all) { const left = k.v * Math.exp(-Math.max(0, k.t) / (FADES.least + k.v * FADES.more)), a = Math.max(0, k.t) / SWING * Math.PI * 2; x += k.dir * left * Math.cos(a); y += k.up ? k.up * left * UP.heavy * Math.cos(a) : left * UP.side * Math.sin(a + .6); }
    this.x = Math.round(Math.max(-MOST, Math.min(MOST, x))); this.y = Math.round(Math.max(-MOST, Math.min(MOST, y)));
  }
}
/** Whoever is struck shakes while both of them stand still, less and less; on his feet to the sides, in the air up and down. The one who strikes doesn't. */
export function rattles(a: Actor): [x: number, y: number] {
  if (a.freeze < 1 || a.flash <= 0) return [0, 0]; const far = (a.freeze > 6 ? 3 : a.freeze > 2 ? 2 : 1) * (a.freeze % 2 ? 1 : -1); return a.y > 0 ? [0, far] : [far, 0];
}
