// What he has won in the foundry, beat by beat: the short blade in his left hand, the sword that burns, and how he goes down and comes back up.
// The rules for the first two are in world.ts, for the rest in smith.ts.
import { beats, round, safe } from './cels';
import type { Hit, Move, Step } from './moves';

const CUT: Hit = { dmg: 6, from: -6, to: 44, depth: 16, push: 1.1, stop: 3, shake: 1 }, NEEDLE: Hit = { ...CUT, to: 76 }, CRESCENT: Hit = { ...CUT, dmg: 13, from: -72, to: 64, push: 4.4, stop: 6, shake: 3 };
/** The arm goes back, the blade passes, and from there on he may do whatever he likes. */
const quick = (back: string, cuts: string, through: string, rests: string, hit: Hit, move: number): Move => ({ steps: beats([3, back, { cue: ['qcut'] }], [3, cuts, { move, hit }], [3, through, { move: 2, hit }], [9, rests, { free: true }]) });

/** The blade he beat out of his own shackle. Short and very fast, and it never leaves the left hand, so everything else he does stays the same. */
export const shard: Record<string, Move> = {
  /** Down in front of him, up again, straight ahead. */
  quick1: quick('Sa6 Sa10 Sa15', 'Sa16-17', 'Sa18-19', 'Sa20-25', CUT, 6), quick2: quick('Sa25-26', 'Sa27-28', 'Sa29-30', 'Sa31-36', CUT, 6), quick3: quick('Sa40 Sa43 Sa45', 'Sa46-47', 'Sa48-49', 'Sa50-56/2', NEEDLE, 9),
  /** Once around himself, on one leg, and down with it: a ring as high as he is. */
  quick4: { steps: beats([4, 'Sa59-65/2', { cue: ['effort', 'qcut'], move: 5 }], [3, 'Sa66-67', { move: 7, hit: CRESCENT }], [4, 'Sa68-70', { hit: CRESCENT }], [12, 'Sa72-83/2', { free: true, cue: ['cloth'] }]) },
  /** In the air, without coming down for it. */
  skim: { steps: beats([3, 'Sb14 Sb18 Sb21', { cue: ['qcut'] }], [5, 'Sb22-26', { hit: { ...CUT, dmg: 8, from: -46, to: 48, depth: 19, up: 70, stop: 4, shake: 2 } }], [6, 'Sb27-33/2']) },
  /** Out of a roll, up from the ground: whatever is small goes up with it. */
  stab: { steps: beats([3, 'Sb51-53', { cue: ['qstab'], move: 5 }], [3, 'Sb54', { move: 16 }], [5, 'Sb56-58', { move: 8, cue: ['effort'], hit: { dmg: 16, from: -12, to: 52, depth: 19, push: 2.4, lift: 5, stop: 7, shake: 4 } }], [13, 'Sb60-78/3', { free: true, cue: ['cloth'] }]) },
};

export const ember: Record<string, Move> = {
  /** His bare hand goes along the blade, and it catches fire under it. */
  kindle: { steps: safe(beats([6, 'Ki6-14/2', { cue: ['cloth'] }], [6, 'Ki17-22', { cue: ['eglow'], shake: 3, act: 'burns' }], [15, 'Ki23-44/2'], [6, 'Ki46-56/2', { free: true }])) },
  /** How he stands for as long as it burns. */
  smoulder: { loop: true, hum: 'breath', steps: round('I1-95/2', 5, { 0: { cue: ['cloth'] }, 16: { cue: ['cloth'] }, 32: { cue: ['cloth'] } }) },
};
/** Every beat of it ends in a drawing that stays until the next beat is called for. */
const stays = (steps: Step[]): Step[] => steps.map((s, i) => steps[i + 1]?.beat === s.beat ? s : { ...s, ticks: 999 });
/** Down and up again. */
export const deep: Record<string, Move> = {
  /** In somebody's fist, off the ground. */
  seized: { loop: true, steps: [{ pic: 'T16', ticks: 9, cue: ['hurt'] }, { pic: 'T13', ticks: 9 }] },
  /** The floor has him by the feet. It has him on his knees, he reaches for whatever is there, it throws him on his face, and the sword stays where it falls. How deep he is decides which beat it is (smith.ts), and the last thing of him to be seen is his hand. */
  sink: {
    loop: true, steps: safe(stays(beats([25, 'Si9-13', { cue: ['ghands'] }], [64, 'Si14-29', { cue: ['ggrab'], shake: 4 }], [28, 'Si30-36', { cue: ['gdrag'] }], [85, 'Si37-53', { cue: ['ggrab'], shake: 3 }],
      [54, 'Si54-57 Sm58-70', { cue: ['gdrag'] }], [81, 'Sm71-97', { cue: ['cloth'] }]))),
  },
  /** Only the sword is still there. */
  gone: { loop: true, steps: [{ pic: 'Sw1', ticks: 999, cue: ['sworddrop'], safe: true }] },
  under: { loop: true, steps: [{ pic: 'Sw1', ticks: 999, cue: ['cloth'], safe: true, gone: true }] },
  /** Through the floor, as high as he can jump, and down again with the point first. */
  burst: { steps: safe(beats([16, 'J16-24', { cue: ['eburst'], shake: 14 }], [16, 'A1-13/2 P11-19', { cue: ['cloth'] }], [24, 'A35-37 A41-57/2', { cue: ['ground'], shake: 9 }], [26, 'A59-71/2'], [40, 'A74-97/2', { cue: ['step'], free: true }])) },
};
/** Which deed a move belongs to. Sevrin counts deeds, not blows: a whole string is one of them. */
export const DEED: Record<string, string> = {
  cut1: 'string', cut2: 'string', cut3: 'string', cut4: 'string', slam: 'string', quick1: 'string', quick2: 'string', quick3: 'string', quick4: 'string',
  dash: 'roll', stab: 'roll', dive: 'air', plunge: 'air', crash: 'air', skim: 'air', toss: 'chain', reach: 'chain', reel: 'chain', ride: 'chain', touch: 'chain', knell: 'bell',
  throw1: 'string', throw2: 'string', throw3: 'string', recall: 'string', graze: 'roll', flit: 'roll', hail: 'air', haul1: 'string', haul2: 'string', haul3: 'string', yank: 'roll', heave: 'air',
};
/** The moves that begin a new one. */
export const BEGINS = new Set(['cut1', 'quick1', 'dash', 'stab', 'dive', 'skim', 'toss', 'knell', 'throw1', 'graze', 'flit', 'hail', 'haul1', 'yank', 'heave']);
