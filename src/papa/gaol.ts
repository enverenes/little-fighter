// The moves of the prison: the jailer with a shackle on a chain, and the wretch who has forgotten how to stand.
// How they think is in cells.ts, how a move is described in moves.ts.
import { lift, melt, run } from './drowned';
import type { Hit, Move } from './moves';

/** The shackle closes around whoever it meets and brings him along. */
const LASH: Hit = { dmg: 12, from: 16, to: 112, depth: 10, up: 24, push: 0, pull: 8.6, stop: 7, shake: 3 };
export const jailer: Record<string, Move> = {
  rise: { steps: lift('jb', 0, 2, 15, 'jkeys') },
  walk: { loop: true, stride: 44, rest: [4, 10], steps: run('jw', 0, 11, 4, { 0: { cue: ['jstep'] }, 6: { cue: ['jstep'] } }) },
  stand: { loop: true, steps: run('js', 0, 3, 16, { 0: { cue: ['jkeys'] } }) },
  lash: { steps: [{ pic: 'ja6', ticks: 18, cue: ['jcoil'] }, { pic: 'ja7', ticks: 13, move: 4 }, { pic: 'ja8', ticks: 6, move: 5, cue: ['jlash'], hit: LASH }, { pic: 'ja8', ticks: 13 }, { pic: 'ja9', ticks: 17, cue: ['jstep'] }] },
  /** He lifts his keys, and behind him two doors open. A blow in time keeps them shut (cells.ts). */
  call: { steps: [{ pic: 'ja10', ticks: 34, cue: ['jkeys'] }, { pic: 'ja11', ticks: 40, cue: ['jdoor'], shake: 2 }, { pic: 'ja9', ticks: 10, cue: ['jstep'] }] },
  hurt: { steps: [{ pic: 'jb3', ticks: 9, cue: ['jhurt'], move: -6 }, { pic: 'jb4', ticks: 11, move: -3 }] },
  thrown: { loop: true, steps: [{ pic: 'jb5', ticks: 99, cue: ['jhurt'] }] },
  floor: { steps: [{ pic: 'jb6', ticks: 25, cue: ['body', 'gchain'], safe: true }, { pic: 'jb7', ticks: 14, cue: ['jstep'], safe: true }, { pic: 'jb2', ticks: 8 }] },
  dying: { steps: [{ pic: 'jb3', ticks: 7, cue: ['jhurt'], safe: true }, ...melt('jb', 8, 'jdie', 16)] },
};

export const wretch: Record<string, Move> = {
  rise: { steps: lift('tb', 0, 2, 14, 'tmoan') },
  walk: { loop: true, stride: 46, rest: [2, 5], steps: run('ta', 0, 5, 9, { 0: { cue: ['tcrawl'] }, 3: { cue: ['tcrawl'] } }) },
  stand: { loop: true, steps: [{ pic: 'ta5', ticks: 34, cue: ['tcrawl'] }, { pic: 'ta4', ticks: 30 }] },
  /** It rears up on its hands, then throws itself at his legs. */
  lunge: { steps: [{ pic: 'ta6', ticks: 24, cue: ['tmoan'] }, { pic: 'ta7', ticks: 9, move: 17, cue: ['tcrawl'] }, { pic: 'ta7', ticks: 18 }, { pic: 'ta6', ticks: 8, cue: ['tcrawl'] }] },
  /** Both arms around his leg. */
  cling: { loop: true, steps: [{ pic: 'ta8', ticks: 17, cue: ['tgrab'] }, { pic: 'ta9', ticks: 15 }, { pic: 'ta8', ticks: 17, cue: ['cloth'] }, { pic: 'ta9', ticks: 15 }] },
  flung: { loop: true, steps: [{ pic: 'ta10', ticks: 99, cue: ['thurt'] }] },
  hurt: { steps: [{ pic: 'ta11', ticks: 13, cue: ['thurt'], move: -6 }, { pic: 'ta6', ticks: 7 }] },
  thrown: { loop: true, steps: [{ pic: 'tb3', ticks: 99, cue: ['thurt'] }] },
  floor: { steps: [{ pic: 'tb4', ticks: 17, cue: ['body'], safe: true }, { pic: 'tb5', ticks: 14, safe: true }, { pic: 'ta11', ticks: 9, cue: ['tcrawl'] }] },
  dying: { steps: [{ pic: 'ta11', ticks: 6, cue: ['thurt'], safe: true }, ...melt('tb', 6, 'tdie', 15)] },
};
