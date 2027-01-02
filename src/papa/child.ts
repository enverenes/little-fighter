// The moves of the last one. Of what stands behind the street only the hand comes up to him, so the hand is who he fights.
// What stands there, and what it does with its hand, is in waif.ts. Below: what he does when he no longer wants to fight.
import { BREATHES, beats, round, safe, swings } from './cels';
import type { Hit, Move } from './moves';

const GRASP: Hit = { dmg: 12, from: -30, to: 34, depth: 16, push: 3, lift: 4.4, stop: 9, shake: 8, breaks: true };
const PALM: Hit = { dmg: 12, from: -34, to: 58, depth: 21, push: 5, lift: 3.4, stop: 10, shake: 10, breaks: true };
const FIST: Hit = { dmg: 11, from: -38, to: 40, depth: 20, push: 5, lift: 3.4, stop: 9, shake: 9, breaks: true };
const RAKE: Hit = { dmg: 11, from: -44, to: 56, depth: 60, up: 13, push: 6, lift: 3, stop: 7, shake: 6, breaks: true };
/** What a stick can do, if it is held by somebody as big as that. A blade in its way is enough. */
const PLAY: Hit = { dmg: 6, from: -24, to: 60, depth: 20, push: 3, stop: 5, shake: 3 };
/* and when it is his: the first blow she can stop, over the second she can jump, and from the others she has to get away */
const SWAT: Hit = { dmg: 7, from: -34, to: 58, depth: 21, push: 6, stop: 8, shake: 8 };
const SWIPE: Hit = { dmg: 6, from: -46, to: 54, depth: 40, up: 13, push: 9, stop: 7, shake: 6, breaks: true };
const POUND: Hit = { dmg: 10, from: -38, to: 44, depth: 21, push: 5, lift: 4.2, stop: 10, shake: 10, breaks: true };
const CLUTCH: Hit = { dmg: 11, from: -32, to: 36, depth: 17, push: 3, lift: 4.8, stop: 11, shake: 9, breaks: true };
/* and what comes back to him for each of his (keeper.ts): the flat hand he can stop, everything else he has to get away from */
const BACK: Hit = { dmg: 9, from: -36, to: 56, depth: 20, push: 6, lift: 2.6, stop: 9, shake: 9 };
const HAMMER: Hit = { dmg: 13, from: -38, to: 44, depth: 21, push: 5, lift: 4.2, stop: 10, shake: 11, breaks: true };
const TRAIL: Hit = { dmg: 10, from: -46, to: 54, depth: 24, up: 13, push: 7, lift: 3, stop: 7, shake: 6, breaks: true };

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
  /* when it is his own (turned.ts) */
  /** It comes up out of the water in front of him. He holds it up and looks at it. */
  rises: { steps: [{ pic: 'gh0', ticks: 7, cue: ['orise'] }, { pic: 'gh1', ticks: 9, cue: ['oclaw'] }, { pic: 'gh2', ticks: 44, cue: ['odrip'] }, { pic: 'gh3', ticks: 9 }, { pic: 'gh7', ticks: 8, cue: ['oclaw'], free: true }] },
  /** On its fingertips, ready to jump. */
  lies: { loop: true, steps: [{ pic: 'gh7', ticks: 170, cue: ['odrip'], free: true }] },
  /** It pulls itself along over the water, and stretches out again. */
  creeps: { loop: true, stride: 66, steps: [{ pic: 'gh7', ticks: 9, cue: ['wade'], free: true }, { pic: 'gh6', ticks: 9, free: true }] },
  /** It goes under and comes up again the other way round. */
  turns: { steps: [{ pic: 'gh0', ticks: 4, cue: ['odrip'] }, { pic: 'gh0', ticks: 4 }] },
  /** Three blows, one out of the other: flat down, along the water, and with the fist. */
  swats: { steps: [{ pic: 'gh3', ticks: 12, cue: ['oclaw'] }, { pic: 'gh4', ticks: 4, cue: ['oslam'], shake: 7, hit: SWAT }, { pic: 'gh5', ticks: 5 }, { pic: 'gh5', ticks: 5, free: true }, { pic: 'gh6', ticks: 12, cue: ['odrip'], free: true }] },
  swipes: { steps: [{ pic: 'gh8', ticks: 9, cue: ['oclaw'], move: -14 }, { pic: 'gh8', ticks: 13, cue: ['osweep'], move: 112, hit: SWIPE }, { pic: 'gh8', ticks: 5 }, { pic: 'gh6', ticks: 14, cue: ['odrip'], free: true }] },
  pounds: { steps: [{ pic: 'gh1', ticks: 5, cue: ['oclaw'] }, { pic: 'gh9', ticks: 13, cue: ['odrip'] }, { pic: 'gh5', ticks: 5, cue: ['oslam'], shake: 10, hit: POUND }, { pic: 'gh5', ticks: 10 }, { pic: 'gh6', ticks: 16, cue: ['odrip'] }, { pic: 'gh7', ticks: 10, cue: ['oclaw'], free: true }] },
  /** Down, along under her feet, and up again closed around whoever is there. */
  dives: { steps: [{ pic: 'gh0', ticks: 8, cue: ['osink'], safe: true }] },
  under: { loop: true, steps: [{ pic: 'gh0', ticks: 90, cue: ['oshade'], safe: true, gone: true }] },
  grasps: { steps: [{ pic: 'gh0', ticks: 4, cue: ['orise'], hit: CLUTCH, shake: 5 }, { pic: 'gh1', ticks: 6, hit: CLUTCH }, { pic: 'gh9', ticks: 17, cue: ['oclaw'] }, { pic: 'gh1', ticks: 8 }, { pic: 'gh7', ticks: 10, free: true }] },
  /** The palm between him and her. Whoever strikes it at the wrong moment is thrown back. */
  wards: { steps: [{ pic: 'gh3', ticks: 3, cue: ['oclaw'] }, { pic: 'gh2', ticks: 6 }] },
  shields: { loop: true, steps: [{ pic: 'gh2', ticks: 120, cue: ['odrip'], free: true }] },
  lowers: { steps: [{ pic: 'gh3', ticks: 6, cue: ['odrip'], free: true }] },
  flings: { steps: [{ pic: 'gh2', ticks: 4 }, { pic: 'gh3', ticks: 5, cue: ['osweep'] }, { pic: 'gh4', ticks: 12, cue: ['nslap'] }, { pic: 'gh7', ticks: 8, free: true }] },
  /** Up to the sky. */
  calls: { steps: [{ pic: 'gh1', ticks: 6, cue: ['oclaw'] }, { pic: 'gh2', ticks: 66, cue: ['odrip'] }, { pic: 'gh3', ticks: 9 }, { pic: 'gh7', ticks: 8, free: true }] },
  winces: { steps: [{ pic: 'gh10', ticks: 15, cue: ['ohurt'], shake: 4 }, { pic: 'gh6', ticks: 26, cue: ['oslam'] }, { pic: 'gh7', ticks: 9, cue: ['oclaw'], free: true }] },
  /** All of her has room in it. And then it opens again. */
  clutches: { steps: safe([{ pic: 'gh0', ticks: 5, cue: ['orise'], shake: 5 }, { pic: 'gh1', ticks: 7 }, { pic: 'gh9', ticks: 12, cue: ['oclaw'] }]) },
  holds: { loop: true, steps: safe([{ pic: 'gh9', ticks: 150, cue: ['odrip'] }]) },
  lets: { steps: safe([{ pic: 'gh10', ticks: 26, cue: ['ohurt'], shake: 4 }, { pic: 'gh2', ticks: 34, cue: ['odrip'] }, { pic: 'gh3', ticks: 9 }, { pic: 'gh7', ticks: 8, cue: ['oclaw'] }]) },
  /* when it does what he does, a little later and where he stood (keeper.ts) */
  /** His cut. Flat down, and then it lies there. */
  slaps: { steps: [{ pic: 'gh0', ticks: 4, cue: ['orise'], safe: true }, { pic: 'gh2', ticks: 7 }, { pic: 'gh3', ticks: 5, cue: ['oclaw'] }, { pic: 'gh4', ticks: 4, cue: ['oslam'], shake: 8, hit: BACK }, { pic: 'gh5', ticks: 9 }, { pic: 'gh6', ticks: 34, cue: ['odrip'] }, { pic: 'gh7', ticks: 8, cue: ['oclaw'] }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** The next one, out of the last: it only lifts itself off the water. */
  strikes: { steps: [{ pic: 'gh7', ticks: 30, cue: ['oclaw'] }, { pic: 'gh2', ticks: 7 }, { pic: 'gh3', ticks: 5 }, { pic: 'gh4', ticks: 4, cue: ['oslam'], shake: 8, hit: BACK }, { pic: 'gh5', ticks: 9 }, { pic: 'gh6', ticks: 34, cue: ['odrip'] }, { pic: 'gh7', ticks: 8, cue: ['oclaw'] }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** His heaviest. The fist, and the water rings. */
  hammers: { steps: [{ pic: 'gh1', ticks: 5, cue: ['orise'] }, { pic: 'gh9', ticks: 13, cue: ['odrip'] }, { pic: 'gh5', ticks: 5, cue: ['oslam'], shake: 11, hit: HAMMER }, { pic: 'gh5', ticks: 10 }, { pic: 'gh6', ticks: 46, cue: ['odrip'] }, { pic: 'gh7', ticks: 10, cue: ['oclaw'] }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** Where he ran it runs after him, along the water. */
  trails: { steps: [{ pic: 'gh8', ticks: 6, cue: ['orise'] }, { pic: 'gh8', ticks: 24, cue: ['osweep'], move: 214, hit: TRAIL }, { pic: 'gh8', ticks: 5 }, { pic: 'gh6', ticks: 34, cue: ['odrip'] }, { pic: 'gh7', ticks: 8, cue: ['oclaw'] }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** He jumps, and it comes up closed around the place he jumped from. */
  jumps: { steps: [{ pic: 'gh0', ticks: 4, cue: ['orise'], hit: CLUTCH, shake: 5 }, { pic: 'gh1', ticks: 6, hit: CLUTCH }, { pic: 'gh9', ticks: 40, cue: ['oclaw'] }, { pic: 'gh1', ticks: 10 }, { pic: 'gh0', ticks: 9, cue: ['osink'] }] },
  /** He holds his before him, and it holds up its own. When he takes his down it lets it fall. */
  raises: { steps: [{ pic: 'gh1', ticks: 6, cue: ['orise'] }, { pic: 'gh3', ticks: 4, cue: ['oclaw'] }, { pic: 'gh2', ticks: 8 }] },
  upright: { loop: true, steps: [{ pic: 'gh2', ticks: 120, cue: ['odrip'] }] },
  drops: { steps: [{ pic: 'gh3', ticks: 11, cue: ['oclaw'] }, { pic: 'gh4', ticks: 4, cue: ['oslam'], shake: 8, hit: BACK }, { pic: 'gh5', ticks: 9 }, { pic: 'gh6', ticks: 34, cue: ['odrip'] }, { pic: 'gh7', ticks: 8, cue: ['oclaw'] }, { pic: 'gh0', ticks: 8, cue: ['osink'] }] },
  /** It lies on the water, and there is no strength in it any more. */
  limp: { loop: true, steps: safe([{ pic: 'gh6', ticks: 170, cue: ['odrip'] }]) },
  /** Flat on the water, and it doesn't rise any more. */
  rests: { loop: true, steps: [{ pic: 'gh6', ticks: 170, cue: ['odrip'], free: true }] },
  sinks: { steps: safe([{ pic: 'gh6', ticks: 40, cue: ['odrip'] }, { pic: 'gh7', ticks: 16 }, { pic: 'gh0', ticks: 14, cue: ['osink'] }]) },
};

/** Without the sword. */
export const father: Record<string, Move> = {
  /** There is nobody here to raise it against. */
  lower: { loop: true, hum: 'breath', steps: BREATHES.map(s => ({ ...s, free: true })) },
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
  /** In a fist as big as a house. */
  clutched: { loop: true, hum: 'breath', steps: safe(beats([14, 'T16-22'], [14, 'T21-17'])) },
  /** Out of it, and down into it. Once the blade is in, its light is gone. */
  stabs: { steps: safe([...beats([6, 'P38-39', { cue: ['wide'] }]), ...beats([72, 'P40-49 P38-49']).map(s => ({ ...s, light: 'none' as const }))]) },
  /** Straight into it, as deep as it goes, and there he stays. */
  pierces: { steps: safe(beats([14, 'C9-11', { cue: ['effort'], light: 'none' }], [5, 'C12-13', { light: 'none' }], [900, 'C14', { light: 'none' }])) },
  /** He takes his hand off the hilt. It stays where it was for a while. */
  leaves: { steps: safe(beats([46, 'Ba75'], [40, 'Ba74-67 Ba65', { cue: ['cloth'] }], [8, 'Ba51'])) },
  /** He holds out his hand. */
  palm: { loop: true, steps: safe(beats([30, 'Ba67-81', { cue: ['cloth'] }], [900, 'Ba82-97'])) },
  /** Up to the belt in it, with one hand against the wood. */
  leans: { loop: true, hum: 'breath', steps: safe(beats([30, 'Ba72-75', { cue: ['cloth'] }], [30, 'Ba76-73'])) },
  shoves: { loop: true, steps: safe(beats([26, 'Ba72-77', { cue: ['wade', 'creak'] }], [26, 'Ba76-72', { cue: ['wade'] }])) },
  /** Something has him by the legs. What is left of him above the water in the end is this hand. */
  upheld: { steps: safe(beats([16, 'Ba74-78', { cue: ['wade'] }], [46, 'Ba79-97', { cue: ['cloth'] }], [400, 'Ba97'])) },
  /** Low, and open: so one holds it out to somebody who is six. */
  offers: { loop: true, steps: safe(beats([34, 'Ba58-65 Ba67-69', { cue: ['cloth'] }], [900, 'Ba69 Ba70 Ba69 Ba68 Ba69 Ba70 Ba69 Ba68 Ba69 Ba70 Ba69 Ba68'])) },
};

/** The same, when the sea gives him back (turned.ts), and somebody else has his sword. */
export const man: Record<string, Move> = { idle: father.bare, bare: father.bare, wade: father.wade, struck: father.struck, offers: father.offers };
