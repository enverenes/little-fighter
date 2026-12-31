// What he has become. Four things grow in him, each from 1 to 20, one step at a time and each bought by a fire with the silver of the drowned (coins.ts). None of them teaches him anything: that is what his word is for (sworn.ts).
// A blade knows whose hand holds it: each asks for something else, and says how much with a letter. So the same step makes one of them much heavier and does nothing for another. ember.ts and hard.ts say what it all works against.
import type { Arm } from './world';

export const STATS = ['life', 'strength', 'agility', 'will'] as const;
export type Stat = typeof STATS[number];
export type Letter = 'S' | 'A' | 'B' | 'C' | 'D' | '-';
export interface Grown { stats: Record<Stat, number>; /** How often each of his blades has been mended. */ blades: Record<Arm, number> }
/** How far one of them goes, how many steps there are for him altogether, how often a blade can be mended and what that is worth. What his will does at most to the great blows and to how fast it begins to burn in him. */
export const GROWS = { top: 20, all: 40, blade: 5, mends: .08, great: .6, burns: .4, life: 100 } as const;
const WEIGHS: Record<Letter, number> = { S: 1, A: .8, B: .6, C: .4, D: .2, '-': 0 };
/** What each of them asks for: strength, agility, will. */
export const ASKS: Record<Arm, readonly [Letter, Letter, Letter]> = { sword: ['B', 'B', 'D'], shard: ['-', 'A', 'D'], quill: ['-', 'B', 'B'], anchor: ['S', '-', 'D'] };
export const fresh = (): Grown => ({ stats: { life: 1, strength: 1, agility: 1, will: 1 }, blades: { sword: 0, shard: 0, quill: 0, anchor: 0 } });
export const copy = (g: Grown): Grown => ({ stats: { ...g.stats }, blades: { ...g.blades } });

const KNEES = [[1, 0], [10, .6], [15, .85], [20, 1]] as const;
/** How much of it is there: quick to the tenth step, slower to the fifteenth, and slow after that. */
export function curve(n: number) { for (let i = 1; i < KNEES.length; i++) { const [a, p] = KNEES[i - 1], [b, q] = KNEES[i]; if (n <= b) return p + (q - p) * Math.max(0, n - a) / (b - a); } return 1; }
/** How many steps he has taken. */
export const steps = (g: Grown) => STATS.reduce((n, s) => n + g.stats[s] - 1, 0);
/** What the next one costs him: a hundred at first, and each a little more than the one before. */
export const price = (g: Grown) => { const n = steps(g); return Math.round((100 + 22 * n + 1.2 * n * n) / 5) * 5; };
/** What it costs to mend a blade once more: silver and iron. */
export const mending = (g: Grown, arm: Arm): readonly [silver: number, iron: number] => { const n = g.blades[arm]; return [150 + 130 * n, 1 + n]; };
export const may = (g: Grown, s: Stat) => g.stats[s] < GROWS.top && steps(g) < GROWS.all;
/** So much more he bears. */
export const bears = (g: Grown) => Math.round(GROWS.life * curve(g.stats.life));
/** How much deeper a blade goes in his hand than it did on the first day. */
export function edge(g: Grown, arm: Arm) { const [s, a, w] = ASKS[arm]; return (1 + GROWS.mends * g.blades[arm]) * (1 + WEIGHS[s] * curve(g.stats.strength) + WEIGHS[a] * curve(g.stats.agility) + WEIGHS[w] * curve(g.stats.will)); }
/** What his great blows are worth, and how fast it begins to burn in him. */
export const force = (g: Grown) => 1 + GROWS.great * curve(g.stats.will);
export const burns = (g: Grown) => 1 + GROWS.burns * curve(g.stats.will);
/** Takes whatever was stored and keeps what makes sense. */
export function mendGrown(raw: unknown): Grown {
  const o = (raw && typeof raw === 'object' ? raw : {}) as { stats?: Record<string, unknown>; blades?: Record<string, unknown> }, g = fresh(), whole = (v: unknown, low: number, top: number) => typeof v === 'number' && Number.isInteger(v) ? Math.max(low, Math.min(top, v)) : low;
  for (const s of STATS) g.stats[s] = Math.min(whole(o.stats?.[s], 1, GROWS.top), 1 + GROWS.all - steps(g)); for (const a of Object.keys(g.blades) as Arm[]) g.blades[a] = whole(o.blades?.[a], 0, GROWS.blade); return g;
}
