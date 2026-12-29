// A church bell that goes down with the air still in it. It hangs on a crane over the black water; whoever cuts it loose has something to breathe wherever it comes to rest.
// Struck under water it still rings, and it gives way a little. Over an edge it goes on down.
import type { Land } from './land';
import type { Actor, World } from './world';

/** Half as wide as its mouth is, how tall, how fast it sinks, how fast a blow sets it going, and so far over an edge its middle has to be. */
export const DOME = { half: 27, high: 48, sinks: 1.3, shoved: 3.3, over: 7, again: 16 } as const;
export type State = 'hangs' | 'falls' | 'sinks' | 'rests';

export class Dome {
  /** Its middle, and how high its rim is. */
  x: number; y: number; vx = 0; vy = 0; /** How it leans, and how it swings while it hangs. */ lean = 0; state: State = 'hangs'; t = 0; /** Ticks since it was struck. */ struck = 99; /** How often it has come to rest. */ rested = 0;
  constructor(from: { readonly x: number; readonly y: number }) { this.x = from.x; this.y = from.y; }
  private to(s: State) { this.state = s; this.t = 0; }
  /** Its rope is cut. */
  loose(w: World) { if (this.state !== 'hangs') return; this.to('falls'); w.cue('chainsnap', this.x, .8); w.cue('hchain', this.x, .8); w.shake(4); }
  /** It is somewhere else, and has been there for a while. */
  lies(x: number, y: number) { this.x = x; this.y = y; this.vx = this.vy = this.lean = 0; this.rested++; this.to('rests'); this.t = 99; }
  /** Whether there is air at that point. */
  airs(x: number, y: number) { return (this.state === 'sinks' || this.state === 'rests') && Math.abs(x - this.x) < DOME.half - 5 && y > this.y - 3 && y < this.y + DOME.high - 8; }
  /** One tick. `top`: how high the water stands there. */
  tick(w: World, l: Land, top: number) {
    this.t++; this.struck++; const free = (x: number, y: number) => !l.blocked(x, y, DOME.half - 4, DOME.high - 6);
    if (this.state === 'hangs') { this.lean = Math.sin(this.t / 47) * .05; return; }
    if (this.state === 'falls') { this.vy -= .5; this.y += this.vy; this.lean *= .9; if (this.y < top - 6) { this.to('sinks'); this.vy = -3; w.cue('seaplunge', this.x, .7); w.cue('knell', this.x, .7); w.shake(11); w.say({ k: 'own', what: 'splash', x: this.x, z: -top, y: 0, n: 4 }); } return; }
    this.vx *= this.state === 'rests' ? .88 : .975; if (this.vx && free(this.x + this.vx, this.y + 1)) this.x += this.vx; else this.vx *= -.4; if (Math.abs(this.vx) < .03) this.vx = 0;
    if (this.state === 'sinks') {
      this.vy += (-DOME.sinks - this.vy) * .05; const at = l.under(this.x, this.y + 1, DOME.half * .5); this.y += this.vy; this.lean += (Math.sin(this.t / 21) * .1 - this.vx * .05 - this.lean) * .06;
      if (this.y <= at) { this.y = at; this.vy = 0; this.vx *= .3; this.rested++; this.to('rests'); w.cue('knell', this.x, .56, .8); w.cue('ground', this.x, .5); w.shake(7); w.say({ k: 'own', what: 'silt', x: this.x, z: -at, y: 0, n: 3 }); } return;
    }
    this.lean += ((this.struck < 60 ? Math.sin(this.struck / 4) * .09 * (1 - this.struck / 60) : 0) - this.lean) * .3; if (l.under(this.x, this.y + 1, DOME.over) >= this.y - 2) return;
    this.to('sinks'); this.vy = -.2; this.vx += Math.sign(this.vx || 1) * .5; w.cue('creak', this.x, .5); w.cue('dclang', this.x, .5, .6);
  }
  /** His blade meets it. Says whether it did. */
  rings(w: World, h: Actor, from: number, to: number) {
    const d = (this.x - h.x) * h.face, y = h.at! + h.y + 28 - this.y; if (this.state === 'falls' || this.struck < DOME.again || d < from - DOME.half || d > to + DOME.half || y < -22 || y > DOME.high + 16) return false;
    this.struck = 0; this.vx += h.face * DOME.shoved; w.cue('knell', this.x, .74 + w.rand() * .06); w.shake(5); w.kick(h.face, 3); w.say({ k: 'own', what: 'rings', x: this.x, z: -this.y, y: DOME.high / 2, n: 1 }); return true;
  }
}
