// Everything that is still there the next time: how far he came, what he has won, and how the game is set.
import { KEPT_ID } from './roads';
import { desk } from './desk';
import type { Lost } from './coins';
import { FINDS, type Find } from './ends';
import { fresh, mendGrown, type Grown } from './grown';
import { DEEDS, LAYS, written, type Keys } from './hands';
import type { Hard } from './hard';
import { LESSONS, type Lesson } from './lesson';
import { known, marks, mendRun, type Run } from './run';
import { fits, type Oath, ofLimb } from './sworn';
import { LOANS, type Loan } from './lent';
import { ULTIS, type Ulti } from './ulti';
import { ARMS, type Arm } from './world';

/** Where one can begin again, in the order of the story. */
export const POINTS = ['chain', 'village', 'reeds', 'wreck', 'home', 'church', 'flood', 'causeway', 'cells', 'sunk', 'den', 'wheel', 'out', 'raft', 'gate', 'foundry', 'mill', 'rails', 'lift', 'vein', 'crucible', 'sluice', 'night', 'rise', 'risen', 'shells', 'frost', 'bridge', 'pier', 'plea', 'ruin', 'gale', 'ebb', 'sea', 'child', 'keeper', 'turned'] as const;
export type Point = typeof POINTS[number];
export interface Save {
  /** Where "go on" goes on, and in which fight of that street. */
  at: Point; wave: number;
  /** The furthest point he ever reached, as a place in POINTS. */
  reach: number;
  gifts: string[]; ultis: Ulti[]; chosen: Ulti; /** What the sea lends him, and which of it he calls for (lent.ts). */ lent: Loan[]; loan: Loan | null;
  /** The blades he has, the one in his hand and the one on his back. */
  arms: Arm[]; arm: Arm; spare: Arm | null;
  /** He has rung his bell once, so nobody shows him how any more. */
  rung: boolean;
  /** The same for his chain and for the fire on his sword, and for the storm. */
  roped: boolean; lit: boolean; flown: boolean;
  /** Did he let Morrow live? Null until the two have met. */
  spared: boolean | null;
  /** Did he let the one in the village go home (homing.ts)? Null before that. */
  homed: boolean | null;
  /** What he has found that was hers (ends.ts). */
  finds: Find[];
  /** The lights he has found in places with heights: which place, and which of them there. */
  stars: string[];
  /** The fires he has woken (hearths.ts). */
  fires: string[];
  /** What he has fetched where it lay (trove.ts): place, and what. */
  trove: string[];
  /** What he has sworn (sworn.ts): only that he can do besides what everybody with a sword can do. */
  oaths: Oath[]; /** New ropes: with each of them he can hang all of it anew (vows.ts). */ ropes: number;
  /** What he has become (grown.ts). The silver and the iron he carries, and what lies where he fell (coins.ts). */
  grown: Grown; purse: number; iron: number; lost: Lost | null;
  /** The keys nobody has to show him any more (lesson.ts). */
  learned: Lesson[];
  /** 0 to 1. */
  music: number; voice: number; fx: number;
  shake: boolean;
  /** Which key does what. */
  keys: Keys;
  /** He got to the end of the story when it had this many points: once there are more, the next one is open. */
  finished: number;
  /** How hard it is, in the story and on a run. */
  hard: Hard;
  /** The run he is on, as it was when he came into the place he is in. */
  run: Run | null;
  /** Runs that have ended, one way or the other: as many scratches are on his wall. And how many he won, on each level. */
  tries: number; wins: [number, number, number];
  /** What all his runs were worth together (run.ts, TROVE), and what he sets out with. */
  marks: number; start: Arm;
  /** Which version wrote this. Since the eighth the furthest point is also stored by its name, so that new ones can come in between. */
  v: number;
}
const NOW = 9;
/** The story as it was while `reach` was only a number: the ship had come later, then the falling bridge, the night, the hall of the hammers, and the cellar under the cells last of all. */
const THEN = ['home', 'village', 'wreck', 'church', 'flood', 'cells', 'sunk', 'wheel', 'out', 'foundry', 'mill', 'crucible', 'night', 'risen', 'bridge', 'pier', 'plea', 'gale', 'ruin', 'sea', 'child', 'song'] as const;
/** What of it had been put in later, as the number it had then, and the version that has it. Everything after it had moved on by one. */
const LATER = [[2, 2], [4, 15], [5, 10], [6, 9], [7, 6]] as const;
/** Until the ninth it began with the evening. Since then that comes back to him after the ship, and it begins with his chains. */
const OPENED = 9, first = (p: Point): Point => p === 'home' ? 'chain' : p;
/** The last one had another name while the story still ended in the deep. Whoever stood there stands before what does as he does now. */
const renamed = (p: unknown) => p === 'song' ? 'keeper' : p;
/** What he takes from the ones he has beaten, in that order. */
export const GIFTS = ['eddy', 'bell', 'chain', 'ember', 'storm'] as const;
/** Whoever has been beaten once he stands there. Each of them is worth one oath. */
const BEATEN: readonly Point[] = ['home', 'flood', 'sunk', 'out', 'gate', 'mill', 'sluice', 'frost', 'ruin', 'sea'];
/** One of the great ones has fallen already. */
export const beaten = (s: Pick<Save, 'reach'>) => BEATEN.some(p => s.reach >= POINTS.indexOf(p));
/** How many oaths he can still give. */
export const owes = (s: Pick<Save, 'reach' | 'oaths'> & { trove?: readonly string[] }, more = 0) => Math.max(0, BEATEN.filter(p => s.reach >= POINTS.indexOf(p)).length + (s.trove ?? []).filter(q => q.endsWith(':word')).length + more - ofLimb(s.oaths, 'all').length);
/** Where the browser keeps it. A page that is only one place to be tried out keeps its own (main.ts). */
export const KEPT = { under: 'kessai-story' };
/** What the first two that the sea lends him were called once. */
const WERE: Readonly<Record<string, Loan>> = { lights: 'harpoons', breaker: 'storm', undertow: 'storm' };
export const FRESH: Readonly<Save> = { lent: [], loan: null, at: 'chain', wave: 0, reach: 0, gifts: [], ultis: ['hand'], chosen: 'hand', arms: ['sword'], arm: 'sword', spare: null, rung: false, roped: false, lit: false, flown: false, spared: null, homed: null, finds: [], stars: [], fires: [], trove: [], oaths: [], ropes: 0, grown: fresh(), purse: 0, iron: 0, lost: null, learned: [], music: .8, voice: .8, fx: .8, shake: true, keys: LAYS[0], finished: 0, hard: 1, run: null, tries: 0, wins: [0, 0, 0], marks: 0, start: 'sword', v: NOW };

/** A place, a point in it and a number, or nothing. */
function mendLost(raw: unknown): Lost | null { const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; return typeof o.place === 'string' && [o.x, o.at, o.n].every(v => typeof v === 'number' && Number.isFinite(v)) && o.n as number > 0 ? { place: o.place as Lost['place'], x: o.x as number, at: o.at as number, n: Math.floor(o.n as number) } : null; }
/** One key for each thing, no key for two, and only those that can be drawn. Otherwise it is as it was in the beginning. Whoever has chosen his keys before there were two blades keeps them, and the next free one is for that. */
function mendKeys(raw: unknown): Keys { const o = { ...(raw && typeof raw === 'object' ? raw : {}) } as Record<string, unknown>; if (o.swap === undefined) o.swap = ['KeyE', 'KeyU', 'KeyQ', 'KeyR', 'KeyT', 'KeyG', 'KeyB', 'KeyH', 'KeyO', 'KeyY'].find(k => !Object.values(o).includes(k)); const all = DEEDS.map(d => o[d]); return all.every(k => typeof k === 'string' && written(k)) && new Set(all).size === all.length ? Object.fromEntries(DEEDS.map(d => [d, o[d]])) as Keys : { ...LAYS[0] }; }

/** Takes whatever was stored, by this version or an older one, and keeps only what makes sense. */
export function mend(raw: unknown): Save {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, part = (v: unknown, d: number) => typeof v === 'number' && v >= 0 && v <= 1 ? v : d, moved = (v: unknown, end = 0) => typeof v !== 'number' ? v : LATER.reduce((n, [since, at]) => (typeof o.v === 'number' ? o.v : 1) < since && n >= at + end ? n + 1 : n, v), count = (v: unknown, top: number) => typeof v === 'number' && Number.isInteger(v) ? Math.max(0, Math.min(top, v)) : 0;
  const old = typeof o.v !== 'number' || o.v < 8, done = old ? count(moved(o.finished, 1), THEN.length) : count(o.finished, 99), here = (n: number): number => POINTS.indexOf(first(renamed(THEN[n]) as Point)), named = (was: unknown): Point | null => { const v = renamed(was) as Point; return !POINTS.includes(v) ? null : typeof o.v !== 'number' || o.v < OPENED ? first(v) : v; };
  const s: Save = {
    at: named(o.at) ?? FRESH.at, wave: count(o.wave, 9), reach: old ? here(count(moved(o.reach), THEN.length - 1)) : named(o.far) ? POINTS.indexOf(named(o.far)!) : count(o.reach, POINTS.length - 1),
    gifts: Array.isArray(o.gifts) ? GIFTS.filter(g => (o.gifts as unknown[]).includes(g)) : [], ultis: ULTIS.filter(u => u === 'hand' || Array.isArray(o.ultis) && o.ultis.includes(u)), chosen: 'hand', lent: LOANS.filter(l => Array.isArray(o.lent) && (o.lent as unknown[]).some(q => q === l || WERE[q as string] === l)), loan: null,
    arms: ARMS.filter(a => a === 'sword' || Array.isArray(o.arms) && o.arms.includes(a)), arm: 'sword', spare: null, finished: !done ? 0 : old && done < THEN.length ? here(done) : POINTS.length,
    rung: o.rung === true, roped: o.roped === true, lit: o.lit === true, flown: o.flown === true, spared: typeof o.spared === 'boolean' ? o.spared : null, homed: typeof o.homed === 'boolean' ? o.homed : null, finds: Array.isArray(o.finds) ? FINDS.filter(f => (o.finds as unknown[]).includes(f)) : [], stars: Array.isArray(o.stars) ? [...new Set(o.stars.filter((q): q is string => typeof q === 'string' && /^[a-z]{2,12}\d$/.test(q)))] : [], fires: Array.isArray(o.fires) ? [...new Set(o.fires.filter((q): q is string => typeof q === 'string' && /^[a-z]{2,12}\d$/.test(q)))] : [], trove: Array.isArray(o.trove) ? [...new Set(o.trove.filter((q): q is string => typeof q === 'string' && KEPT_ID.test(q)))] : [], oaths: Array.isArray(o.oaths) ? fits(o.oaths) : [], ropes: count(o.ropes, 99), grown: mendGrown(o.grown), purse: count(o.purse, 9999999), iron: count(o.iron, 999), lost: mendLost(o.lost), learned: Array.isArray(o.learned) ? LESSONS.filter(l => (o.learned as unknown[]).includes(l)) : [], music: part(o.music, FRESH.music), voice: part(o.voice, FRESH.voice), fx: part(o.fx, FRESH.fx), shake: o.shake !== false, keys: mendKeys(o.keys),
    hard: o.hard === 0 || o.hard === 2 ? o.hard : 1, run: mendRun(o.run), tries: count(o.tries, 99999), wins: [0, 1, 2].map(i => Array.isArray(o.wins) ? count(o.wins[i], 99999) : 0) as Save['wins'], marks: count(o.marks, 999999), start: 'sword', v: NOW,
  };
  if (s.ultis.includes(o.chosen as Ulti)) s.chosen = o.chosen as Ulti; { const l = WERE[o.loan as string] ?? o.loan as Loan; s.loan = s.lent.includes(l) ? l : s.lent[0] ?? null; }
  if (s.arms.includes(o.arm as Arm)) s.arm = o.arm as Arm; s.spare = s.arms.includes(o.spare as Arm) && o.spare !== s.arm ? o.spare as Arm : s.arms.filter(a => a !== s.arm).pop() ?? null; if (ARMS.includes(o.start as Arm) && known(s.marks).includes(o.start as string)) s.start = o.start as Arm;
  if (o.v === 2 && o.at === 'home' && s.reach === POINTS.indexOf('out')) s.finished = POINTS.indexOf('foundry'); // the story ended there then, and nobody wrote it down
  s.reach = Math.max(s.reach, POINTS.indexOf(s.at), Math.min(s.finished, POINTS.length - 1)); if (raw && old) Object.assign(s, { lent: [], loan: null, at: FRESH.at, wave: 0, gifts: [], ultis: ['hand'], chosen: 'hand', arms: ['sword'], arm: 'sword', spare: null, rung: false, roped: false, lit: false, flown: false, spared: null, homed: null, finds: [], stars: [], fires: [], trove: [], oaths: [], ropes: 0, grown: fresh(), purse: 0, iron: 0, lost: null, learned: [] }); return s; // the story is told anew since the eighth: who has played the old one begins at its beginning, and every fight he had reached stays open to him
}
/** Some places (a private window, a framed page) don't allow storing: then it lasts as long as the page does. */
export function load(): Save { try { return mend(JSON.parse((desk ? desk.read() : localStorage.getItem(KEPT.under)) ?? 'null')); } catch { return mend(null); } }
export function store(s: Save) { const all = JSON.stringify({ ...s, far: POINTS[s.reach] }); try { if (desk) desk.write(all); else localStorage.setItem(KEPT.under, all); } catch { /* see above */ } }

/** He has laid it down. From then on nobody stands on the shore any more. */
export const over = (s: Save) => s.finished > POINTS.indexOf('turned');

/** He stands at this point now. */
export function reached(s: Save, at: Point, wave = 0) { const n = POINTS.indexOf(at), by = (p: Point) => n >= POINTS.indexOf(p); s.at = at; s.wave = wave; s.reach = Math.max(s.reach, n); if (by('village')) lends(s, 'harpoons'); if (by('wreck')) lends(s, 'storm'); if (by('home')) win(s, 'eddy'); if (by('church')) lends(s, 'beast'); if (by('flood')) { win(s, 'bell'); win(s, 'chain'); } if (by('out')) win(s, 'chain', 'line'); if (by('risen')) win(s, 'ember'); if (by('shells')) win(s, 'ember', 'shade'); if (by('mill') && !s.arms.includes('shard')) wields(s, 'shard'); if (by('pier') && !s.arms.includes('quill')) wields(s, 'quill'); if (by('gale')) win(s, 'storm'); if (by('sea') && !s.arms.includes('anchor')) wields(s, 'anchor'); store(s); }
/** This one is in his hand now, and what he had is on his back. */
export function wields(s: Save, arm: Arm) { if (!s.arms.includes(arm)) s.arms.push(arm); if (s.arm !== arm) { s.spare = s.arm; s.arm = arm; } }
/** The sea lends him one thing more. The first one he calls for until he wants another. */
export function lends(s: Save, l: Loan) { if (!s.lent.includes(l)) s.lent = LOANS.filter(q => q === l || s.lent.includes(q)); s.loan ??= l; }
/** Something of theirs is his now. */
export function win(s: Save, gift: typeof GIFTS[number], ulti?: Ulti) { if (!s.gifts.includes(gift)) s.gifts.push(gift); if (ulti && !s.ultis.includes(ulti)) s.ultis = ULTIS.filter(u => u === ulti || s.ultis.includes(u)); }
/** A run is over: one more scratch on the wall, and everything he did counts for what he may find from now on. Says what that has opened. */
export function ended(s: Save, r: Run, won: boolean): string[] { const had = known(s.marks); s.marks += marks(r, won); s.tries++; if (won) s.wins[r.hard]++; s.run = null; store(s); return known(s.marks).filter(k => !had.includes(k)); }
