// He strikes in the air without coming down for it: once around him from behind, as flat as a table, and over his head if he looks up. Twice in one leap. The second one is a chop: the blade goes on where the first has left it, behind him and up, and comes down before him with all of his weight, and he comes down with it.
// Only where the ground has heights (land.ts); in the street a blow out of the air is a fall. Whoever looks down still falls on them with the point first.
import { beats } from './cels';
import type { Hit, Move } from './moves';
import type { Actor, World } from './world';

const FLAT: Hit = { dmg: 9, from: -36, to: 62, depth: 19, up: 62, push: 1.2, stop: 4, shake: 2 };
/** Down before him, and over his head: whoever hangs up there is kept up there by that. */
const CHOP: Hit = { dmg: 10, from: -10, to: 62, depth: 19, up: 70, push: 1.5, stop: 5, shake: 2 }, OVER: Hit = { dmg: 10, from: -26, to: 50, depth: 19, up: 112, push: .5, lift: 4.6, stop: 5, shake: 2 };
export const aloft: Record<string, Move> = {
  air2: { steps: beats([4, 'Xw1-4', { cue: ['effort'] }], [3, 'Xw5-7', { cue: ['slash'] }], [4, 'Xw8-11', { hit: CHOP }], [4, 'Xw12-14'], [6, 'Xw15-18', { light: 'none' }], [9, 'Xw19-25', { free: true, cue: ['cloth'] }]) },
  /** If the ground comes before he is done with it, the blade comes down on the ground. */
  thuds: { steps: beats([2, 'Xw11', { hit: CHOP, cue: ['land', 'bites'] }], [2, 'Xw12', { hit: CHOP }], [6, 'Xw13-14 C36-39', { light: 'none' }], [9, 'C40-45', { free: true, cue: ['cloth'], light: 'none' }]) },
  airup: { steps: beats([3, 'Xc1-2', { cue: ['effort'] }], [2, 'Xc3-4', { cue: ['slash'] }], [6, 'Xc5-8', { hit: OVER }], [5, 'Xc9-13'], [8, 'Xc14-17', { free: true, cue: ['cloth'] }]) },
  air1: { steps: beats([2, 'Xa1-2', { cue: ['effort'] }], [3, 'Xa3-5', { cue: ['slash'] }], [6, 'Xa6-9', { hit: FLAT }], [3, 'Xa10-11'], [9, 'Xa12-17', { free: true, cue: ['cloth'] }]) },
};
/** What he does there. */
export const SLASHES = /^air/;
/** So often in one leap, and while he does it he hangs there for a moment: at its beginning he rises at least so fast. And so fast the second one takes him down. */
export const TWICE = 2, HANGS = 1.6, DRIVES = 3.4;
/** Which one: `n`: how many there have been in this leap, `up`: he looks up. None at all if that was enough. */
export const slashes = (n: number, up: boolean): string | null => n >= TWICE ? null : up ? 'airup' : n ? 'air2' : 'air1';
/** He reaches the ground with it: the rest of the chop he does there, unless he has already straightened up again. Whom it has met in the air it doesn't meet again. */
export function thuds(w: World, a: Actor): void { if (w.now(a).free) { w.set(a, 'land'); return; } const met = a.struck, done = !w.def(a).steps.slice(a.step).some(s => s.hit); w.set(a, 'thuds'); if (a.move !== 'thuds') return; if (done) w.stepTo(a, w.def(a).steps.findIndex(s => !s.hit)); a.struck = met; }
