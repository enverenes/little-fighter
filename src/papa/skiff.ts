// The raft the two of them have made of the wheel. The water in the drowned town stands still and nothing drives it: it lies where it lies until he throws his chain at something that holds and hauls. Then it glides there, and nobody has to stand on it for that.
// From a roof or a landing he hauls it to himself the same way. What stops it is whatever stops everything: stone, and gates that are down.
// Where it goes to is in tideway.ts, what bites into its ends in gullet.ts, what it looks like in awash.ts.
import type { Land, Slab } from './land';
import type { Actor, World } from './world';

/** How wide it is and how much of that one end is, how high its boards lie over the sea, how thick they are. How far his chain hauls it, how fast it goes at most, how fast it comes and goes, and how it slows down when nothing hauls. */
export const RAFT = { wide: 240, end: 80, over: 12, thick: 14, reach: 330, most: 3.2, soft: .06, brakes: .012, drags: .985 } as const;

export class Skiff {
  readonly slab: Slab; v = 0; /** The middle of all of it, also of what is already gone. */ mid: number; /** Where it is being hauled to. */ goal: number | null = null; /** Between these two it lies, and gets no further. */ pen: readonly [number, number] | null = null;
  /** Its left and its right end are gone, and for how long. */ readonly lost: [boolean, boolean] = [false, false]; readonly torn: [number, number] = [0, 0];
  /** Ticks since it has run into something. How deep it lies, and how far it leans to the right. */ bump = 999; dip = 0; lean = 0; private t = 0; private sinks = 0; private was = false;
  constructor(x: number, readonly sea: number, slab: (id: string, x: number, w: number, top: number, h: number, plank: boolean) => Slab) { this.mid = x; this.slab = slab('raft', x - RAFT.wide / 2, RAFT.wide, sea + RAFT.over, RAFT.thick, true); }
  get lo() { return this.mid - RAFT.wide / 2 + (this.lost[0] ? RAFT.end : 0); }
  get hi() { return this.mid + RAFT.wide / 2 - (this.lost[1] ? RAFT.end : 0); }
  /** Whether somebody stands on it. */
  bears(a: Actor) { return a.y <= 0 && a.at === this.slab.top && a.x > this.lo - 10 && a.x < this.hi + 10; }
  hauls(x: number) { this.goal = x; }
  /** It lies somewhere else at once, whole again. */
  lies(x: number) { this.mid = x; this.v = 0; this.goal = null; this.lost[0] = this.lost[1] = false; this.torn[0] = this.torn[1] = 0; this.slab.x = this.lo; this.slab.w = this.hi - this.lo; this.slab.on = true; }
  tears(end: 0 | 1) { this.lost[end] = true; this.torn[end] = 1; this.v += end ? -1.4 : 1.4; this.sinks = 7; }
  /** Something heavy has come down on it, or comes up under it. */
  sways(by: number, lean = 0) { this.sinks += by; this.lean += lean; }

  /** One tick. `moves`: takes along whoever stands on it. `others`: whoever else is on it. Says how far it has gone. */
  tick(w: World, l: Land, moves: (s: Slab, x: number, top: number) => void, others: readonly Actor[]): number {
    this.t++; this.bump++; for (const i of [0, 1] as const) if (this.torn[i]) this.torn[i]++; const s = this.slab, h = w.hero;
    if (this.goal !== null) { const d = this.goal - this.mid, want = Math.sign(d) * Math.min(RAFT.most, Math.sqrt(Math.abs(d) * RAFT.brakes * 2)); this.v += Math.max(-RAFT.soft, Math.min(RAFT.soft, want - this.v)); if (Math.abs(d) < 2 && Math.abs(this.v) < .4) this.goal = null; } else { this.v *= RAFT.drags; if (Math.abs(this.v) < .02) this.v = 0; }
    let go = this.v; if (go) { const front = go > 0 ? this.hi : this.lo; if (this.pen && (go > 0 ? front + go > this.pen[1] : front + go < this.pen[0]) || l.blocked(front + go, s.top - 12, 1, 26)) { if (Math.abs(go) > .5) { this.bump = 0; w.cue('raftbump', front, 1, Math.min(1, Math.abs(go) / 2.4)); w.shake(2 + Math.abs(go)); w.say({ k: 'own', what: 'knocks', x: front, z: -s.top, y: 0, n: Math.sign(go) }); this.lean -= Math.sign(go) * .02; } this.v = -go * .22; this.goal = null; go = 0; } }
    const on = this.bears(h); if (on && !this.was) { this.sinks += 4; this.lean += (h.x - this.mid) / RAFT.wide * .05; } this.was = on; this.dip += this.sinks * .2; this.sinks *= .78; this.dip += ((on ? 1.6 : 0) - this.dip) * .09; const weight = on ? (h.x - this.mid) / RAFT.wide * .05 : 0; this.lean += (weight - this.lean) * .06;
    this.mid += go; const x = this.lo, top = this.sea + RAFT.over - Math.round(this.dip) + Math.round(Math.sin(this.t / 41) * .9), dx = x - s.x, riders = others.filter(a => a !== h && this.bears(a)); s.w = this.hi - x; moves(s, x, top);
    for (const a of riders) { a.x += go; a.lx = a.x; a.px = (a.px ?? a.x) + go; a.at = top; a.z = -top; } void dx;
    if (Math.abs(this.v) > .7 && this.t % 74 === 0) w.cue('creak', this.mid, .8, .4); if (Math.abs(this.v) > 1.2 && this.t % 37 === 0) w.cue('wade', go > 0 ? this.hi : this.lo, .8, .35); return go;
  }
}
