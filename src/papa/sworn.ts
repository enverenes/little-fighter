/** What he can swear to, one word for each: only then he can do it. The first three are what his arm could do before he was put in chains; the others he has never been able to do. `life` and `edge` are no moves: he bears more, and his blade goes deeper, twice each and never by much. */
export const OATHS = ['great', 'heavy', 'counter', 'breath', 'split', 'turned', 'steady', 'life', 'life2', 'edge', 'edge2'] as const;
export type Oath = typeof OATHS[number];
