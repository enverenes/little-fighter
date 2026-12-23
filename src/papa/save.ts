// Everything that is still there the next time: how far he came, what he has won, and how the game is set.
import { desk } from './desk';
import { ULTIS, type Ulti } from './ulti';

/** Where one can begin again, in the order of the story. */
export const POINTS = ['home', 'village', 'wreck', 'church', 'flood'] as const;
export type Point = typeof POINTS[number];
export interface Save {
  /** Where "go on" goes on, and in which fight of that street. */
  at: Point; wave: number;
  /** The furthest point he ever reached, as a place in POINTS. */
  reach: number;
  gifts: string[]; ultis: Ulti[]; chosen: Ulti;
  /** He has rung his bell once, so nobody shows him how any more. */
  rung: boolean;
  /** 0 to 1. */
  music: number; voice: number; fx: number;
  shake: boolean;
  /** Which list of POINTS `reach` counts in: the ship came later. */
  v: number;
}
const NOW = 2;
const KEY = 'kessai-story';
export const FRESH: Readonly<Save> = { at: 'home', wave: 0, reach: 0, gifts: [], ultis: ['hand'], chosen: 'hand', rung: false, music: .8, voice: .8, fx: .8, shake: true, v: NOW };

/** Takes whatever was stored, by this version or an older one, and keeps only what makes sense. */
export function mend(raw: unknown): Save {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, part = (v: unknown, d: number) => typeof v === 'number' && v >= 0 && v <= 1 ? v : d, count = (v: unknown, top: number) => typeof v === 'number' && Number.isInteger(v) ? Math.max(0, Math.min(top, v)) : 0;
  const s: Save = {
    at: POINTS.includes(o.at as Point) ? o.at as Point : FRESH.at, wave: count(o.wave, 4), reach: count(o.v === NOW || typeof o.reach !== 'number' || o.reach < 2 ? o.reach : o.reach + 1, POINTS.length - 1),
    gifts: Array.isArray(o.gifts) ? o.gifts.filter((g): g is string => g === 'bell') : [], ultis: ULTIS.filter(u => u === 'hand' || Array.isArray(o.ultis) && o.ultis.includes(u)), chosen: 'hand',
    rung: o.rung === true, music: part(o.music, FRESH.music), voice: part(o.voice, FRESH.voice), fx: part(o.fx, FRESH.fx), shake: o.shake !== false, v: NOW,
  };
  if (s.ultis.includes(o.chosen as Ulti)) s.chosen = o.chosen as Ulti;
  s.reach = Math.max(s.reach, POINTS.indexOf(s.at)); return s;
}
/** Some places (a private window, a framed page) don't allow storing: then it lasts as long as the page does. */
export function load(): Save { try { return mend(JSON.parse((desk ? desk.read() : localStorage.getItem(KEY)) ?? 'null')); } catch { return mend(null); } }
export function store(s: Save) { try { if (desk) desk.write(JSON.stringify(s)); else localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* see above */ } }

/** He stands at this point now. */
export function reached(s: Save, at: Point, wave = 0) { s.at = at; s.wave = wave; s.reach = Math.max(s.reach, POINTS.indexOf(at)); if (at === 'flood' && !s.gifts.includes('bell')) s.gifts.push('bell'); store(s); }
