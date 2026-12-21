// Every move of the story mode: which picture shows, for how many ticks (60 a second),
// when the blade can hit, and which sound plays on that exact picture.
// Rule from the owner: no move without its own sound (tests/papa.test.ts checks it).

export type Who = 'hero' | 'fisher' | 'giant';

export interface Hit {
  dmg: number;
  /** Reach in front of the feet, from..to, in pixels of the 640x360 picture. */
  from: number; to: number;
  /** How far up or down the street it still connects. */
  depth: number;
  /** Height above the ground the target must stay under to be hit. */
  up?: number;
  push: number;
  /** Throws the target into the air. */
  lift?: number;
  /** Ticks both sides freeze on contact. */
  stop: number;
  shake?: number;
  /** A low sweep can be jumped over; a heavy blow breaks through a guard. */
  breaks?: boolean;
}

export interface Step {
  /** Picture name in the atlas. */
  pic: string;
  ticks: number;
  /** Sound families that start on this picture. */
  cue?: string[];
  hit?: Hit;
  /** Pixels moved forward while this picture shows. */
  move?: number;
  /** Cannot be hurt during this picture. */
  safe?: boolean;
  /** From this picture on a new command may cut the move short. */
  free?: boolean;
  shake?: number;
}

export interface Move {
  steps: Step[];
  loop?: boolean;
  /** Sound that keeps running while the move lasts. */
  hum?: string;
}

const run = (sheet: string, from: number, to: number, ticks: number, extra: Record<number, Partial<Step>> = {}): Step[] => {
  const out: Step[] = [];
  for (let i = from; i <= to; i++) out.push({ pic: sheet + i, ticks, ...extra[i] });
  return out;
};

const hero: Record<string, Move> = {
  idle: { loop: true, hum: 'breath', steps: run('idle', 0, 11, 7, { 0: { cue: ['cloth'] } }) },
  walk: { loop: true, hum: 'drag', steps: run('walk', 0, 11, 6, { 1: { cue: ['step'] }, 6: { cue: ['step'] } }) },
  run: { loop: true, steps: run('run', 0, 11, 4, { 0: { cue: ['runstep'] }, 3: { cue: ['cloth'] }, 6: { cue: ['runstep'] }, 9: { cue: ['cloth'] } }) },
  cut1: {
    steps: [
      { pic: 'combo0', ticks: 4, cue: ['effort'] },
      { pic: 'combo1', ticks: 3, move: 7, cue: ['slash'], hit: { dmg: 8, from: -4, to: 48, depth: 17, push: 2.2, stop: 5, shake: 2 } },
      { pic: 'combo2', ticks: 5, move: 3, hit: { dmg: 8, from: -4, to: 54, depth: 17, push: 2.2, stop: 5, shake: 2 } },
      { pic: 'combo3', ticks: 5, free: true },
      { pic: 'combo4', ticks: 8, free: true, cue: ['cloth'] },
    ],
  },
  cut2: {
    steps: [
      { pic: 'combo4', ticks: 4 },
      { pic: 'combo5', ticks: 3, move: 8, cue: ['wide'], hit: { dmg: 9, from: -40, to: 50, depth: 20, push: 2.4, stop: 5, shake: 2 } },
      { pic: 'combo6', ticks: 5, move: 3, hit: { dmg: 9, from: 0, to: 74, depth: 20, push: 2.4, stop: 5, shake: 2 } },
      { pic: 'combo7', ticks: 12, free: true, cue: ['cloth'] },
    ],
  },
  cut3: {
    steps: [
      { pic: 'combo8', ticks: 7, cue: ['effort'] },
      { pic: 'combo9', ticks: 3, move: 14, cue: ['thrust'], hit: { dmg: 13, from: 0, to: 62, depth: 15, push: 4.6, stop: 8, shake: 4 } },
      { pic: 'combo10', ticks: 6, move: 10, hit: { dmg: 13, from: 0, to: 70, depth: 15, push: 4.6, stop: 8, shake: 4 } },
      { pic: 'combo11', ticks: 9, free: true, cue: ['step'] },
      { pic: 'idle0', ticks: 6, free: true },
    ],
  },
  slam: {
    steps: [
      { pic: 'slam1', ticks: 6, cue: ['cloth'] },
      { pic: 'slam2', ticks: 7, cue: ['effort'] },
      { pic: 'slam3', ticks: 5, move: 8 },
      { pic: 'slam4', ticks: 4, move: 8, cue: ['heavy'] },
      { pic: 'slam6', ticks: 3, move: 6, hit: { dmg: 28, from: -6, to: 64, depth: 22, push: 5.5, lift: 3.6, stop: 11, shake: 7, breaks: true } },
      { pic: 'slam7', ticks: 6, cue: ['ground'], shake: 5, hit: { dmg: 28, from: -6, to: 66, depth: 22, push: 5.5, lift: 3.6, stop: 11, shake: 7, breaks: true } },
      { pic: 'slam8', ticks: 9 },
      { pic: 'slam9', ticks: 7, free: true },
      { pic: 'slam10', ticks: 6, free: true, cue: ['cloth'] },
      { pic: 'slam11', ticks: 6, free: true },
    ],
  },
  crouch: { steps: [{ pic: 'jump0', ticks: 4, cue: ['effort', 'jump'] }] },
  rise: { loop: true, steps: [{ pic: 'jump1', ticks: 9, cue: ['cloth'] }, { pic: 'jump2', ticks: 99 }] },
  float: { loop: true, steps: [{ pic: 'jump3', ticks: 99, cue: ['cloth'] }] },
  drop: { loop: true, steps: [{ pic: 'jump4', ticks: 99, cue: ['cloth'] }] },
  land: { steps: [{ pic: 'jump0', ticks: 6, cue: ['land'], free: true }] },
  dive: { steps: [{ pic: 'air0', ticks: 5, cue: ['effort'] }, { pic: 'air1', ticks: 4, cue: ['heavy'] }] },
  plunge: { loop: true, steps: [{ pic: 'air2', ticks: 99, cue: ['wide'], hit: { dmg: 10, from: -8, to: 54, depth: 20, up: 70, push: 3.4, stop: 8, shake: 4, breaks: true } }] },
  crash: {
    steps: [
      { pic: 'air3', ticks: 7, cue: ['ground'], shake: 5, hit: { dmg: 19, from: -8, to: 58, depth: 24, push: 4.4, lift: 2.8, stop: 9, shake: 5, breaks: true } },
      { pic: 'air4', ticks: 8 },
      { pic: 'air5', ticks: 9, free: true, cue: ['cloth'] },
    ],
  },
  roll: {
    steps: [
      { pic: 'roll0', ticks: 3, move: 9, cue: ['roll'], safe: true },
      { pic: 'roll1', ticks: 4, move: 19, safe: true },
      { pic: 'roll2', ticks: 4, move: 21, safe: true },
      { pic: 'roll3', ticks: 4, move: 19, safe: true },
      { pic: 'roll4', ticks: 4, move: 9, safe: true, cue: ['step'] },
      { pic: 'roll5', ticks: 5, move: 3, free: true },
    ],
  },
  guard: { steps: [{ pic: 'roll6', ticks: 3, cue: ['guard'] }] },
  hold: { loop: true, hum: 'breath', steps: [{ pic: 'roll7', ticks: 60 }] },
  block: { steps: [{ pic: 'roll8', ticks: 9, cue: ['block'], move: -8 }, { pic: 'roll7', ticks: 6, free: true, cue: ['cloth'] }] },
  hurt: { steps: [{ pic: 'roll9', ticks: 6, cue: ['hurt'], move: -8 }, { pic: 'roll10', ticks: 7, move: -5 }, { pic: 'roll11', ticks: 8, free: true, cue: ['step'] }] },
  thrown: { loop: true, steps: [{ pic: 'jump5', ticks: 99, cue: ['hurt'], safe: true }] },
  floor: {
    steps: [
      { pic: 'jump6', ticks: 7, cue: ['fall'], shake: 3, safe: true },
      { pic: 'jump7', ticks: 20, safe: true },
      { pic: 'jump8', ticks: 8, safe: true, cue: ['getup'] },
      { pic: 'jump9', ticks: 8, safe: true },
      { pic: 'jump10', ticks: 8, safe: true, cue: ['effort'] },
      { pic: 'jump11', ticks: 8, safe: true },
    ],
  },
  rage: {
    steps: [
      { pic: 'rage0', ticks: 10, cue: ['heavy'], safe: true },
      { pic: 'rage1', ticks: 7, safe: true },
      { pic: 'rage2', ticks: 46, safe: true, cue: ['scream', 'burst'], shake: 9, hit: { dmg: 10, from: -90, to: 90, depth: 60, push: 5, lift: 2.6, stop: 6, breaks: true } },
      { pic: 'rage3', ticks: 6, safe: true },
      ...[0, 1].flatMap((): Step[] => [
        { pic: 'rage4', ticks: 4, safe: true, cue: ['slash'], move: 6 },
        { pic: 'rage5', ticks: 3, safe: true, move: 14, hit: { dmg: 13, from: -20, to: 62, depth: 26, push: 2, stop: 4, shake: 4, breaks: true } },
        { pic: 'rage6', ticks: 4, safe: true, move: 8, cue: ['wide'], hit: { dmg: 13, from: -10, to: 72, depth: 26, push: 2, stop: 4, shake: 4, breaks: true } },
        { pic: 'rage7', ticks: 4, safe: true },
        { pic: 'rage8', ticks: 5, safe: true, cue: ['effort', 'heavy'] },
        { pic: 'rage9', ticks: 3, safe: true, move: 14, cue: ['ground'], shake: 5, hit: { dmg: 16, from: -10, to: 72, depth: 26, push: 3, stop: 6, shake: 6, breaks: true } },
        { pic: 'rage10', ticks: 5, safe: true, move: 5 },
      ]),
      { pic: 'rage11', ticks: 44, cue: ['sworddrop'], safe: true },
    ],
  },
  sob: { loop: true, steps: run('grief', 0, 5, 10, { 0: { cue: ['sob'] } }) },
  stand: { steps: run('grief', 6, 11, 11, { 6: { cue: ['getup'] }, 8: { cue: ['effort'] }, 10: { cue: ['step'] } }) },
  dying: {
    steps: [
      { pic: 'air6', ticks: 12, cue: ['hurt'] }, { pic: 'air7', ticks: 12, cue: ['body'] }, { pic: 'air8', ticks: 22, cue: ['sworddrop'] },
      { pic: 'air9', ticks: 26, cue: ['cloth'] }, { pic: 'air10', ticks: 9, cue: ['body'] }, { pic: 'air11', ticks: 60 },
    ],
  },
  wake: { steps: run('jump', 8, 11, 13, { 8: { cue: ['getup'] }, 10: { cue: ['effort'] }, 11: { cue: ['step'] } }) },
};

const fisher: Record<string, Move> = {
  rise: { steps: run('fish2', 8, 11, 13, { 8: { cue: ['frise'], safe: true }, 9: { safe: true }, 10: { cue: ['fgrowl'] } }) },
  walk: { loop: true, steps: run('fish', 0, 5, 9, { 0: { cue: ['fstep'] }, 3: { cue: ['fstep'] } }) },
  hook: {
    steps: [
      { pic: 'fish6', ticks: 15, cue: ['fgrowl'] },
      { pic: 'fish7', ticks: 15 },
      { pic: 'fish8', ticks: 4, move: 8, cue: ['fswing'], hit: { dmg: 9, from: 0, to: 54, depth: 13, push: 2.4, stop: 5, shake: 3 } },
      { pic: 'fish9', ticks: 7, move: 5, hit: { dmg: 9, from: 0, to: 66, depth: 13, push: 2.4, stop: 5, shake: 3 } },
      { pic: 'fish10', ticks: 16, cue: ['fstep'] },
      { pic: 'fish11', ticks: 10 },
    ],
  },
  hurt: { steps: [{ pic: 'fish20', ticks: 5, cue: ['fhurt'], move: -4 }, { pic: 'fish21', ticks: 9, move: -6 }, { pic: 'fish22', ticks: 8, free: true, cue: ['fstep'] }] },
  thrown: { loop: true, steps: [{ pic: 'fish21', ticks: 99, cue: ['fhurt'] }] },
  floor: { steps: [{ pic: 'fish27', ticks: 26, cue: ['body'], safe: true }, ...run('fish2', 9, 11, 9, { 9: { cue: ['frise'], safe: true } })] },
  dying: {
    steps: [
      { pic: 'fish23', ticks: 9, cue: ['fdie'], safe: true }, { pic: 'fish24', ticks: 10, safe: true }, { pic: 'fish25', ticks: 9, safe: true, cue: ['frise'] },
      { pic: 'fish26', ticks: 11, safe: true }, { pic: 'fish27', ticks: 60, safe: true },
    ],
  },
};

const SLAM: Hit = { dmg: 20, from: 42, to: 118, depth: 21, push: 5, lift: 3.6, stop: 10, shake: 9, breaks: true };
const SWEEP: Hit = { dmg: 14, from: -66, to: 116, depth: 30, up: 12, push: 5, lift: 2.8, stop: 7, shake: 5, breaks: true };
const slamTail: Step[] = [
  { pic: 'b17', ticks: 11, cue: ['bslam'], shake: 10, hit: SLAM },
  { pic: 'b18', ticks: 22 },
];
const giant: Record<string, Move> = {
  idle: { loop: true, steps: run('b2', 0, 7, 10, { 1: { cue: ['bchain'] } }) },
  walk: { loop: true, steps: run('b3', 0, 5, 11, { 0: { cue: ['bstep'], shake: 2 }, 1: { cue: ['bdrag'] }, 3: { cue: ['bstep'], shake: 2 } }) },
  slam: {
    steps: [
      { pic: 'b28', ticks: 9, cue: ['bchain'] }, { pic: 'b29', ticks: 8 }, { pic: 'b210', ticks: 7 }, { pic: 'b211', ticks: 7, cue: ['bswing'] },
      { pic: 'b12', ticks: 7 }, { pic: 'b13', ticks: 13, cue: ['bstep'] }, { pic: 'b14', ticks: 7, move: 14 }, { pic: 'b15', ticks: 4, move: 8, cue: ['bswing'] },
      { pic: 'b16', ticks: 3, move: 6 }, ...slamTail, { pic: 'b11', ticks: 14, cue: ['bdrag'] }, { pic: 'b10', ticks: 12 },
    ],
  },
  /** Every further blow of a string: he heaves the clapper straight back up. */
  again: {
    steps: [
      { pic: 'b11', ticks: 7, cue: ['bchain'] }, { pic: 'b12', ticks: 7, cue: ['bswing'] }, { pic: 'b13', ticks: 8 }, { pic: 'b14', ticks: 6, move: 18 },
      { pic: 'b15', ticks: 4, move: 10, cue: ['bswing'] }, { pic: 'b16', ticks: 3, move: 6 }, ...slamTail, { pic: 'b11', ticks: 14, cue: ['bdrag'] }, { pic: 'b10', ticks: 12 },
    ],
  },
  sweep: {
    steps: [
      { pic: 'b36', ticks: 21, cue: ['bdrag'] }, { pic: 'b37', ticks: 9, cue: ['bchain'] },
      { pic: 'b38', ticks: 4, cue: ['bswing'], hit: { ...SWEEP, from: -66, to: 60 } }, { pic: 'b39', ticks: 5, hit: SWEEP }, { pic: 'b310', ticks: 5, hit: { ...SWEEP, from: 0, to: 80 } },
      { pic: 'b311', ticks: 20, cue: ['bslam'], shake: 6 }, { pic: 'b10', ticks: 14 },
    ],
  },
  toll: {
    steps: [
      { pic: 'b40', ticks: 15, cue: ['bchain'] }, { pic: 'b41', ticks: 14, cue: ['bswing'] },
      { pic: 'b42', ticks: 14, cue: ['toll'], shake: 6 }, { pic: 'b43', ticks: 16 },
    ],
  },
  hurt: { steps: [{ pic: 'b19', ticks: 13, cue: ['bhurt', 'bcrack'] }, { pic: 'b110', ticks: 40, move: -8 }, { pic: 'b111', ticks: 12, cue: ['bstep'] }] },
  dying: {
    steps: [
      { pic: 'b44', ticks: 26, cue: ['bcrack', 'bhurt'], safe: true, shake: 8 }, { pic: 'b45', ticks: 26, safe: true, cue: ['broar'] },
      { pic: 'b46', ticks: 22, safe: true, cue: ['bknees'], shake: 9 }, { pic: 'b47', ticks: 60, safe: true }, { pic: 'b48', ticks: 80, safe: true, cue: ['bchain'] },
      { pic: 'b49', ticks: 60, safe: true, cue: ['bcrack'] }, { pic: 'b410', ticks: 24, safe: true, cue: ['bknees'] }, { pic: 'b411', ticks: 120, safe: true },
    ],
  },
};

export const MOVES: Record<Who, Record<string, Move>> = { hero, fisher, giant };

/** Sounds of a moment rather than of a move (a landed blow, a parry that breaks). */
export const MOMENT_CUES = ['flesh', 'bellhit', 'body', 'chainbreak'];
