// Whoever strikes in the air turns once with the blade, throwing himself up a little, and comes down on them with the point first. Only if he looks up does he strike over his head and stay up there: once in one leap.
// That one only where the ground has heights (land.ts).
import { beats } from './cels';
import type { Hit, Move } from './moves';

const FLAT: Hit = { dmg: 9, from: -36, to: 62, depth: 19, up: 62, push: 1.2, stop: 4, shake: 2 };
/** Over his head: whoever hangs up there is kept up there by that. */
const OVER: Hit = { dmg: 10, from: -26, to: 50, depth: 19, up: 112, push: .5, lift: 4.6, stop: 5, shake: 2 };
const WIDE: Hit = { dmg: 14, from: -40, to: 74, depth: 22, up: 66, push: 4, stop: 7, shake: 5, breaks: true }, LIFTS: Hit = { dmg: 14, from: -30, to: 58, depth: 22, up: 122, push: .8, lift: 5, stop: 7, shake: 5, breaks: true };
export const aloft: Record<string, Move> = {
  airup: { steps: beats([3, 'Xc1-2', { cue: ['effort'] }], [2, 'Xc3-4', { cue: ['slash'] }], [6, 'Xc5-8', { hit: OVER }], [5, 'Xc9-13'], [8, 'Xc14-17', { free: true, cue: ['cloth'] }]) },
  /** With the anchor the weight of it takes him along: out from behind him, through under his boots and up in front. */
  air2: { steps: beats([5, 'Za1-3', { cue: ['effort'] }], [3, 'Za4-5', { cue: ['aswing'] }], [7, 'Za6-9', { hit: WIDE }], [5, 'Za10-11'], [11, 'Za12-17', { free: true, cue: ['cloth'] }]) },
  /** The same up over his head. */
  air3: { steps: beats([5, 'Zb1-2', { cue: ['effort'] }], [3, 'Zb3-4', { cue: ['aswing'] }], [8, 'Zb5-9', { hit: LIFTS }], [6, 'Zb10-13'], [9, 'Zb14-17', { free: true, cue: ['cloth'] }]) },
  /** And with the two short ones, close to him and fast. */
  air4: { steps: beats([2, 'Zc1-2'], [2, 'Zc3-4', { cue: ['qcut'] }], [5, 'Zc5-9', { hit: { ...OVER, dmg: 8, from: -20, to: 40, stop: 4 } }], [4, 'Zc10-13'], [7, 'Zc14-17', { free: true, cue: ['cloth'] }]) },
  /** He has come down on somebody: both boots on him, all of him goes into his knees, and over he goes. */
  airspring: { steps: beats([4, 'J13-15/2', { cue: ['body'] }], [3, 'J16-17', { cue: ['effort', 'flip'] }], [10, 'O22-26/2 O30-34/2', { safe: true }], [10, 'J19-24', { free: true, cue: ['cloth'] }]) },
  air1: { steps: beats([2, 'Xa1-2', { cue: ['effort'] }], [3, 'Xa3-5', { cue: ['slash'] }], [6, 'Xa6-9', { hit: FLAT }], [3, 'Xa10-11'], [9, 'Xa12-17', { free: true, cue: ['cloth'] }]) },
};
/** What he does there. */
export const SLASHES = /^air/;
/** While he does it he hangs there for a moment: at its beginning he rises at least so fast. And so fast he throws himself up for the turn. */
export const HANGS = 1.6, ONCE_MORE = 4.1;
/** With the anchor and the short blades it is this one, if he looks up and if he doesn't; then the anchor only comes down. */
export const HEFTED = { up: 'air3', on: 'air2' } as const, TWICE = 'air4';
/** The anchor hangs over his head until they are so near under him. */
export const DOWN = 58;
/** Which one: `n`: how many there have been in this leap, `up`: he looks up. Nothing at all: he turns once with it and comes down on them. */
export const slashes = (n: number, up: boolean): string | null => n || !up ? null : 'airup';
