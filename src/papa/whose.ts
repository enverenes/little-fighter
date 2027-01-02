// Who it was that one has just heard. A sound knows only its name and its place; and whoever strikes while he goes forward has gone on a little by the time it is looked at, and is perhaps one drawing further.
import { MOVES } from './moves';
import type { Actor } from './world';

/** How far somebody can have gone in one tick. */
const GOES = 10;
export function whose(name: string, x: number, actors: readonly Actor[]): Actor | undefined {
  const off = (a: Actor) => Math.abs(a.x - x), sounds = (a: Actor) => { const s = MOVES[a.who][a.move].steps; return !!(s[a.step].cue?.includes(name) || s[a.step - 1]?.cue?.includes(name)); };
  return actors.filter(a => off(a) < GOES && sounds(a)).sort((p, q) => off(p) - off(q))[0];
}
