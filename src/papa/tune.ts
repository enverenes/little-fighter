// The song they sang her to sleep with. The father knows how it begins; how it ends only she knows, and that is what the whole story hangs on (tale.ts).
// Knocked on a wall it is nothing but these seven notes, and nobody who hears them has to be told what they are.
import type { Note } from './tale';

/** His half: when each note falls, in seconds, and how far it lies from the first one, in half steps. */
const HIS: readonly (readonly [at: number, step: number])[] = [[0, 0], [.6, -2.9], [1.26, -6.5], [1.79, -3.2], [2.39, -.8], [2.93, -3.2], [3.69, -7.3]];
/** Knuckles are slower than a voice. */
const SLOW = 1.25;
export const NOTES = HIS.length;
/** How much faster a recording of the first note has to run to be another one. */
export const up = (step: number) => 2 ** (step / 12);
/** One of his notes, as a pitch. */
export const note = (i: number) => up(HIS[i][1]);
/** How long it takes from the first knock to the one with this number, in seconds. */
export const until = (i: number, slow = SLOW) => HIS[i][0] * slow;
/** Knocks from one note of his half up to another, as a picture plays them. */
export function knocks(at: number, how: { cue?: 'tap' | 'tapwall'; from?: number; to?: number; slow?: number; level?: number; pan?: number } = {}): Note[] {
  const { cue = 'tapwall', from = 0, to = NOTES, slow = SLOW, level = 1, pan = 0 } = how;
  return HIS.slice(from, to).map(([t, step]) => ({ at: at + (t - HIS[from][0]) * slow, cue, pitch: up(step), level, pan }));
}
