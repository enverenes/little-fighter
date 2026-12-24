// The moves of what lives under the raft: a mouth, a tail, and a lantern that looks like a window somebody has left lit.
// How it thinks is in maw.ts, what it breaks in raft.ts, and what it all looks like in boards.ts.
import type { Hit, Move, Step } from './moves';

/** Over the end of the raft. Whoever stands there no longer stands there. */
const BITE: Hit = { dmg: 19, from: -20, to: 92, depth: 34, push: 6, lift: 3.2, stop: 8, shake: 9, breaks: true };
/** After he has let himself be drawn in. */
const GULP: Hit = { ...BITE, dmg: 24, to: 98, lift: 3.8 };
/** Its chin, on the planks. */
const CHIN: Hit = { dmg: 18, from: -74, to: 74, depth: 20, push: 4.4, lift: 3.4, stop: 9, shake: 11, breaks: true };
/** From underneath, and the sea comes through between the planks. */
const HEAVE: Hit = { dmg: 14, from: -56, to: 56, depth: 60, up: 12, push: 2.2, lift: 6.4, stop: 3, shake: 8, breaks: true };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true })), below = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true, gone: true }));

export const angler: Record<string, Move> = {
  /** Down there. All one sees is the water moving over it. */
  idle: { loop: true, steps: below([{ pic: 'xd0', ticks: 90, cue: ['gurgle'] }]) },
  /** At one end of the raft. */
  rise: { steps: safe([{ pic: 'xd0', ticks: 26, cue: ['emerge'] }]) },
  bite: { steps: [{ pic: 'xd1', ticks: 14, cue: ['mawopen'] }, { pic: 'xd2', ticks: 32, cue: ['creak'] }, { pic: 'xd3', ticks: 5, move: 62, cue: ['mawsnap'], shake: 9, hit: BITE }, { pic: 'xd3', ticks: 9 }] },
  /** Its teeth are in the wood, and it doesn't let go. */
  stuck: { steps: [{ pic: 'xd3', ticks: 44, cue: ['creak'] }, { pic: 'xd3', ticks: 40, cue: ['plank'], shake: 2 }, { pic: 'xd3', ticks: 40, cue: ['plank'], shake: 3 }] },
  /** It takes with it what it has in its mouth. */
  tear: { steps: safe([{ pic: 'xd3', ticks: 12, move: -8, cue: ['mawtear'], shake: 13 }, { pic: 'xd3', ticks: 46, move: -84, cue: ['plank'], shake: 6 }]) },
  sink: { steps: safe([{ pic: 'xd0', ticks: 30, cue: ['osink'] }]) },
  /** It breathes in, and everything goes along. */
  suck: { steps: [{ pic: 'xd1', ticks: 16, cue: ['mawopen'] }, { pic: 'xd2', ticks: 104, cue: ['tsuck'] }, { pic: 'xd3', ticks: 6, move: 26, cue: ['mawsnap'], shake: 8, hit: GULP }, { pic: 'xd3', ticks: 26 }] },
  /** Behind the raft, as high as a house. */
  loom: { steps: safe([{ pic: 'xd4', ticks: 40, cue: ['emerge'], shake: 5 }]) },
  glare: { loop: true, steps: safe([{ pic: 'xd4', ticks: 120, cue: ['mawopen'] }]) },
  over: { steps: [{ pic: 'xd4', ticks: 32, cue: ['mawopen'] }, { pic: 'xd4b', ticks: 5, cue: ['mawsnap'], shake: 12, hit: CHIN }, { pic: 'xd5b', ticks: 10 }] },
  /** There it lies for a moment, and is too heavy for itself. */
  crash: { steps: [{ pic: 'xd5b', ticks: 46, cue: ['creak'] }, { pic: 'xd5b', ticks: 46, cue: ['creak'] }] },
  back: { steps: safe([{ pic: 'xd5', ticks: 32, cue: ['osink'] }]) },
  /** Struck from there. */
  recoil: { steps: safe([{ pic: 'xd4b', ticks: 22, cue: ['mawhurt'], shake: 6 }]) },
  /** The other end of it. */
  tail: { steps: [{ pic: 'xd9', ticks: 42, cue: ['emerge'] }, { pic: 'xd10', ticks: 10, cue: ['mawslap'], shake: 10 }, { pic: 'xd10', ticks: 20 }] },
  heave: { steps: [...below([{ pic: 'xd0', ticks: 52, cue: ['gurgle'] }, { pic: 'xd0', ticks: 26, cue: ['plank'], shake: 3 }]), { pic: 'xd0', ticks: 6, gone: true, safe: true, cue: ['spurt'], shake: 9, hit: HEAVE }, ...below([{ pic: 'xd0', ticks: 24 }])] },
  /** Nothing but a light, low over the water, and whoever is alone in the dark goes to it. */
  lure: { steps: [{ pic: 'xd8', ticks: 26, cue: ['nglow'], safe: true }, { pic: 'xd8', ticks: 104 }] },
  /** And under the light there is the rest of it. */
  burst: { steps: [{ pic: 'xd2', ticks: 22, cue: ['mawopen'], shake: 4 }, { pic: 'xd3', ticks: 5, move: 62, cue: ['mawsnap'], shake: 10, hit: BITE }, { pic: 'xd3', ticks: 9 }] },
  /** The blow against the lantern has put it out, and with it everything behind it. */
  gasp: { steps: [{ pic: 'xd7', ticks: 14, cue: ['mawhurt'], shake: 5 }, { pic: 'xd6', ticks: 56, cue: ['mawsigh'] }, { pic: 'xd6', ticks: 56 }, { pic: 'xd6', ticks: 50, cue: ['gurgle'] }] },
  hurt: { steps: safe([{ pic: 'xd7', ticks: 40, cue: ['mawhurt'], shake: 6 }]) },
  /* the end */
  slain: { steps: safe([{ pic: 'xd7', ticks: 54, cue: ['mawcry'], shake: 10 }, { pic: 'xd6', ticks: 70, cue: ['mawsigh'] }]) },
  felled: { steps: safe([{ pic: 'xd4b', ticks: 54, cue: ['mawcry'], shake: 10 }, { pic: 'xd5b', ticks: 66, cue: ['mawsigh'] }]) },
  /** It comes up once more, and doesn't know it. */
  belly: { steps: safe([{ pic: 'xd11', ticks: 60, cue: ['emerge'] }, { pic: 'xd11', ticks: 150, cue: ['gurgle'] }, { pic: 'xd11', ticks: 90, cue: ['osink'] }]) },
};
/** Where its lantern hangs on every picture, seen from where it stands, looking to the right. In units. */
export const GLOWS: Record<string, readonly [x: number, y: number]> = { xd0: [84, 138], xd1: [85, 144], xd2: [78, 156], xd3: [88, 124], xd4: [-2, 147], xd5: [5, 141], xd7: [78, 162], xd8: [49, 92], xd4b: [-2, 135], xd5b: [5, 129] };
/** From the front: it stands behind the raft, or lies on it with its chin. */
export const facing = (move: string) => /^(loom|glare|over|crash|back|recoil|felled)$/.test(move);
