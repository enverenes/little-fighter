// How he hangs in his chain, and how he tears it out of the wall (pit.ts). His only drawings from the front.
import { beats, round } from './cels';
import type { Move } from './moves';

/** So many drawings of it he pulls; with the next one it has broken. */
export const PARTS = { breaks: 16 } as const;
export const bonds: Record<string, Move> = {
  /** He only breathes. */
  shackled: { loop: true, steps: round('Hg1-16', 9) },
  tears: { steps: beats([96, 'Hk1-16'], [30, 'Hk17-32', { cue: ['cloth'] }]) },
};
