// What his arms only do once he has sworn to it (sworn.ts), told with drawings they have already. When he does which of them is in given.ts.
import { beats } from './cels';
import type { Hit, Move } from './moves';

const ALL: Hit = { dmg: 13, from: -66, to: 66, depth: 26, push: 1.6, stop: 5, shake: 3 }, OUT: Hit = { ...ALL, dmg: 24, push: 5.2, lift: 2.6, stop: 9, shake: 6, breaks: true };
const LAST: Hit = { dmg: 36, from: -8, to: 74, depth: 22, push: 5.6, lift: 3.4, stop: 12, shake: 9, breaks: true };
const AWAY: Hit = { dmg: 14, from: -20, to: 66, depth: 22, push: 3.4, stop: 6, shake: 3 }, LANCE: Hit = { dmg: 28, from: -4, to: 86, depth: 18, push: 5, stop: 9, shake: 5, breaks: true }, RING: Hit = { dmg: 9, from: -44, to: 58, depth: 20, up: 62, push: 1.2, stop: 4, shake: 2 };
const WHEEL: Hit = { dmg: 13, from: -82, to: 74, depth: 28, push: 3, stop: 5, shake: 4, breaks: true }, QUAKE: Hit = { dmg: 34, from: -4, to: 78, depth: 24, push: 6, lift: 4, stop: 14, shake: 13, breaks: true }, GONE: Hit = { dmg: 17, from: -82, to: 76, depth: 28, push: 8, lift: 4, stop: 7, shake: 6, breaks: true };

export const taught: Record<string, Move> = {
  /** Ending whoever kneels before him (lastblow.ts): the long blade goes in, stays there for a breath, and comes out at the top. */
  ends1: { steps: beats([3, 'D24-28/2', { cue: ['effort'], safe: true }], [2, 'D29-30', { cue: ['thrust'], safe: true }], [2, 'D72', { safe: true, act: 'cuts' }], [15, 'D73-86', { safe: true }], [4, 'C13', { safe: true, act: 'tears', cue: ['heavy'] }], [5, 'C14-15', { safe: true }], [8, 'C16-17', { safe: true }], [10, 'Xd13-16', { free: true, cue: ['cloth'] }]) },
  /** With the short blade it is sooner over. */
  ends2: { steps: beats([3, 'Sa40 Sa43', { cue: ['effort'], safe: true }], [2, 'Sa45', { safe: true, act: 'cuts', cue: ['qcut'] }], [9, 'Sa46-50', { safe: true }], [2, 'Sb54', { safe: true, act: 'tears', cue: ['qcut'] }], [6, 'Sb56-58', { safe: true }], [12, 'Sb60 Sb63 Sb66 Sb69', { free: true, cue: ['cloth'] }]) },
  /** And the anchor comes down on him. */
  ends3: { steps: beats([9, 'Aa49-56 Aa58', { safe: true, cue: ['aswing', 'effort'] }], [4, 'Aa60-62', { safe: true }], [3, 'Aa63', { safe: true, act: 'tears', cue: ['ground'] }], [4, 'Aa64-65', { safe: true }], [16, 'Aa66-78/2', { safe: true }], [14, 'Aa79-92', { free: true, cue: ['adrag'] }]) },
  /** LUNGE: out of the run, the blade far ahead of him. */
  cut0: { steps: beats([3, 'D24-28/2', { cue: ['effort'], move: 14 }], [2, 'D29', { cue: ['thrust'], move: 16 }], [2, 'D30', { move: 34 }], [3, 'D72', { move: 26, hit: LANCE }], [6, 'D73-77', { move: 18, hit: LANCE }], [9, 'D78-86', { move: 6, cue: ['skid'] }], [5, 'D87-91', { free: true }], [6, 'D92-97', { free: true, cue: ['cloth'] }]) },
  /** PARTING: he goes back from them, and turns once with the blade while he goes. */
  cut7: { steps: beats([2, 'C44-45', { move: -8 }], [4, 'C47-49', { move: -26, cue: ['round'] }], [2, 'C51-52', { move: -18, hit: AWAY }], [4, 'C53-56', { move: -26, hit: AWAY }], [4, 'C57-58 C66-67', { move: -8, cue: ['skid'] }], [1, 'C68'], [3, 'C69-71', { free: true }], [5, 'C72-76', { free: true, cue: ['cloth'] }], [6, 'C77-82', { free: true }]) },
  /** ROUND: the fourth one goes all the way round, and once more, and the second time it throws them off. */
  cut8: { steps: beats([3, 'C44-45', { move: 1, cue: ['effort'] }], [4, 'C47-49', { move: 5, cue: ['round'] }], [2, 'C51-52', { move: 6, hit: ALL }], [4, 'C53-56', { move: 6, hit: ALL }], [2, 'C57-58', { move: 3 }], [4, 'C47-49', { move: 5, cue: ['round', 'effort'] }], [2, 'C51-52', { move: 6, hit: OUT }], [4, 'C53-56', { move: 8, hit: OUT }], [5, 'C57-58 C66-67', { move: 5 }], [1, 'C68', { cue: ['step'] }], [6, 'C69-71'], [5, 'C72-76', { free: true, cue: ['cloth'] }], [6, 'C77-82', { free: true }]) },
  /** FIFTH: his front boot comes down, he turns his back on them, and it comes over in one great arc. */
  cut9: { steps: beats([5, 'Rc3-7/2', { move: 12, cue: ['runstep'] }], [2, 'Rc10-11', { move: 6, cue: ['land', 'heavy'] }], [4, 'Rc13 Rc15 Rc18', { move: 10, cue: ['effort'] }], [2, 'Rc19-20', { move: 12 }], [2, 'Rc21-22', { move: 8, hit: LAST, cue: ['ground'], shake: 8 }], [5, 'Rc23-26', { move: 10, hit: LAST }], [8, 'Rc27-31/2 Rc34-40/3', { move: 6, cue: ['skid'] }], [5, 'Rc43-46', { free: true, cue: ['cloth'] }], [10, 'Rc48-56/2', { free: true }]) },
  /** TWICE: the blade doesn't stop under him. He goes round after it with all of his body, his back to them and his cloak around him, and only then he comes down. */
  dive2: { steps: beats([4, 'Vg1-4', { cue: ['effort'] }], [1, 'Vg5', { cue: ['round'] }], [11, 'Vg6-15', { hit: RING }], [2, 'Vg16-17', { cue: ['cloth'] }], [3, 'A14 A18 A20'], [2, 'A22 A25'], [3, 'P11-13'], [3, 'P14-16'], [3, 'P17-19', { cue: ['heavy'] }]) },
  /** TREMOR: up over his head and down with everything he is: whoever stands on the same stones loses his footing. */
  haul4: { steps: beats([6, 'Aa46-48', { cue: ['effort'] }], [14, 'Aa49-56 Aa58', { cue: ['aswing'] }], [5, 'Aa60-62', { move: 8 }], [7, 'Aa63-65', { move: 8, cue: ['asmash', 'ground'], hit: QUAKE, shake: 12 }], [16, 'Aa66-78/2'], [18, 'Aa79-92', { free: true, cue: ['adrag'] }]) },
  /** MILL: it goes on, and he goes on with it, for as long as he holds it. */
  haul5: { steps: beats([6, 'Aa32-36', { move: 9, cue: ['aspin'], hit: WHEEL }], [6, 'Aa37-41', { move: 8, hit: WHEEL }], [6, 'Aa42-46'], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /** SWEEP: he doesn't stop for anybody. It goes round him twice while he runs on, and whoever is still there after the first time flies. */
  haul7: { steps: beats([4, 'Aa14-21/2', { move: 14, cue: ['runstep', 'effort'] }], [4, 'Aa22 Aa24-26', { move: 18, cue: ['aswing'] }], [4, 'Aa27-28', { move: 20, hit: WHEEL, cue: ['step'] }], [5, 'Aa28-31', { move: 16 }], [6, 'Aa32-36', { move: 26, hit: GONE, cue: ['aspin', 'runstep'] }], [6, 'Aa37-41', { move: 22, hit: GONE }], [6, 'Aa42-46', { move: 10, cue: ['skid'] }], [14, 'Aa80-92/2', { free: true, cue: ['adrag'] }]) },
  /* What he calls for (lent.ts). Nobody strikes out of these: the blow is the sea's. */
  /** His bare hand opens, and it leaves him. */
  lent1: { steps: beats([4, 'Ch6-10/2', { cue: ['cloth'] }], [6, 'Ch12-19/2'], [3, 'Ch20-22', { act: 'lends' }], [6, 'Ch23-25'], [9, 'Ch26-38/3', { free: true, cue: ['cloth'] }]) },
  /** He draws it together at the point of his blade, over his head, and throws it. */
  lent2: { steps: beats([4, 'H5-9/2', { cue: ['cloth'] }], [14, 'H11-17', { cue: ['effort'] }], [6, 'C29-34', { cue: ['heavy'] }], [13, 'C35-41', { shake: 3, act: 'lends' }], [7, 'C42-45'], [16, 'L2-12/2', { free: true, cue: ['cloth'] }]) },
  /** He bends down and waits, and there is a light behind him. When it bites he is the one who roars. */
  lent3: { steps: [...beats([10, 'Ho6-15/2', { cue: ['cloth'] }]), ...beats([12, 'Ho16-24/2', { act: 'lends', safe: true }], [21, 'Ho24-20/2 Ho22-24/2', { safe: true }], [3, 'Ho27-28', { safe: true, cue: ['burst'] }], [15, 'Ho29-41/2', { safe: true }], [10, 'Ho43-53/2', { free: true }], [8, 'Ho79-88/2', { free: true, cue: ['cloth'] }]).map(s => ({ ...s, beat: s.beat! + 1 }))] },
};
