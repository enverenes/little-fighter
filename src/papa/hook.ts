// An iron ring over a depth, and the chain he won from Morrow: he throws it there, it takes him up, and he leaves the ring with all of its speed. Only where the ground has heights (land.ts).
// What the chain looks like is in iron.ts. Where the rings hang belongs to the place.
import { FLUNG, HALF, type Land } from './land';
import type { Actor, Pad, World } from './world';

/** How far the chain carries, for how many ticks he throws it, and how fast it flies. How fast he goes at first, what he gains in a tick, and how fast at most. With what he leaves the ring, up and to the side. How far over his feet his hands are. From which slope on he goes up it with both hands over his head. */
export const HOOK = { reach: 240, throws: 4, flies: 30, from: 5, more: 1.6, most: 13, up: 6.8, on: 2.9, hands: 50, steep: 1.5 } as const;
/** `ring`: which one. `way`: how far the chain has flown. `v`: how fast he goes. `on`: it holds. */
export interface Hooked { ring: number; x: number; y: number; t: number; way: number; v: number; on: boolean }
const FROM = /^(idle|walk|run|land|guard|hold|roll|rise|float|drop|hang)$/;

/** The ring he would reach from here: ahead of him, over him, and no stone between. The nearest one. */
export function within(l: Land, a: Actor): number {
  const y = (a.at ?? 0) + a.y + HOOK.hands; let best = -1, far: number = HOOK.reach; for (const [i, r] of l.rings.entries()) { const dx = (r.x - a.x) * a.face, dy = r.y - y, d = Math.hypot(dx, dy); if (d >= far || dy < 14 || dx < -26 || !l.clear(a.x, y, r.x, r.y)) continue; best = i; far = d; } return best;
}
/** Guard and leap, if there is a ring. Says whether he throws. */
export function casts(w: World, l: Land, h: Actor, p: Pad): boolean {
  if (h.hook || !p.guard || !w.gifts.has('chain') || !FROM.test(h.move)) return false; if (Math.abs(p.x) > .3) h.face = p.x > 0 ? 1 : -1; const i = within(l, h); if (i < 0 || !w.take('jump')) return false;
  const r = l.rings[i]; w.take('guard'); h.grip = undefined; h.face = r.x < h.x - 4 ? -1 : r.x > h.x + 4 ? 1 : h.face; h.vx = h.vy = 0; if (h.y <= 0) h.y = .1; h.hook = { ring: i, x: r.x, y: r.y, t: 0, way: 0, v: HOOK.from, on: false }; w.set(h, 'casts'); return true;
}
/** One tick on it, instead of a step. */
export function pulls(w: World, l: Land, a: Actor) {
  const k = a.hook!, feet = a.at! + a.y, dx = k.x - a.x, dy = k.y - feet - HOOK.hands, d = Math.hypot(dx, dy); k.t++; if (!/^(casts|soars|hoist)$/.test(a.move)) { a.hook = undefined; return; }
  if (!k.on) {
    if (k.t <= HOOK.throws) return; k.way += HOOK.flies; if (k.way < d) return; k.on = true; w.set(a, Math.abs(dy) > Math.abs(dx) * HOOK.steep ? 'hoist' : 'soars'); w.cue('dclang', k.x, 1.7, .55); w.shake(3); w.say({ k: 'own', what: 'ring', x: k.x, z: -k.y, y: 0, n: k.ring }); return;
  }
  if (w.take('jump') || d <= k.v + 10) { leaves(w, a, Math.sign(dx) || a.face); return; }
  k.v = Math.min(HOOK.most, k.v + HOOK.more); let x = a.x + dx / d * k.v, y = feet + dy / d * k.v; if (l.blocked(x, y, HALF - 2, 44)) { if (!l.blocked(a.x, y, HALF - 2, 44)) x = a.x; else if (!l.blocked(x, feet, HALF - 2, 44)) y = feet; else { leaves(w, a, a.face); return; } }
  if (Math.hypot(x - a.x, y - feet) < k.v * .35 && k.t > 14) { leaves(w, a, a.face); return; } a.x = a.lx = x; a.at = l.under(x, y, HALF - 2); a.y = Math.max(.1, y - a.at); a.z = -a.at;
}
/** He lets go, and has all of it in his leap. After that he can be gone in the air once more. */
function leaves(w: World, a: Actor, dir: number) { a.hook = undefined; a.vy = HOOK.up; a.vx = dir * HOOK.on; a.off = FLUNG; a.lets = 6; w.flight.n = 0; w.set(a, 'rise'); w.cue('flip', a.x); w.cue('cloth', a.x, 1.2); }
