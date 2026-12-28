// He strikes in the air without coming down for it: once around him from behind, as flat as a table, then down before him, and over his head if he looks up. Twice in one leap.
// Only where the ground has heights (land.ts); in the street a blow out of the air is a fall. Whoever looks down still falls on them with the point first.
import { beats } from './cels';
import type { Hit, Move } from './moves';

const FLAT: Hit = { dmg: 9, from: -36, to: 62, depth: 19, up: 62, push: 1.2, stop: 4, shake: 2 };
/** Down before him, and over his head: whoever hangs up there is kept up there by it. */
const CHOP: Hit = { dmg: 10, from: -10, to: 62, depth: 19, up: 70, push: 1.5, stop: 5, shake: 2 }, OVER: Hit = { dmg: 10, from: -26, to: 50, depth: 19, up: 112, push: .5, lift: 4.6, stop: 5, shake: 2 };
export const aloft: Record<string, Move> = {
  air2: { steps: beats([5, 'Xb1-4', { cue: ['effort'] }], [3, 'Xb5-6', { cue: ['slash'] }], [6, 'Xb7-9', { hit: CHOP }], [4, 'Xa10-12'], [9, 'Xa13-17', { free: true, cue: ['cloth'] }]) },
  airup: { steps: beats([3, 'Xc1-2', { cue: ['effort'] }], [2, 'Xc3-4', { cue: ['slash'] }], [6, 'Xc5-8', { hit: OVER }], [5, 'Xc9-13'], [8, 'Xc14-17', { free: true, cue: ['cloth'] }]) },
  air1: { steps: beats([2, 'Xa1-2', { cue: ['effort'] }], [3, 'Xa3-5', { cue: ['slash'] }], [6, 'Xa6-9', { hit: FLAT }], [3, 'Xa10-11'], [9, 'Xa12-17', { free: true, cue: ['cloth'] }]) },
};
/** What he does there. */
export const SLASHES = /^air/;
/** So often in one leap, and while he does it he hangs there for a moment: at its beginning he rises at least so fast. */
export const TWICE = 2, HANGS = 1.6;
/** Which one: `n`: how many there have been in this leap, `up`: he looks up. None at all if that was enough. */
export const slashes = (n: number, up: boolean): string | null => n >= TWICE ? null : up ? 'airup' : n ? 'air2' : 'air1';
