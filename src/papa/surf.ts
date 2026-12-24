// Where his way begins. He comes out of the sea with empty hands. What he has given his word to has put a sword between the stones for him, and he takes it himself.
// It never leaves his hand again until the last evening, when he lays it down with the same movement the other way round (scenes.ts, letGo).
import type { Move } from './moves';
import type { Actor, Pad, World } from './world';

/** Where it stands, from how near one hears it, how far his arm reaches, and how fast he walks with nothing in his hands. */
export const SURF = { sword: 212, hums: 96, arm: 25, step: .82 } as const;
/** How he takes it: what his hand does at the very end, backwards. */
export const TAKES: Move = { steps: [{ pic: 'o11', ticks: 16, cue: ['cloth'], safe: true }, { pic: 'o1', ticks: 9, safe: true, cue: ['ydraw'] }, { pic: 'o0', ticks: 46, safe: true, cue: ['adrag'] }] };

export class Surf {
  /** It is his. */
  taken = false;
  private hums = false;
  constructor(w: World) {
    w.quiet = true; w.mood = 'cold'; w.set(w.hero, 'bare');
    w.yard!.put({ name: 'sword', pic: 'sword', then: 'sword1', stays: true, x: SURF.sword, z: 38, near: 34, pose: 'takes', done: q => this.takes(q) });
  }
  private takes(w: World) {
    const y = w.yard!, h = w.hero; this.taken = true; y.bag.add('sword'); h.face = 1; w.say({ k: 'quiet' }); w.shake(6); w.flash(.5); w.two.takes(w, 'sword'); w.say({ k: 'won', arm: 'sword' });
    y.later(76, q => { q.quiet = false; q.mood = 'hope'; q.weary(300); });
  }
  /** Until then he can walk, and nothing else. */
  lead(w: World, h: Actor, p: Pad) {
    h.vx = 0; if (Math.abs(h.x - SURF.sword) < SURF.hums && !this.hums) { this.hums = true; w.cue('lure', SURF.sword); }
    if (w.yard!.handle(w, h, p, true)) return; const len = Math.max(1, Math.hypot(p.x, p.z)), dx = p.x / len, dz = p.z / len; if (Math.hypot(dx, dz) < .2) { w.set(h, 'bare'); return; }
    if (Math.abs(dx) > .2) h.face = dx > 0 ? 1 : -1; w.set(h, 'wade'); h.x = Math.min(SURF.sword - SURF.arm, h.x + dx * SURF.step); h.z += dz * SURF.step * .7; // nobody gets past it
  }
}
