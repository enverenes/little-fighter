// What is about to come down on him gleams, like steel that catches the light: a point at first, on the very thing whoever strikes will strike with; it grows until there is just time enough to do something, and it has gone out when the blow lands.
import type { Tone } from './ink';
import { isSmall } from './moves';
import { type Dot, type Skin, solid } from './skins';
import { tip } from './tips';
import type { View } from './view';
import { AHEAD, type Help } from './warn';
import { STREET, type Actor, type World } from './world';

/** Gold where his guard holds, red where only getting away helps, blue where it comes along the ground. */
export const GLEAMS: Readonly<Record<Help, Tone>> = { guard: 'iron', roll: 'blood', jump: 'azure' };
/** It is largest so many ticks before the blow. */
export const PEAK = 11;
/** How far along the six parts of a flare it is, so many ticks before the blow. */
export const gleams = (wait: number): number => wait > PEAK ? Math.max(0, AHEAD - wait) / (AHEAD - PEAK) * 3 : 3 + (PEAK - Math.max(0, wait)) / PEAK * 3;
/** The highest thing there is of somebody in a drawing, two dots below its edge: the middle of the first row that is more than a hair. */
export function crest(s: Skin): Dot | null {
  for (let r = 0; r < s.h; r++) for (let c = 0; c < s.w; c++) { let n = 0; while (solid(s, c + n, r)) n++; if (n > 1) return [c + (n >> 1), Math.min(s.h - 1, r + 2)]; }
  return null;
}
/** The dot of a drawing nearest to a place in it, no farther away than this: on the way from one drawing to the next a heavy thing doesn't go straight. */
export const NEAR = 16;
export function nearest(s: Skin, x: number, y: number): Dot | null {
  for (let r = 0; r <= NEAR; r++) for (let d = -r; d <= r; d++) for (const [c, l] of [[x + d, y - r], [x + d, y + r], [x - r, y + d], [x + r, y + d]] as Dot[]) if (solid(s, c, l)) return [c, l];
  return null;
}

/** Where on the screen the thing is that somebody strikes with, in the drawing one sees just now; nowhere as long as it isn't up yet. */
export function lifted(v: View, a: Actor, w: World): Dot | null {
  const pic = v.shows(a, w), s = v.skins.get(a.who, pic); if (!s) return null; const [from, to] = pic.split('>'), t = tip(a.who, pic.replace(/[~^]/, ''), !!to && v.flow.filmed(a.who, from, to.slice(0, to.lastIndexOf('.')))); if (t === null) return null; const x = t ? s.ax + t[0] : 0, y = t ? s.ay - t[1] : 0, at = t ? nearest(s, x, y) ?? [x, y] : crest(s); if (!at) return null; const dx = v.flipped(a.who, a.face) ? s.ax - 1 - at[0] : at[0] - s.ax;
  return [Math.round(a.x - w.cam) + dx, Math.round(STREET.top + a.z - a.y) - s.ay + at[1]];
}
/** A star of light on it, on somebody whose blow comes in so many ticks. What carries a lantern needs none: there the light itself turns (boards.ts). */
export function gleam(v: View, a: Actor, w: World, help: Help, wait: number) { const at = a.who === 'angler' ? null : lifted(v, a, w); if (at) v.flares.put(v.g, 'glint', gleams(wait), at[0], at[1], isSmall(a.who) ? 2 : 3, GLEAMS[help], a.face < 0 ? 1 : -1); }
