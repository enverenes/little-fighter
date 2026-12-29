// Two iron pans on one chain, which runs over a drum under the vault: what goes down on the one side goes up on the other. In here they weighed the stones that keep the doors shut, and now and then a man.
// Whoever stands on one of them sinks. To come up he needs somebody who puts more on the other one.
import type { Slab } from './land';
import { within } from './pace';

/** How heavy a man is and how heavy one of the iron balls, and how much more on one side takes it all the way down. How fast they go, and how heavily they stop. */
export const WEIGHS = { man: 3, ball: 2, full: 3, most: 2.1, gains: .05 } as const;

export class Scales {
  /** How far the left one is down and the right one up, -1 to 1, and how fast that changes. */ tilt = 0; private v = 0;
  /** How many balls lie on the left one, and for how long they have lain at the bottom with nobody on the other side. */ balls = 0; private idle = 0;
  constructor(readonly left: Slab, readonly right: Slab, /** How high they hang when nothing lies on them, and how far they go from there. */ readonly mid: number, readonly way: number) {}
  /** One tick: who stands on which. `moves` puts a pan where it hangs now. Says whether it has just come to a stop at an end. */
  tick(on: Slab | undefined, moves: (s: Slab, x: number, top: number) => void): 'stops' | 'spills' | null {
    const l = (on === this.left ? WEIGHS.man : 0) + this.balls * WEIGHS.ball, r = on === this.right ? WEIGHS.man : 0, want = Math.max(-1, Math.min(1, (l - r) / WEIGHS.full)), gap = (want - this.tilt) * this.way, was = this.tilt;
    this.v += within(Math.sign(gap) * Math.min(WEIGHS.most, Math.sqrt(Math.abs(gap)) * .3) - this.v, WEIGHS.gains); if (Math.abs(gap) < .6 && Math.abs(this.v) < .5) { this.v = 0; this.tilt = want; } else this.tilt = Math.max(-1, Math.min(1, this.tilt + this.v / this.way));
    if (Math.abs(this.tilt) === 1) this.v = 0; moves(this.left, this.left.x, this.mid - this.tilt * this.way); moves(this.right, this.right.x, this.mid + this.tilt * this.way);
    if (this.balls && this.tilt > .98 && !r) { if (++this.idle > 70) { this.idle = 0; this.balls = 0; return 'spills'; } } else this.idle = 0; // they roll off, and it all begins again
    return Math.abs(this.tilt) === 1 && Math.abs(was) < 1 ? 'stops' : null;
  }
  /** How fast they go just now. */ get speed() { return Math.abs(this.v); }
}
