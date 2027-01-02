// How a mower thinks: it runs around him low over the ground, rears up, and both sickles come down. If they miss they are stuck, and that is his moment.
// As long as reeds stand somewhere near it goes back into them. Its pictures and timing are in straw.ts, who hides where is in reeds.ts.
import { busy, deep, lane, toward, turnTo, within } from './pace';
import type { Actor, World } from './world';

/** From how far it jumps, from how far it runs through him, how high it jumps, and how long that takes. */
const JUMPS = { from: 44, to: 168 } as const, RUNS = { from: 16, to: 96 } as const, RISE = 3.3, AIR = 20, /** The same where the ground has heights. */ HIGH = 4;
/** How fast it runs, and how far around him. */
const FAST = 2.15, ROUND = 124;

export function mower(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z, gap = Math.abs(h.x - a.x); if (a.move === 'mow' || a.move === 'shear' && !a.step) { turnTo(a, h); a.z += within(dz, .6); return; }
  if (a.move !== 'walk' && a.move !== 'stand') return;
  if (a.wait <= 0 && Math.abs(dz) < 13 && busy(w) < 2) { if (gap > RUNS.from && gap < RUNS.to && w.rand() < .4) { turnTo(a, h); w.set(a, 'shear'); return; } if (gap > JUMPS.from && gap < JUMPS.to) { turnTo(a, h); w.set(a, 'mow'); return; } a.wait = 6; }
  const c = a.wait > 4 ? w.reeds?.cover(w, a) : null; if (c) { w.set(a, 'walk'); a.face = c.x > a.x ? 1 : -1; if (!toward(a, c.x, c.z, FAST)) w.reeds!.goesIn(w, a, c); return; }
  const x = h.x + a.side * (ROUND + a.id % 3 * 16), z = a.wait > 0 ? lane(a, h) : h.z, way = Math.abs(x - a.x) + Math.abs(deep(a, z) - a.z);
  if (way < (a.move === 'stand' && a.wait > 0 ? 40 : 8)) { w.set(a, 'stand'); turnTo(a, h); return; } w.set(a, 'walk'); a.face = x > a.x ? 1 : -1; toward(a, x, z, FAST);
}
/** Off the ground, so that it comes down where he stands now. */
export function jumps(w: World, a: Actor) { const h = w.hero; turnTo(a, h); a.vx = a.face * Math.max(1.4, Math.min(5.4, (Math.abs(h.x - a.x) - 24) / AIR)); a.vy = w.land ? HIGH : RISE; a.y = .1; w.set(a, 'leap'); }
/** What it does when a move of its own has run its course. Says whether there was anything to do. */
export function reaps(w: World, a: Actor) { if (a.move === 'mow') { jumps(w, a); return true; } if (a.move === 'skid') { a.side = a.x > w.hero.x ? 1 : -1; w.set(a, 'open'); return true; } if (a.move === 'open') { a.wait = 58 + w.rand() * 60; w.set(a, 'walk'); return true; } return false; } // away, and back into them if there are any
