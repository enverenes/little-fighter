// The blades he carries: one in his hand and the others on his back. One key takes up the next, at any time. Right after a blow that has gone home the other one strikes at once.
import type { Actor, Arm, World } from './world';

/** What each of them does then. What stands far away the sword has to reach first. */
export const FOLLOWS: Record<Arm, string> = { sword: 'cut3', shard: 'stab', quill: 'graze', anchor: 'haul6' };
const REACH = 92;
/** The sign for each of them. */
export const ARMED: Record<Arm, string> = { sword: 'i_blade', shard: 'i_shard', quill: 'i_quill', anchor: 'i_anchor' };
/** What it sounds like when he takes one of them in his hand. */
const DRAWN: Record<Arm, string> = { sword: 'ydraw', shard: 'qcut', quill: 'xfan', anchor: 'hchain' };
/** So long after a blow it can still follow, so many ticks until he can do that again, for how many of them it cuts deeper, and by how much. */
export const TURN = { after: 24, again: 150, sharp: 44, edge: 1.35 } as const;

export class Two {
  /** What he carries on his back: the one that comes next, and what comes after that. */
  spare: Arm | null = null; more: Arm[] = [];
  /** Ticks until the other one can follow a blow again, since a blow of his has gone home, and since he has changed them. */
  rest = 0; hit = 99; since = 999;
  /** How often he has struck like that. */
  times = 0;
  tick() { if (this.rest) this.rest--; if (this.hit < 99) this.hit++; if (this.since < 999) this.since++; }
  /** What he does now came out of the blow of another blade. */
  get sharp() { return this.rest > TURN.again - TURN.sharp; }
  /** He takes this one up, and what he had goes on his back, behind all the others. */
  takes(w: World, arm: Arm) { if (arm === w.arm) return; const [next, ...more] = [...(this.spare ? [this.spare] : []), ...this.more, w.arm].filter(a => a !== arm); this.spare = next; this.more = more; w.arm = arm; if (w.run) { w.run.arm = arm; w.run.spare = this.spare; } }
  changes(w: World, a: Actor, strikes = false) { const arm = this.spare!; this.takes(w, arm); this.since = 0; w.cue(DRAWN[arm], a.x); w.say({ k: 'turn', arm, spare: this.spare!, x: a.x, z: a.z, y: a.y, strikes }); }
  /** All he has with him, in the order in which they come to his hand. */
  all(w: World): Arm[] { return [w.arm, ...(this.spare ? [this.spare] : []), ...this.more]; }
  strikes(w: World, a: Actor) {
    const from = w.arm; this.changes(w, a, true); this.rest = w.given.swift(w, from) ? 0 : TURN.again; this.times++; w.flash(.12); w.shake(3); const far = Math.min(...w.foes().map(f => Math.abs(f.x - a.x))); w.set(a, w.arm === 'sword' && far > REACH ? 'dash' : FOLLOWS[w.arm]); a.vx *= .5;
  }
}
