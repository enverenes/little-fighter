// Whoever strikes in the air turns once with the blade, throwing himself up a little, and comes down on them with the point first. Only if he looks up does he strike over his head and stay up there: once in one leap.
// That one only where the ground has heights (land.ts).
import { beats } from './cels';
import type { Hit, Move } from './moves';

const FLAT: Hit = { dmg: 9, from: -36, to: 62, depth: 19, up: 62, push: 1.2, stop: 4, shake: 2 };
/** Over his head: whoever hangs up there is kept up there by that. */
const OVER: Hit = { dmg: 10, from: -26, to: 50, depth: 19, up: 112, push: .5, lift: 4.6, stop: 5, shake: 2 };
export const aloft: Record<string, Move> = {
  airup: { steps: beats([3, 'Xc1-2', { cue: ['effort'] }], [2, 'Xc3-4', { cue: ['slash'] }], [6, 'Xc5-8', { hit: OVER }], [5, 'Xc9-13'], [8, 'Xc14-17', { free: true, cue: ['cloth'] }]) },
  air1: { steps: beats([2, 'Xa1-2', { cue: ['effort'] }], [3, 'Xa3-5', { cue: ['slash'] }], [6, 'Xa6-9', { hit: FLAT }], [3, 'Xa10-11'], [9, 'Xa12-17', { free: true, cue: ['cloth'] }]) },
};
/** What he does there. */
export const SLASHES = /^air/;
/** While he does it he hangs there for a moment: at its beginning he rises at least so fast. And so fast he throws himself up for the turn. */
export const HANGS = 1.6, ONCE_MORE = 4.1;
/** Which one: `n`: how many there have been in this leap, `up`: he looks up. Nothing at all: he turns once with it and comes down on them. */
export const slashes = (n: number, up: boolean): string | null => n || !up ? null : 'airup';
