// By a fire (hearths.ts): how he wakes it with his own blood, how he sits down by one that burns, and how he goes on.
import { beats, safe } from './cels';
import type { Move } from './moves';

type Part = Parameters<typeof beats>[number];
/** One beat out of several stretches of drawings, each with its own speed. */
const beat = (n: number, ...l: Part[]) => beats(...l).map(s => ({ ...s, beat: n }));
export const kneels: Record<string, Move> = {
  /** On his knee. He stands the sword up before him, shuts his hand around the blade and draws it down. Then the fist is out over the wood. It falls, drop by drop, and it catches, and the heat throws his cloak back. */
  wakes: { steps: safe([
    ...beat(0, [34, 'Xe1-15 Si33', { cue: ['cloth'] }]), ...beat(1, [24, 'Xf1-9', { cue: ['cloth'] }], [16, 'Xf10-12', { cue: ['clack'] }], [22, 'Xf13-19', { cue: ['scratch', 'flesh'] }]), ...beat(2, [14, 'Xf20-24', { cue: ['pgasp'] }]),
    ...beat(3, [48, 'Xf25-28 Xf27-25 Xf26-28']), ...beat(4, [40, 'Si34-45', { cue: ['cloth'] }]), ...beat(5, [58, 'Xg1-17', { cue: ['cloth'] }]),
  ]) },
  warms: { steps: safe([...beat(0, [34, 'Xe1-15 Si33', { cue: ['cloth'] }]), ...beat(1, [8, 'Si34-37'], [44, 'Xg4-17', { cue: ['cloth'] }])]) },
  /** He sits on the ground, one arm over his knee, the sword beside him, and breathes; now and then he holds a hand to the fire. */
  sits: { loop: true, hum: 'breath', steps: safe([...beat(0, [26, 'Xg17'], [14, 'Xh13-15'], [26, 'Xh15'], [14, 'Xh14-13'], [30, 'Xg17'], [14, 'Xh13-15'], [26, 'Xh15'], [14, 'Xh14-13'], [22, 'Xg17']), ...beat(1, [30, 'Xh1-6', { cue: ['cloth'] }], [22, 'Xh6'], [16, 'Xh7'], [24, 'Xh8'], [26, 'Xh9-13'])]) },
  /** Only when he is up again can anybody touch him. */
  departs: { steps: [...safe(beat(0, [20, 'Xg16-4/2', { cue: ['effort'] }], [18, 'Xe15-1/2', { cue: ['cloth'] }])), ...beat(1, [6, 'Su63', { free: true }])] },
};
