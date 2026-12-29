// All stretches of the way that look after themselves (stretch.ts).
import { BELFRY } from './belfry';
import { CAUSEWAY } from './causeway';
import { CISTERN } from './cistern';
import { TIDEWAY } from './tideway';
import { TREAD } from './tread';
import { EBB } from './ebb';
import { FROST } from './frost';
import { GATE } from './gate';
import { HULK } from './hulk';
import { MARSH } from './marsh';
import { MOLE } from './mole';
import { RAILS } from './rails';
import { ROOFS } from './roofs';
import { SLUICE } from './sluice';
import type { Name, Plan } from './stretch';
import { VEIN } from './vein';
import { WARD } from './ward';

export const STRETCHES: Readonly<Record<Name, Plan>> = { causeway: CAUSEWAY, gate: GATE, rails: RAILS, vein: VEIN, sluice: SLUICE, frost: FROST, ebb: EBB, belfry: BELFRY, roofs: ROOFS, marsh: MARSH, hulk: HULK, mole: MOLE, ward: WARD, cistern: CISTERN, tread: TREAD, tideway: TIDEWAY };
export const NAMES = Object.keys(STRETCHES) as Name[];
/** One thing about each of them. */
export const each = <T>(f: (p: Plan) => T) => Object.fromEntries(NAMES.map(n => [n, f(STRETCHES[n])])) as Record<Name, T>;
/** Points of the story whose street leads over heights now, and which stretch that is. */
const HEIGHTS: Readonly<Record<string, Name>> = { village: 'roofs', reeds: 'marsh', wreck: 'hulk', church: 'belfry', flood: 'belfry', causeway: 'mole', cells: 'ward', sunk: 'cistern', den: 'tread', wheel: 'tread', out: 'tread', raft: 'tideway' };
/** Three points of the story lie in the wheel: in which of its parts each begins. */
const PARTS: Readonly<Record<string, readonly string[]>> = { tread: ['den', 'den', 'wheel', 'out'] };
/** Which place a point of the story begins in, and which point a place belongs to. */
export const placeAt = (point: string) => HEIGHTS[point] ?? point, pointOf = (place: string, part = 0) => PARTS[place]?.[part] ?? Object.keys(HEIGHTS).find(k => HEIGHTS[k] === place) ?? place, partOf = (point: string) => Math.max(0, PARTS[placeAt(point)]?.lastIndexOf(point) ?? 0) * +(point !== 'den');
/** The one this place is. */
export const stretchOf = (place: string): Plan | undefined => (STRETCHES as Readonly<Record<string, Plan>>)[place];
