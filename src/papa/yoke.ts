// The moves of the two on one rope: a drowned prisoner who carries his brother on his back, with an iron ball on the chain at his wrist.
// How he thinks, and what the other one is to him, is in bond.ts.
import { run } from './drowned';
import type { Hit, Move, Step } from './moves';

const SWING: Hit = { dmg: 12, from: -8, to: 78, depth: 17, push: 5, lift: 2.8, stop: 8, shake: 7, breaks: true };
const SLAM: Hit = { dmg: 15, from: 4, to: 60, depth: 16, push: 5, lift: 3.4, stop: 10, shake: 9, breaks: true };
const WHIP: Hit = { dmg: 10, from: -6, to: 86, depth: 13, push: 4, stop: 6, shake: 4 };
const LEAP: Hit = { dmg: 14, from: -26, to: 52, depth: 19, push: 5, lift: 3.2, stop: 9, shake: 9, breaks: true };
const SPIN: Hit = { dmg: 10, from: -62, to: 62, depth: 20, up: 20, push: 5, lift: 2.6, stop: 6, shake: 4, breaks: true };
const SHOVE: Hit = { dmg: 4, from: -6, to: 54, depth: 17, push: 9, lift: 2.2, stop: 5, shake: 3 };
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));

export const yoke: Record<string, Move> = {
  /* with him on his back: slow, and nothing comes close to that iron */
  idle: { loop: true, steps: [{ pic: 'qb0', ticks: 17, cue: ['qbreath'] }, { pic: 'qb1', ticks: 14 }, { pic: 'qb2', ticks: 17 }, { pic: 'qb1', ticks: 14 }] },
  walk: { loop: true, stride: 50, rest: [3, 9], steps: run('qw', 0, 11, 4, { 0: { cue: ['qstep'], shake: 1 }, 3: { cue: ['qdrag'] }, 6: { cue: ['qstep'], shake: 1 } }) },
  /** Three long steps, and the ball comes along. */
  lurch: { steps: [0, 1, 2, 3, 4, 5, 0, 1, 2].map((n, i) => ({ pic: 'ql' + n, ticks: i % 3 ? 4 : 5, move: 100 / 9, ...(i % 3 ? {} : { cue: i ? ['qstep'] : ['qstep', 'qdrag'] }) })) },
  swing: { steps: [{ pic: 'qa6', ticks: 33, cue: ['qdrag'], move: -4 }, { pic: 'qa7', ticks: 5, cue: ['qswing'], move: 10, hit: SWING }, { pic: 'qa7', ticks: 8 }, { pic: 'qa8', ticks: 17 }] },
  /** Somebody has struck his brother. He doesn't even look before he turns around. */
  back: { steps: [{ pic: 'qb4', ticks: 10, cue: ['qhurt'] }, { pic: 'qa6', ticks: 19, cue: ['qdrag'] }, { pic: 'qa7', ticks: 5, cue: ['qswing'], move: 8, hit: SWING }, { pic: 'qa7', ticks: 8 }, { pic: 'qa8', ticks: 17 }] },
  slam: { steps: [{ pic: 'qa9', ticks: 44, cue: ['qbreath'] }] },
  /** The ball lies in the stones, and with two on his feet it takes him long to lift it. */
  stuck: { steps: [{ pic: 'qa10', ticks: 5, cue: ['qslam'], shake: 9, hit: SLAM }, { pic: 'qa10', ticks: 46 }, { pic: 'qa11', ticks: 17, cue: ['qdrag'] }, { pic: 'qa8', ticks: 9 }] },
  hurt: { steps: [{ pic: 'qb4', ticks: 13, cue: ['qhurt'], move: -8 }, { pic: 'qb5', ticks: 58, cue: ['qbreath'] }, { pic: 'qb1', ticks: 8 }] },
  /* before the fight, and in the middle of it */
  tend: { loop: true, steps: [{ pic: 'qb7', ticks: 124, cue: ['qbreath'] }] },
  lift: { steps: safe([{ pic: 'qb7', ticks: 16, cue: ['qhurt'] }, { pic: 'qb6', ticks: 40, cue: ['qrope'] }, { pic: 'qb5', ticks: 34, cue: ['qrope'] }, { pic: 'qb0', ticks: 20, cue: ['qstep'] }]) },
  /** The iron goes up, and it comes down between him and whoever stands there. That is all he has to say. */
  raises: { loop: true, steps: safe([{ pic: 'qa9', ticks: 900, cue: ['qdrag'] }]) },
  warns: { steps: safe([{ pic: 'qa10', ticks: 24, cue: ['qslam'], shake: 10 }, { pic: 'qa11', ticks: 13, cue: ['qdrag'] }, { pic: 'qa8', ticks: 8 }]) },
  lay: { steps: safe([{ pic: 'qb5', ticks: 30, cue: ['qrope'] }, { pic: 'qb6', ticks: 54, cue: ['qbreath'] }, { pic: 'qb7', ticks: 62, cue: ['qrope'] }]) },
  /** He stands up without that weight for the first time in years, and it is no relief. */
  scream: { steps: safe([{ pic: 'qb10', ticks: 34, cue: ['qbreath'] }, { pic: 'qb11', ticks: 66, cue: ['qroar'], shake: 9 }, { pic: 'qd0', ticks: 10 }]) },
  /* alone: fast, and always on his way back */
  pant: { loop: true, steps: run('qd', 0, 1, 17, { 0: { cue: ['qbreath'] } }) },
  dash: { loop: true, stride: 75, steps: run('qr', 0, 9, 3, { 0: { cue: ['qstep'] }, 5: { cue: ['qstep'] } }) },
  whip: { steps: [{ pic: 'qc4', ticks: 18, cue: ['qdrag'] }, { pic: 'qc5', ticks: 4, cue: ['qwhip'], move: 14, hit: WHIP }, { pic: 'qc5', ticks: 6 }, { pic: 'qc6', ticks: 10 }] },
  /** The same again, from the other side and with half the warning. */
  more: { steps: [{ pic: 'qc4', ticks: 12, cue: ['qdrag'] }, { pic: 'qc5', ticks: 4, cue: ['qwhip'], move: 14, hit: WHIP }, { pic: 'qc5', ticks: 6 }, { pic: 'qc6', ticks: 14 }] },
  coil: { steps: [{ pic: 'qc7', ticks: 19, cue: ['qdrag'] }] },
  bound: { loop: true, steps: [{ pic: 'qc8', ticks: 99, cue: ['qroar'] }] },
  crash: { steps: [{ pic: 'qc9', ticks: 5, cue: ['qslam'], shake: 9, hit: LEAP }, { pic: 'qc9', ticks: 32 }, { pic: 'qc7', ticks: 9, cue: ['qdrag'] }] },
  spin: { steps: [{ pic: 'qc6', ticks: 25, cue: ['qdrag'] }, ...Array.from({ length: 6 }, (_, i): Step => ({ pic: i % 2 ? 'qc10' : 'qc11', ticks: 5, move: 13, hit: SPIN, ...(i % 2 ? {} : { cue: ['qwhip'] }) })), { pic: 'qd0', ticks: 24, cue: ['qbreath'] }] },
  /** With both arms out in front of the one who sleeps there. */
  ward: { loop: true, steps: [{ pic: 'qd3', ticks: 58, cue: ['qbreath'] }] },
  shove: { steps: [{ pic: 'qd3', ticks: 13, cue: ['qstep'] }, { pic: 'qd4', ticks: 5, cue: ['qshove'], move: 16, hit: SHOVE }, { pic: 'qd4', ticks: 17 }] },
  gasp: { steps: [{ pic: 'qd2', ticks: 13, cue: ['qhurt'], move: -14 }, { pic: 'qd5', ticks: 54, cue: ['qbreath'] }, { pic: 'qd0', ticks: 8 }] },
  /* the end of both */
  fallen: { steps: safe([{ pic: 'qd2', ticks: 24, cue: ['qhurt'] }, { pic: 'qd5', ticks: 900, cue: ['qbreath'] }]) },
  crawl: { loop: true, steps: safe([{ pic: 'qd6', ticks: 18, cue: ['qdrag'] }, { pic: 'qd7', ticks: 18, cue: ['qbreath'] }]) },
  dying: { steps: safe([{ pic: 'qd9', ticks: 96, cue: ['qrope'] }, { pic: 'qd10', ticks: 130, cue: ['qdie'] }, { pic: 'qd11', ticks: 200 }]) },
  /* the other one: he sleeps, or he has been asleep for a long time */
  kin: { loop: true, steps: [{ pic: 'qb8', ticks: 190, cue: ['mdrip'] }] },
  felled: { loop: true, steps: [{ pic: 'qb9', ticks: 190, cue: ['mdrip'] }] },
};
