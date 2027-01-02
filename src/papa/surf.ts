// Where his way begins. He comes out of the sea with empty hands. What he has given his word to has put a sword between the stones for him, and he takes it himself.
// It never leaves his hand again until the last evening, when he lets it fall (scenes.ts, letGo).
import { beats, safe } from './cels';
import type { Move } from './moves';
import type { Actor, Pad, World } from './world';
import type { Thing } from './yard';

/** Where it stands and how high its grip is, from how near one hears it, how far his arm reaches, how long it takes him to close his hand on it, and how fast he walks with nothing in his hands. */
export const SURF = { sword: 212, z: 38, grip: 47, hums: 96, arm: 25, reach: 30, step: .82 } as const;
/** Heaps of stones like the one it stands in, each with a slit in it and nothing in the slit. The moss on them isn't equally old. When he has taken his, it looks as they do. Nobody says anything about it, until the old smith does (scenes.ts, sevrinIntro). */
export const OTHERS: readonly (readonly [pic: string, x: number, z: number])[] = [['cairn2', 72, 9], ['cairn3', 120, 63], ['cairn1', 158, 7], ['cairn3', 282, 61], ['cairn2', 334, 8], ['cairn1', 404, 65]];
/** How he takes it: the same hand that he holds out to her at the very end. Then it is out of the stones, all the way up over his head, and he brings it down slowly. */
export const TAKES: Move = { steps: safe(beats([SURF.reach, 'Ba67-76', { cue: ['cloth'] }], [9, 'C12-17', { cue: ['ydraw'] }], [46, 'C18-20 E2-60/4', { cue: ['adrag'] }])) };

/** Where all that is: how far along the way, how far down the street, and what stands around it. */
export interface Shore { readonly sword: number; readonly z: number; readonly others: readonly (readonly [pic: string, x: number, z: number])[] }

export class Surf {
  /** It is his. */
  taken = false;
  private hums = false;
  constructor(w: World, private readonly at: Shore = { sword: SURF.sword, z: SURF.z, others: OTHERS }) {
    w.quiet = true; w.mood = 'cold'; w.set(w.hero, 'bare');
    at.others.forEach(([pic, x, z], i) => w.yard!.put({ name: 'heap' + i, pic, x, z, still: true, stays: true }));
    w.yard!.put({ name: 'sword', pic: 'sword', stays: true, x: at.sword, z: at.z, near: 34, pose: 'takes', done: (q, t) => this.takes(q, t) });
  }
  /** It has called him, and now it is silent. One stands close by when he takes it. It stays where it is until his hand is on it, and answers only then. */
  private takes(w: World, t: Thing) {
    const y = w.yard!, h = w.hero; this.taken = true; y.bag.add('sword'); h.face = 1; w.say({ k: 'quiet' }); w.two.takes(w, 'sword');
    const near = 8, dx = (this.at.sword - SURF.arm - h.x) / near, dz = (this.at.z - h.z) / near; for (let i = 1; i <= near; i++) y.later(i, q => { q.hero.x += dx; q.hero.z += dz; });
    y.later(SURF.reach - 1, q => { t.pic = 'sword1'; q.shake(6); q.flash(.5); q.say({ k: 'won', arm: 'sword', x: this.at.sword, up: SURF.grip }); q.say({ k: 'strikes', part: 'free' }); });
    if (!w.land) w.closer({ x: this.at.sword - 12, z: this.at.z, y: 0 }, 48); y.later(SURF.reach + 34, q => q.whole());
    y.later(SURF.reach + 60, q => { q.quiet = false; q.mood = 'hope'; q.weary(300); });
  }
  /** Until then he can walk, and nothing else. */
  lead(w: World, h: Actor, p: Pad) {
    h.vx = 0; if (Math.abs(h.x - this.at.sword) < SURF.hums && !this.hums) { this.hums = true; w.cue('lure', this.at.sword); }
    if (w.yard!.handle(w, h, p, true)) return; const len = Math.max(1, Math.hypot(p.x, p.z)), dx = p.x / len, dz = p.z / len; if (Math.hypot(dx, dz) < .2) { w.set(h, 'bare'); return; }
    if (Math.abs(dx) > .2) h.face = dx > 0 ? 1 : -1; w.set(h, 'wade'); h.x = Math.min(this.at.sword - SURF.arm, h.x + dx * SURF.step); h.z += dz * SURF.step * .7; // nobody gets past it
  }
}
