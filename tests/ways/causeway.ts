// How the test player gets through: src/papa/causeway.ts. Null: he plays on as he does everywhere else.
import type { Pad, World } from '../../src/papa/world';

export const play = (_rnd: () => number, _skill: number) => (_w: World): Pad | null => null;
