// How hard it is. Three levels, shown as one, two or three waves. The story, the fights and what he can do are the same on all of them.
import type { Wave } from './world';

export type Hard = 0 | 1 | 2;
interface Level {
  /** How deep their blows go, how long they wait before the next one, how much he recovers after a fight, for how many ticks a raised blade throws a blow back, and how much of a wound he can win back by striking at once. */
  wound: number; rest: number; heal: number; parry: number; owed: number;
  /** How fast the bridge falls behind him. */
  chase: number;
  /** On a run he finds things that help him. So much deeper go their blows there. */
  run: number;
}
export const LEVELS: readonly [Level, Level, Level] = [{ wound: .6, rest: 1.35, heal: 1.4, parry: 16, owed: .65, chase: .88, run: 1 }, { wound: 1, rest: 1, heal: 1, parry: 12, owed: .45, chase: 1, run: 1.4 }, { wound: 1.35, rest: .7, heal: .65, parry: 9, owed: .3, chase: 1.07, run: 1.15 }];
/** What a blow takes from him out of a hundred, in the middle of the three. Three or four from anybody at all and he is dead, so that a raised blade, a roll and a look at who moves first are worth more than striking away. A good blow of one of the great ones takes nearly half of him. What falls or stands in his way goes deeper in proportion, and what only gnaws at him stays small. */
export const DEEP = { small: 20, each: .8, least: 5, great: 24, more: 1.05, most: 52, gnaws: 1.7, things: 1.6 } as const;
/** So much more life he has for each light he has found; what the coast does to him grows with two thirds of that, so that the lights help him, but nobody becomes too strong for it by finding them all. */
export const STAR = 3, GROWN = 150;
export const deep = (dmg: number, by: 'small' | 'great' | 'things', lights = 0): number => (1 + lights * STAR / GROWN) * (by === 'things' ? dmg * DEEP.things : dmg < DEEP.least ? dmg * (by === 'great' ? DEEP.gnaws : DEEP.things) : by === 'small' ? DEEP.small + dmg * DEEP.each : Math.min(DEEP.most, DEEP.great + dmg * DEEP.more));
/** For so many ticks after one of them has struck him nobody else does: two at once would leave him nothing to do. */
export const SPARED = 30;
/** A raised blade is no wall: it throws a blow back in the first moment, and then it sinks. What goes through iron has to be met twice as exactly, and whoever raises it again within so many ticks of having met nothing has only half the time for it. */
export const MEETS = { heavy: .5, again: 46, dull: .5 } as const;
/** On the lowest level the last of a large crowd stays away, on the highest one more comes, from the other side. */
export function crowds(waves: readonly Wave[], hard: Hard): readonly Wave[] {
  if (hard === 1) return waves;
  return waves.map(w => {
    if (!hard) return w.foes.length > 3 ? { ...w, foes: w.foes.slice(0, -1) } : w;
    const l = w.foes[w.foes.length - 1], first = w.foes[Math.min(1, w.foes.length - 1)]; return { ...w, foes: [...w.foes, [-l[0], 74 - l[1], Math.round(l[2] * .7) + 40, first[3]] as const] };
  });
}

/** Where the ground has heights they wait only so much of the time between two blows. */
export const EAGER = .8;
