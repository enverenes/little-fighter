/** What he can swear to, one word for each: only then he can do it. Every one of them hangs across from another one, and whoever gives his word for the one has given up the other. None of them makes him stronger by itself: how much he bears and how deep his blade goes is not a matter of words (grown.ts). What each of them does is in given.ts. */
import type { Arm } from './world';

export const FORKS = [
  { limb: 'all', col: 0, row: 0, sides: ['breath', 'counter'] }, { limb: 'all', col: 0, row: 1, sides: ['ghost', 'wing'] },
  { limb: 'all', col: 1, row: 0, sides: ['turned', 'steady'] }, { limb: 'all', col: 1, row: 1, sides: ['blood', 'rises'] },
  { limb: 'all', col: 2, row: 0, sides: ['hook', 'whirl'], gift: 'chain' }, { limb: 'all', col: 2, row: 1, sides: ['trail', 'ring'], gift: 'ember' },
  { limb: 'sword', col: 0, row: 0, sides: ['heavy', 'round'] }, { limb: 'sword', col: 0, row: 1, sides: ['kindled', 'fifth'] },
  { limb: 'sword', col: 2, row: 0, sides: ['twice', 'spring'] }, { limb: 'sword', col: 2, row: 1, sides: ['lunge', 'parting'] },
  { limb: 'anchor', col: 0, row: 0, sides: ['tremor', 'mill'] }, { limb: 'anchor', col: 0, row: 1, sides: ['crush', 'gather'] },
  { limb: 'anchor', col: 2, row: 0, sides: ['sweep', 'pounce'] }, { limb: 'anchor', col: 2, row: 1, sides: ['bulwark', 'answer'] },
  { limb: 'shard', col: 0, row: 0, sides: ['bleed', 'numb'] }, { limb: 'shard', col: 0, row: 1, sides: ['burst', 'swift'] },
  { limb: 'shard', col: 2, row: 0, sides: ['four', 'hop'] }, { limb: 'shard', col: 2, row: 1, sides: ['flicker', 'through'] },
] as const;
/** What hangs in one piece: what is his whatever he holds, or what belongs to one of his blades. */
export type Limb = 'all' | Exclude<Arm, 'quill'>;
/** What hangs under one of his blades is no word of his but forged into it: so much iron for the first of it, the second, the third and the fourth. */
export const IRON = [1, 2, 2, 3] as const;
/** The great blow is nobody's choice: it is there once one of the great ones has fallen. */
export type Oath = typeof FORKS[number]['sides'][number] | 'great';
export const OATHS: readonly Oath[] = FORKS.flatMap(f => [...f.sides]);
export const forkOf = (o: Oath) => FORKS.find(f => (f.sides as readonly Oath[]).includes(o));
/** What he has given up for it. */
export const across = (o: Oath): Oath | undefined => forkOf(o)?.sides.find(q => q !== o);
/** What of it belongs to this one. */
export const ofLimb = (all: readonly Oath[], limb: Limb) => all.filter(o => forkOf(o)?.limb === limb);
/** What he had sworn before with the anchor and can't any more. */
const TURNED: Record<string, Oath> = { fetch: 'sweep', hitch: 'pounce' };
/** Only what goes together: of two that hang across from each other the one he swore first, and nothing below a fork where he has not sworn yet. */
export function fits(old: readonly unknown[]): Oath[] {
  const all = old.map(o => TURNED[o as string] ?? o), l: Oath[] = []; for (const row of [0, 1]) for (const o of all) { const f = forkOf(o as Oath); if (!f || f.row !== row || l.includes(o as Oath) || l.includes(across(o as Oath)!)) continue; if (row && !FORKS.some(g => g.limb === f.limb && g.col === f.col && !g.row && g.sides.some(s => l.includes(s)))) continue; l.push(o as Oath); }
  return (all as Oath[]).filter(o => l.includes(o));
}
