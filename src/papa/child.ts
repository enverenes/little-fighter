// The moves of the last one. Of what stands behind the street only the hand comes up to him, so the hand is who he fights.
// What stands there, and what it does with its hand, is in waif.ts. Below: what he does when he no longer wants to fight.
import { beats, round, safe, swings } from './cels';
import type { Hit, Move } from './moves';

const GRASP: Hit = { dmg: 12, from: -30, to: 34, depth: 16, push: 3, lift: 4.4, stop: 9, shake: 8, breaks: true };
const PALM: Hit = { dmg: 12, from: -34, to: 58, depth: 21, push: 5, lift: 3.4, stop: 10, shake: 10, breaks: true };
const FIST: Hit = { dmg: 11, from: -38, to: 40, depth: 20, push: 5, lift: 3.4, stop: 9, shake: 9, breaks: true };
const RAKE: Hit = { dmg: 11, from: -44, to: 56, depth: 60, up: 13, push: 6, lift: 3, stop: 7, shake: 6, breaks: true };
/** What a stick can do, if it is held by somebody as big as that. A blade in its way is enough. */
const PLAY: Hit = { dmg: 6, from: -24, to: 60, depth: 20, push: 3, stop: 5, shake: 3 };

export const child: Record<string, Move> = {
  /** Somewhere under the mirror. Only a shadow shows where. */
  idle: { loop: true, steps: [{ pic: 'gh0', ticks: 90, cue: ['odrip'], safe: true, gone: true }] },
  /** Straight up from below, closed around whatever is there. */
  snatch: { steps: [{ pic: 'gh0', ticks: 4, cue: ['orise'], hit: GRASP, shake: 5 }, { pic: 'gh1', ticks: 6, hit: GRASP }, { pic: 'gh9', ticks: 34, cue: ['oclaw'] }, { pic: 'gh1', ticks: 12 }, { pic: 'gh0', ticks: 9, cue: ['osink'] }] },
  /** Up, open, and flat down. The bell's fist and the smith's three blows begin with the same pictures. */
  slap: { steps: [{ pic: 'gh0', ticks: 6, cue: ['orise'], safe: true }, { pic: 'gh1', ticks: 5, safe: true }, { pic: 'gh2', ticks: 17, cue: ['odrip'] }, { pic: 'gh3', ticks: 8, cue: ['oclaw'] }, { pic: 'gh4', ticks: 4, cue: ['oslam'], shake: 9, hit: PALM }, { pic: 'gh5', ticks: 9 }, { pic: 'gh7', ticks: 9, cue: ['oclaw'] }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** The last one of them stays where it fell. */
  press: { steps: [{ pic: 'gh0', ticks: 6, cue: ['orise'], safe: true }, { pic: 'gh1', ticks: 5, safe: true }, { pic: 'gh2', ticks: 24, cue: ['odrip'] }, { pic: 'gh3', ticks: 8, cue: ['oclaw'] }, { pic: 'gh4', ticks: 4, cue: ['oslam'], shake: 10, hit: PALM }, { pic: 'gh5', ticks: 12 }, { pic: 'gh6', ticks: 84, cue: ['odrip'] }, { pic: 'gh7', ticks: 16, cue: ['oclaw'] }, { pic: 'gh0', ticks: 9, cue: ['osink'] }] },
  /** On the second picture of the fist the water rings like the bell. */
  knock: { steps: [{ pic: 'gh1', ticks: 7, cue: ['orise'] }, { pic: 'gh9', ticks: 21, cue: ['odrip'] }, { pic: 'gh5', ticks: 5, cue: ['oslam'], shake: 9, hit: FIST }, { pic: 'gh6', ticks: 13, cue: ['odrip'] }] },
  /** Along the whole street. Whoever jumps lets it pass below him. */
  rake: { loop: true, steps: [{ pic: 'gh8', ticks: 10, cue: ['osweep'], hit: RAKE }, { pic: 'gh8', ticks: 90, hit: RAKE }] },
  drag: { steps: [{ pic: 'gh6', ticks: 74, cue: ['odrip'] }, { pic: 'gh7', ticks: 14, cue: ['oclaw'] }, { pic: 'gh0', ticks: 9, cue: ['osink'] }] },
  /** Held up to the sky, and the sky answers. */
  call: { steps: [{ pic: 'gh0', ticks: 6, cue: ['orise'], safe: true }, { pic: 'gh1', ticks: 6 }, { pic: 'gh2', ticks: 168, cue: ['odrip'] }, { pic: 'gh1', ticks: 10, cue: ['oclaw'] }, { pic: 'gh0', ticks: 9, cue: ['osink'] }] },
  hurt: { steps: [{ pic: 'gh10', ticks: 14, cue: ['ohurt'], shake: 4 }, { pic: 'gh10', ticks: 12, cue: ['odrip'] }, { pic: 'gh6', ticks: 62, cue: ['oslam'] }, { pic: 'gh7', ticks: 12, cue: ['oclaw'] }, { pic: 'gh0', ticks: 9, cue: ['osink'] }] },
  /* when the two in the water play their old game (once.ts) */
  /** Her little stick comes down. Up here it looks like this. */
  again: { steps: [{ pic: 'gh0', ticks: 3, cue: ['odrip'], safe: true }, { pic: 'gh2', ticks: 6, safe: true }, { pic: 'gh3', ticks: 5, cue: ['oclaw'] }, { pic: 'gh4', ticks: 5, cue: ['nslap'], shake: 3, hit: PLAY }, { pic: 'gh5', ticks: 12 }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** She hops. */
  hop: { steps: [{ pic: 'gh0', ticks: 6, cue: ['odrip'], safe: true }, { pic: 'gh1', ticks: 8 }, { pic: 'gh9', ticks: 14, cue: ['oclaw'] }, { pic: 'gh1', ticks: 6 }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** He holds his before him, and so does she. */
  ward: { loop: true, steps: [{ pic: 'gh1', ticks: 7, cue: ['odrip'], safe: true }, { pic: 'gh2', ticks: 400, cue: ['oclaw'], safe: true }] },
  dip: { steps: [{ pic: 'gh1', ticks: 6, safe: true }, { pic: 'gh0', ticks: 8, cue: ['osink'], safe: true }] },
  /* when it is over him and can't come down */
  /** It wants to come down on him, and can't. */
  tremble: { loop: true, steps: [{ pic: 'gh2', ticks: 26, cue: ['odrip'], safe: true }, { pic: 'gh3', ticks: 7, safe: true }, { pic: 'gh2', ticks: 19, safe: true }, { pic: 'gh3', ticks: 5, safe: true }] },
  stay: { loop: true, steps: safe([{ pic: 'gh3', ticks: 90, cue: ['odrip'] }]) },
  /** Open, on the water, for him to take. */
  offer: { loop: true, steps: safe([{ pic: 'gh3', ticks: 20, cue: ['odrip'] }, { pic: 'gh11', ticks: 900, cue: ['oclaw'] }]) },
  /** She pulls it back to herself. */
  leave: { steps: safe([{ pic: 'gh10', ticks: 30, cue: ['ohurt'] }, { pic: 'gh1', ticks: 14 }, { pic: 'gh0', ticks: 12, cue: ['osink'] }]) },
};

/** Without the sword. */
export const father: Record<string, Move> = {
  /** The point of the blade sinks to the ground before him. */
  lower: { loop: true, hum: 'breath', steps: [0, 1].flatMap(k => round('Ki73-96', 5, k ? {} : { 0: { cue: ['cloth'] } })).map(s => ({ ...s, free: true })) },
  /** The last time: it only hangs from his hand. */
  lays: swings('Y15-23/2', 12, 'cloth', { hum: 'breath' }, { free: true }),
  /** His hand opens. It lies on the water for a moment, and then the water closes over it. */
  yield: { steps: safe(beats([26, 'Y23-25/2', { cue: ['cloth'] }], [15, 'Y27-29/2 Yw1', { cue: ['swordlost'] }], [16, 'Yw2-5'], [44, 'Ba1-6'])) },
  bare: swings('Ba51-65', 5, 'cloth', { hum: 'breath' }, { safe: true }),
  /** To her, through the water, and through everything she throws at him. */
  wade: { loop: true, steps: round('Ba19-38', 3, { 0: { cue: ['wade'] }, 10: { cue: ['wade'] } }) },
  struck: { steps: safe(beats([24, 'St10-24', { cue: ['hurt', 'wade'] }], [18, 'St25-31'], [8, 'St32-36', { cue: ['cloth'] }])) },
  /** His arms before his face, and not one step back. */
  endure: swings('St31-39', 7, 'cloth'),
  /** He holds out his hand. */
  palm: { loop: true, steps: safe(beats([30, 'Ba67-81', { cue: ['cloth'] }], [900, 'Ba82-97'])) },
};
