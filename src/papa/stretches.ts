// All stretches of the way that look after themselves (stretch.ts).
import { BELFRY } from './belfry';
import { CAUSEWAY } from './causeway';
import { EBB } from './ebb';
import { FROST } from './frost';
import { GATE } from './gate';
import { RAILS } from './rails';
import { ROOFS } from './roofs';
import { SLUICE } from './sluice';
import type { Name, Plan } from './stretch';
import { VEIN } from './vein';

export const STRETCHES: Readonly<Record<Name, Plan>> = { causeway: CAUSEWAY, gate: GATE, rails: RAILS, vein: VEIN, sluice: SLUICE, frost: FROST, ebb: EBB, belfry: BELFRY, roofs: ROOFS };
export const NAMES = Object.keys(STRETCHES) as Name[];
/** One thing about each of them. */
export const each = <T>(f: (p: Plan) => T) => Object.fromEntries(NAMES.map(n => [n, f(STRETCHES[n])])) as Record<Name, T>;
/** The one this place is. */
export const stretchOf = (place: string): Plan | undefined => (STRETCHES as Readonly<Record<string, Plan>>)[place];
