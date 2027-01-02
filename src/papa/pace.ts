// Small steps every mind on the street needs: turning to him, walking somewhere, waiting for a turn.
import { isSmall } from './moves';
import type { Actor, World } from './world';

/** Moves that can hurt him: only a few of the drowned may be in one at the same time, the rest wait their turn. */
const BUSY = new Set(['hook', 'spring', 'leap', 'stab', 'cast', 'charge', 'chop', 'lash', 'scoop', 'jab', 'swing', 'smash', 'hang', 'swoop', 'fling', 'plant', 'cut', 'lunge', 'scream', 'claw', 'mow', 'shear']);
export const busy = (w: World) => w.actors.filter(a => isSmall(a.who) && BUSY.has(a.move)).length;
export const turnTo = (a: Actor, h: Actor) => { a.face = h.x > a.x ? 1 : -1; };
/** `v`, but never more than `most` in either direction. */
export const within = (v: number, most: number) => Math.max(-most, Math.min(most, v));
/** As deep in the street as somebody can stand who wants to stand there. Where the ground has heights the street has no depth. */
export const deep = (a: Actor, z: number) => a.at === undefined ? Math.max(4, Math.min(70, z)) : a.z;
/** Walks toward a point of the street, slower across it than along it. Says whether there was still some way to go. */
export function toward(a: Actor, x: number, z: number, v: number) {
  const dx = x - a.x, dz = deep(a, z) - a.z; if (Math.abs(dx) > 3) a.x += Math.sign(dx) * v; if (Math.abs(dz) > 2) a.z += Math.sign(dz) * v * .7;
  return Math.abs(dx) > 3 || Math.abs(dz) > 2;
}
export const lane = (a: Actor, h: { z: number }) => h.z + (a.id % 2 ? 26 : -26);
