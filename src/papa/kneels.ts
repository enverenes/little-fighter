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
    ...beat(3, [48, 'Xf25-28 Xf27-25 Xf26-28']), ...beat(4, [40, 'Si34-45', { cue: ['cloth'] }]), ...beat(5, [36, 'Si44-33', { cue: ['cloth'] }]),
  ]) },
  warms: { steps: safe([...beat(0, [34, 'Xe1-15 Si33', { cue: ['cloth'] }]), ...beat(1, [18, 'Si33-29', { cue: ['cloth'] }])]) },
  /** He sits there and breathes. */
  sits: { loop: true, hum: 'breath', steps: safe(beats([80, 'Si28-33 Si32-29'])) },
  /** Only when he is up again can anybody touch him. */
  departs: { steps: [...safe(beat(0, [34, 'Si33 Xe15-1', { cue: ['effort'] }])), ...beat(1, [6, 'Su63', { free: true }])] },
};
