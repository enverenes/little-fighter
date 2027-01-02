// What somebody has left behind there and nobody has fetched since: a blade, a word he can still give, a new cord for all of them (vows.ts). Each of it lies where one sees it long before one gets to it.
import { CELL } from './land';
import type { Arm, World } from './world';
import { GRIPS } from './yard';

export type Kept = 'anchor' | 'shard' | 'word' | 'cord';
/** What it is and where, in fields. */
export interface Cache { readonly what: Kept; readonly x: number; readonly y: number }
const PICS: Partial<Record<Kept, string>> = { anchor: 'anchor', shard: 'shard', cord: 'strings' };
/** What of it he holds over his head, and what stays where it was. */
const PARTS: Partial<Record<Kept, { held: string; then: string; stays: true }>> = { anchor: { held: 'anchor2', then: 'anchor1', stays: true }, cord: { held: 'strings2', then: 'strings1', stays: true } };
/** How far around it a word is his, and how high over the ground it lies. */
const REACH = { x: 20, y: 34 } as const;

export class Trove {
  /** Ticks since each of it is his. -1: it still lies there. */ readonly got: number[];
  constructor(w: World, readonly all: readonly Cache[]) {
    this.got = all.map(q => w.trove.includes(w.place + ':' + q.what) || w.two.all(w).includes(q.what as Arm) ? 999 : -1);
    for (const [i, q] of all.entries()) if (this.got[i] >= 0) { const left = PARTS[q.what]; if (left) w.yard!.put({ name: 'post', pic: left.then, x: q.x * CELL, z: -q.y * CELL, still: true, stays: true }); } else if (q.what !== 'word') w.yard!.put({ name: q.what, pic: PICS[q.what]!, x: q.x * CELL, z: -q.y * CELL, near: q.what === 'cord' ? 44 : 34, ...PARTS[q.what], done: r => r.yard!.later(GRIPS, s => this.takes(s, i)) });
  }
  tick(w: World) {
    const h = w.hero; for (const [i, q] of this.all.entries()) if (this.got[i] >= 0) this.got[i]++; else if (q.what === 'word' && h.hp > 0 && Math.abs(h.x - q.x * CELL) < REACH.x && Math.abs(h.at! + h.y - q.y * CELL) < REACH.y) this.takes(w, i);
  }
  private takes(w: World, i: number) {
    const q = this.all[i], h = w.hero, x = q.x * CELL; this.got[i] = 0; w.say({ k: 'gets', of: w.place + ':' + q.what, what: q.what });
    if (q.what === 'anchor' || q.what === 'shard') { w.two.takes(w, q.what); w.cue(q.what === 'anchor' ? 'ground' : 'qstab', x); w.cue(q.what === 'anchor' ? 'adrag' : 'qcut', x); if (q.what === 'anchor') w.shake(8); w.say({ k: 'won', arm: q.what, x, up: q.y * CELL + 30 }); return; }
    if (q.what === 'word') w.cue('takesup', x, .8); w.cue('chime', x, q.what === 'word' ? .6 : .9, 1.2); w.cue(q.what === 'word' ? 'eburst' : 'qrope', x, .8); w.say({ k: 'mend', x: h.x, z: h.z }); w.flash(.15);
  }
}
