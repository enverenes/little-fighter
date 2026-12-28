/** What he can swear to, one word for each: only then he can do it. */
export const OATHS = ['great', 'heavy', 'counter'] as const;
export type Oath = typeof OATHS[number];
