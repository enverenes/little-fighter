// What he has won, beat by beat: the short blade in his left hand, the sword that burns, how he goes down and comes back up, and the lightning.
// The rules for the first two are in world.ts, for the way down in smith.ts, for the lightning in flash.ts.
import { BREATHES, beats, safe } from './cels';
import type { Hit, Move, Step } from './moves';

const CUT: Hit = { dmg: 8, from: -6, to: 44, depth: 16, push: 1.1, stop: 4, shake: 1 }, NEEDLE: Hit = { ...CUT, to: 76 }, CRESCENT: Hit = { ...CUT, dmg: 18, from: -72, to: 64, push: 4.4, stop: 6, shake: 3 };
/** The arm goes back, the blade passes, and from there on he may do whatever he likes. */
const quick = (back: string, goes: string, cuts: string, through: string, rests: string, hit: Hit, move: number): Move => ({ steps: beats([1, back], [3, goes, { cue: ['qcut'] }], [3, cuts, { move, hit }], [6, through, { move: 2, hit }], [9, rests, { free: true }]) });

/** The blade he beat out of his own shackle. Short and very fast, and it never leaves the left hand, so everything else he does stays the same. */
export const shard: Record<string, Move> = {
  /** Down in front of him, up again, straight ahead. */
  quick1: quick('Sa6', 'Sa10 Sa15-16', 'Sa17', 'Sa18-19', 'Sa20-25', CUT, 6), quick2: quick('Sa25', 'Sa26-27', 'Sa28', 'Sa29-30', 'Sa31-36', CUT, 6), quick3: quick('Sa40', 'Sa43 Sa45-46', 'Sa47', 'Sa48-49', 'Sa50-56/2', NEEDLE, 9),
  /** Once around himself, on one leg, and down with it: a ring as high as he is. */
  quick4: { steps: beats([2, 'Sa57 Sa59', { cue: ['effort'] }], [3, 'Sa61 Sa65-66', { cue: ['qcut'], move: 5 }], [3, 'Sa67', { move: 7, hit: CRESCENT }], [7, 'Sa68-70', { hit: CRESCENT }], [12, 'Sa72-83/2', { free: true, cue: ['cloth'] }]) },
  /** He takes it up, and he takes the long one up. */
  wieldshard: { steps: beats([10, 'Sa76-83', { free: true, light: 'none', cue: ['cloth'] }]) }, wieldsword: { steps: beats([11, 'L20 L26-35', { free: true, light: 'none', cue: ['cloth'] }]) },
  /** In the air, without coming down for it. */
  skim: { steps: beats([3, 'Sb14 Sb18 Sb21', { cue: ['qcut'] }], [5, 'Sb22-26', { hit: { ...CUT, dmg: 8, from: -46, to: 48, depth: 19, up: 70, stop: 4, shake: 2 } }], [6, 'Sb27-33/2']) },
  /** Out of a roll, up from the ground: whatever is small goes up with it. */
  stab: { steps: beats([3, 'Sb51-53', { cue: ['qstab'], move: 5 }], [3, 'Sb54', { move: 16 }], [5, 'Sb56-58', { move: 8, cue: ['effort'], hit: { dmg: 16, from: -12, to: 52, depth: 19, push: 2.4, lift: 5, up: 66, stop: 7, shake: 4 } }], [13, 'Sb60-78/3', { free: true, cue: ['cloth'] }]) },
};

export const ember: Record<string, Move> = {
  /** His bare hand goes along the blade, and it catches fire under it. */
  kindle: { steps: safe(beats([6, 'Ki6-14/2', { cue: ['cloth'] }], [6, 'Ki17-22', { cue: ['eglow'], shake: 3, act: 'burns' }], [15, 'Ki23-44/2'], [6, 'Ki46-56/2', { free: true }])) },
  /** How he stands for as long as it burns. */
  smoulder: { loop: true, hum: 'breath', steps: [...BREATHES] },
};
/** He leans into it, and then he isn't there. */
const goes = safe(beats([2, 'D30', { light: 'none' }], [3, 'D30', { gone: true, act: 'appears' }]));
/** There he is again. Until the thunder nothing can touch him, and from its second beat on he may already be gone again. */
const comes = (first: string, slides: string, move: number, rests: string, light?: 'none'): Step[] => [...safe(beats([2, first, { cue: ['fskid'], light: 'none' }], [9, slides, { move, light }])), ...beats([12, rests, { free: true, cue: ['cloth'] }]).map(s => ({ ...s, beat: 2 }))].map(s => ({ ...s, beat: s.beat! + 2 }));
/** Three in a row, and no two of them end alike: the blade far ahead of him, after an arc that nobody has seen, and at last with his boots in the stones, the sword behind him. Out of the air he comes down on one hand. */
export const flit: Record<string, Move> = {
  flit: { steps: [...goes, ...comes('D75-76', 'D77-85', 15, 'D86-91')] }, flit2: { steps: [...goes, ...comes('Rc21-22', 'Rc23-39/2', 11, 'Rc41-61/4', 'none')] }, flit3: { steps: [...goes, ...comes('B12', 'B13-29/2', 18, 'B31-43/2')] },
  flitdown: { steps: [...goes, ...comes('J57', 'J58-66', 0, 'J68-78/2')] },
  /** From one end of the air to the other. */
  flitover: { steps: [...goes, ...safe(beats([2, 'D54-55', { light: 'none' }], [8, 'D56-63', { move: 8, light: 'none' }], [6, 'D64-69', { light: 'none', cue: ['cloth'] }])).map(s => ({ ...s, beat: s.beat! + 2 }))] },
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
  cut1: 'string', cut2: 'string', cut3: 'string', cut4: 'string', cut0: 'string', cut5: 'string', cut7: 'string', cut8: 'string', cut9: 'string', dive2: 'air', haul4: 'string', haul5: 'string', haul6: 'string', cut6: 'string', slam: 'string', quick1: 'string', quick2: 'string', quick3: 'string', quick4: 'string',
  dash: 'roll', stab: 'roll', dive: 'air', plunge: 'air', crash: 'air', skim: 'air', air1: 'air', air2: 'air', air3: 'air', air4: 'air', va: 'air', vb: 'air', vc: 'air', vd: 'air', ve: 'air', vf: 'air', airup: 'air', toss: 'chain', reach: 'chain', reel: 'chain', ride: 'chain', touch: 'chain', knell: 'bell',
  throw1: 'string', throw2: 'string', throw3: 'string', recall: 'string', graze: 'roll', flit: 'roll', flit2: 'roll', flit3: 'roll', flitdown: 'air', flitover: 'air', hail: 'air', haul1: 'string', haul2: 'string', haul3: 'string', haulup: 'string', yank: 'roll', heave: 'air',
};
/** The moves that begin a new one. */
export const BEGINS = new Set(['cut0', 'cut1', 'cut6', 'quick1', 'dash', 'stab', 'dive', 'skim', 'air1', 'air2', 'air3', 'air4', 'va', 'vb', 'vc', 'vd', 've', 'vf', 'airup', 'toss', 'knell', 'throw1', 'graze', 'flit', 'flitdown', 'hail', 'haul1', 'haul6', 'haulup', 'yank', 'heave']);
