// What is about to come down on him, how soon, and what helps against it. Only looks, never changes anything.
import { MOVES, type Hit } from './moves';
import type { Actor, World } from './world';

/** The shield, the way under it and past it, or a leap over it. */
export type Help = 'guard' | 'roll' | 'jump';
/** How many ticks ahead anybody is told. */
export const AHEAD = 34;
/** A low sweep passes under him, a heavy blow goes through his guard, and everything else he can stop. */
export const helps = (h: Hit): Help => (h.up ?? 99) <= 30 ? 'jump' : h.breaks ? 'roll' : 'guard';

/** What is lifted in one move and comes down in another. */
const LEADS: Partial<Record<Actor['who'], Readonly<Record<string, string>>>> = { yoke: { slam: 'stuck' }, stoker: { suck: 'blast' } };
/** The next blow of whatever `a` is doing now, in how many ticks it lands, and how far it carries him until then. Null when there is none, or when it is already out. `on`: also when only the move after this one brings it. */
export function coming(a: Actor, on = false): { wait: number; hit: Hit; go: number } | null {
  if (a.hp <= 0 || a.daze > 0) return null; const s = MOVES[a.who][a.move].steps, then = on ? LEADS[a.who]?.[a.move] : undefined; if (s[a.step].hit) return null;
  let wait = -a.t, go = 0; for (const q of then ? [...s.slice(a.step), ...MOVES[a.who][then].steps] : s.slice(a.step)) { go += q.move ?? 0; if (q.hit) return { wait, hit: q.hit, go }; wait += q.ticks; }
  return null;
}
/** The same, but only if it could reach him: he stands before it, near enough, and in its lane. */
export function threat(a: Actor, w: World): { wait: number; help: Help } | null {
  const in_ = a.move === 'lurk' ? w.reeds?.waking(a) ?? null : null; if (in_ !== null) return in_ > 0 ? { wait: in_, help: 'guard' } : null;
  const n = coming(a, true), h = w.hero; if (!n || n.wait > AHEAD || n.wait < 1) return null; const far = (h.x - a.x) * a.face;
  return far > n.hit.from - 26 && far < n.hit.to + n.go + 26 && Math.abs(h.z - a.z) < n.hit.depth + 14 ? { wait: n.wait, help: helps(n.hit) } : null;
}
