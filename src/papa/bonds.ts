// How he hangs in his chain, and how he tears it out of the wall (pit.ts). His only drawings from the front.
import { beats, round } from './cels';
import type { Move } from './moves';

/** So many drawings of it he pulls; with the next one it has broken. */
export const PARTS = { breaks: 20 } as const;
export const bonds: Record<string, Move> = {
  /** He only breathes. */
  shackled: { loop: true, steps: round('Hg1-16', 9, { 4: { cue: ['hchain'] } }) },
  tears: { steps: beats([100, 'Hk1-20'], [26, 'Hk21-33', { cue: ['cloth'] }]) },
};
