// What is about to come down on him, how soon, and what helps against it. Only looks, never changes anything.
import { MOVES, type Hit } from './moves';
import type { Actor, World } from './world';

/** The shield, the way under it and past it, or a leap over it. */
export type Help = 'guard' | 'roll' | 'jump';
/** How many ticks ahead anybody is told. */
export const AHEAD = 34;
/** A low sweep passes under him, a heavy blow goes through his guard, and everything else he can stop. */
export const helps = (h: Hit): Help => (h.up ?? 99) <= 30 ? 'jump' : h.breaks ? 'roll' : 'guard';

/** The next blow of whatever `a` is doing now, and in how many ticks it lands. Null when there is none, or when it is already out. */
export function coming(a: Actor): { wait: number; hit: Hit } | null {
  if (a.hp <= 0 || a.daze > 0) return null; const s = MOVES[a.who][a.move].steps; if (s[a.step].hit) return null;
  let wait = s[a.step].ticks - a.t; for (let i = a.step + 1; i < s.length; i++) { const hit = s[i].hit; if (hit) return { wait, hit }; wait += s[i].ticks; }
  return null;
}
/** The same, but only if it could reach him: he stands before it, near enough, and in its lane. */
export function threat(a: Actor, w: World): { wait: number; help: Help } | null {
  const in_ = a.move === 'lurk' ? w.reeds?.waking(a) ?? null : null; if (in_ !== null) return in_ > 0 ? { wait: in_, help: 'guard' } : null;
  const n = coming(a), h = w.hero; if (!n || n.wait > AHEAD || n.wait < 1) return null; const far = (h.x - a.x) * a.face; let go = 0; const s = MOVES[a.who][a.move].steps; for (let i = a.step; i < s.length; i++) { go += s[i].move ?? 0; if (s[i].hit) break; }
  return far > n.hit.from - 26 && far < n.hit.to + go + 26 && Math.abs(h.z - a.z) < n.hit.depth + 14 ? { wait: n.wait, help: helps(n.hit) } : null;
}
