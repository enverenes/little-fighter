// What he has won in the foundry, picture by picture: the short blade in his left hand, the sword that burns, and how he goes down and comes back up.
// The rules for the first two are in world.ts, for the rest in smith.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const CUT: Hit = { dmg: 6, from: -6, to: 42, depth: 16, push: 1.1, stop: 3, shake: 1 };
/** Three pictures: the arm goes back, the blade passes, and from there on he may do whatever he likes. */
const quick = (from: number, hit: Hit, move: number): Move => ({ steps: [{ pic: 'q' + from, ticks: 3, cue: ['qcut'] }, { pic: 'q' + (from + 1), ticks: 3, move, hit }, { pic: 'q' + (from + 2), ticks: 3, move: 2, hit }, { pic: 'q' + (from + 2), ticks: 9, free: true }] });

/** The blade he beat out of his own shackle. Short and very fast, and it never leaves the left hand, so everything else he does stays the same. */
export const shard: Record<string, Move> = {
  quick1: quick(0, CUT, 6), quick2: quick(3, CUT, 6), quick3: quick(6, { ...CUT, to: 52 }, 9),
  quick4: { steps: [{ pic: 'q9', ticks: 4, cue: ['effort', 'qcut'], move: 5 }, { pic: 'q10', ticks: 3, move: 7, hit: { ...CUT, dmg: 13, to: 54, push: 4.4, stop: 6, shake: 3 } }, { pic: 'q11', ticks: 4, hit: { ...CUT, dmg: 13, to: 54, push: 4.4, stop: 6, shake: 3 } }, { pic: 'q11', ticks: 12, free: true, cue: ['cloth'] }] },
  /** In the air, without coming down for it. */
  skim: { steps: [{ pic: 'e0', ticks: 3, cue: ['qcut'] }, { pic: 'e1', ticks: 5, hit: { ...CUT, dmg: 8, to: 48, depth: 19, up: 70, stop: 4, shake: 2 } }, { pic: 'e2', ticks: 6 }] },
  /** Out of a roll, up from the ground: whatever is small goes up with it. */
  stab: { steps: [{ pic: 'e3', ticks: 3, cue: ['qstab'], move: 5 }, { pic: 'e4', ticks: 3, move: 16 }, { pic: 'e5', ticks: 5, move: 8, cue: ['effort'], hit: { dmg: 16, from: -8, to: 50, depth: 19, push: 2.4, lift: 5, stop: 7, shake: 4 } }, { pic: 'e5', ticks: 13, free: true, cue: ['cloth'] }] },
};

const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));
export const ember: Record<string, Move> = {
  /** On `e7` the sword catches fire. */
  kindle: { steps: safe([{ pic: 'e6', ticks: 6, cue: ['cloth'] }, { pic: 'e7', ticks: 6, cue: ['eglow'], shake: 3 }, { pic: 'e8', ticks: 15 }, { pic: 'e9', ticks: 6, free: true }]) },
  /** How he stands for as long as it burns. */
  smoulder: { loop: true, hum: 'breath', steps: [9, 10, 11, 10, 9, 10, 11, 10].map((i, n) => ({ pic: 'e' + i, ticks: 9, ...(n ? {} : { cue: ['cloth'] }) })) },
};
/** Down and up again. Which picture of `sink` shows is decided by how deep he is. */
export const deep: Record<string, Move> = {
  /** In somebody's fist, off the ground. */
  seized: { loop: true, steps: [{ pic: 'roll10', ticks: 9, cue: ['hurt'] }, { pic: 'roll9', ticks: 9 }] },
  sink: { loop: true, steps: run('k', 0, 5, 999, { 0: { cue: ['ghands'] }, 1: { cue: ['ggrab'], shake: 4 }, 2: { cue: ['gdrag'] }, 3: { cue: ['ggrab'], shake: 3 }, 4: { cue: ['gdrag'] }, 5: { cue: ['cloth'] } }).map(s => ({ ...s, safe: true })) },
  /** Only the sword is still there. */
  gone: { loop: true, steps: [{ pic: 'k6', ticks: 999, cue: ['sworddrop'], safe: true }] },
  under: { loop: true, steps: [{ pic: 'k6', ticks: 999, cue: ['cloth'], safe: true, gone: true }] },
  /** Through the floor. */
  burst: { steps: safe([{ pic: 'k7', ticks: 16, cue: ['eburst'], shake: 14 }, { pic: 'k8', ticks: 16, cue: ['cloth'] }, { pic: 'k9', ticks: 24, cue: ['ground'], shake: 9 }, { pic: 'k10', ticks: 26, cue: ['effort'] }, { pic: 'k11', ticks: 40, cue: ['step'], free: true }]) },
};
/** Which deed a move belongs to. Sevrin counts deeds, not blows: a whole string is one of them. */
export const DEED: Record<string, string> = {
  cut1: 'string', cut2: 'string', cut3: 'string', slam: 'string', quick1: 'string', quick2: 'string', quick3: 'string', quick4: 'string',
  dash: 'roll', stab: 'roll', dive: 'air', plunge: 'air', crash: 'air', skim: 'air', toss: 'chain', reach: 'chain', reel: 'chain', ride: 'chain', touch: 'chain', knell: 'bell',
  throw1: 'string', throw2: 'string', throw3: 'string', recall: 'string', graze: 'roll', flit: 'roll', hail: 'air', haul1: 'string', haul2: 'string', haul3: 'string', yank: 'roll', heave: 'air',
};
/** The moves that begin a new one. */
export const BEGINS = new Set(['cut1', 'quick1', 'dash', 'stab', 'dive', 'skim', 'toss', 'knell', 'throw1', 'graze', 'flit', 'hail', 'haul1', 'yank', 'heave']);
