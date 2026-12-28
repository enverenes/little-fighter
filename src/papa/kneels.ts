// By a fire (hearths.ts): how he wakes it with his own blood, how he sits down by one that burns, and how he goes on.
import { beats, safe } from './cels';
import type { Move } from './moves';

export const kneels: Record<string, Move> = {
  /** On his knee, the palm along the blade, the fist over the wood. It falls, drop by drop, and then it catches, and the heat throws his cloak back. */
  wakes: { steps: safe(beats([26, 'Si9-33/2', { cue: ['cloth'] }], [44, 'Si33-26', { cue: ['scratch'] }], [18, 'Si26-33', { cue: ['cloth'] }], [48, 'Si41-49', { cue: ['pgasp'] }], [40, 'Si34-45', { cue: ['cloth'] }], [40, 'Si45-33', { cue: ['cloth'] }])) },
  warms: { steps: safe(beats([26, 'Si9-33/2', { cue: ['cloth'] }], [30, 'Si33-28', { cue: ['cloth'] }])) },
  /** He sits there and breathes. */
  sits: { loop: true, hum: 'breath', steps: safe(beats([80, 'Si28-33 Si32-29'])) },
  departs: { steps: [...safe(beats([30, 'Si31-9/2', { cue: ['effort'] }])), ...beats([16, 'Wu3-17', { free: true, cue: ['cloth'] }]).map(s => ({ ...s, beat: 1 }))] },
};
