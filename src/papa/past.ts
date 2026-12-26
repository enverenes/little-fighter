// What he remembers. For a short while he is somewhere else, years earlier, and nobody can be hurt there. Every time there is less of it left: first everybody is still in it, then one is missing, then both.
// wait.ts isn't his memory but hers: the years on the other side of the wall.
// hide.ts: the golden reeds. cove.ts: the evening by the water. carry.ts: the way home, once with empty arms, and at the very end once more as it was. The first evening (eve.ts) goes by the same rules.
// How one gets there and back is in main.ts, what it looks like in recall.ts.
import type { Actor, Pad, World } from './world';

export type Memory = 'hide' | 'cove' | 'lost' | 'carry' | 'hers';
/** Where he stands when it comes over him, and from where one sees him: the memory begins in the same spot. */
export interface From { x: number; z: number; cam: number }
/** The keys he needs, and what for. `part`: how much of it is done. */
export interface Shows { keys: readonly string[]; how?: 'press' | 'hold' | 'mash'; now?: boolean; part?: number }

export interface Past {
  /** What he does with the keys, and what the others do. */
  lead(w: World, a: Actor, p: Pad): void; mind(w: World, a: Actor): void;
  /** One tick, after everybody has moved. A move has run its course. Somebody is back on the ground. */
  fly(w: World): void; after(w: World, a: Actor): void; landed(w: World, a: Actor): void;
  shows(w: World): Shows | null;
  /** Time waits a little. Where the eye goes. */
  slows(): boolean; eye(w: World): number;
  /** The last spot of it that goes out, on the screen. */
  rests(w: World): readonly [x: number, y: number];
  /** What is played to it, how loud, and in how many seconds that changes. */
  tune(w: World): readonly [loop: string, level: number, fade: number];
}
/** Where he wants to go: never faster aslant than straight on. */
export function way(p: Pad): readonly [x: number, z: number, goes: boolean] { const l = Math.hypot(p.x, p.z); return l > 1 ? [p.x / l, p.z / l, true] : [p.x, p.z, l > .2]; }
