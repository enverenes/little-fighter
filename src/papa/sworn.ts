/** What he can swear to, one word for each: only then he can do it. The first three are what his arm could do before he was put in chains; the others he has never been able to do. */
export const OATHS = ['great', 'heavy', 'counter', 'breath', 'split', 'turned', 'steady'] as const;
export type Oath = typeof OATHS[number];
