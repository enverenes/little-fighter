// The run. The story is over, but the deal is not: whenever he falls, he wakes in his cell again, with one more scratch on the wall, and the way out is another one.
// Rules only: which way there is, who waits on it, what he can take, and what stays open for good. What a scar does in a fight is in scars.ts.
import type { Hard } from './hard';
import type { Small, Who } from './moves';
import type { Sign } from './signs';
import type { Ulti } from './ulti';
import type { Arm, Place, Wave } from './world';

export type Land = 'shore' | 'ship' | 'gaol' | 'forge' | 'span' | 'sea';
export type Gift = 'bell' | 'chain' | 'ember' | 'storm';
/** A scar: when something happens to him, something happens to them. */
export const WHENS = ['fall', 'last', 'hurt', 'parry', 'roll'] as const;
export const WHATS = ['life', 'rage', 'bolt', 'fire', 'ring', 'iron'] as const;
export type When = typeof WHENS[number]; export type What = typeof WHATS[number];
/** Plain things that only make him more of what he is. */
export const MORES = ['heart', 'edge', 'hide', 'wing', 'breath'] as const;
export type More = typeof MORES[number];
export type Prize = { k: 'scar'; when: When; what: What } | { k: 'more'; of: More } | { k: 'arm'; arm: Arm } | { k: 'gift'; gift: Gift; lose?: Gift } | { k: 'ulti'; ulti: Ulti };
/** What waits at the end of a street. */
export type Give = 'scar' | 'arm' | 'heart' | 'ulti';
/** `grim`: somebody is on it who is worth two rewards. */
/** `other`: not its keeper waits there, but somebody the father has met on the way. */
export interface Way { land: Land; gives: Give; grim: boolean; other?: boolean }
export interface Scar { when: When; what: What; n: number }
export interface Run {
  seed: number;
  /** How many lands lie behind him, and whether he stands before the keeper of this one. */
  layer: number; lair: boolean; way: Way | null; been: Land[];
  hp: number; most: number; rage: number; arm: Arm; /** What he carries on his back. */ spare?: Arm | null; gifts: Gift[]; ulti: Ulti; scars: Scar[]; more: Record<More, number>;
  /** Fights he has won, and keepers. */
  fights: number; keepers: number;
  /** What could be found when he set out, and the easiest level he has fought on since. */
  known: string[]; hard: Hard;
}

interface Ground { street: Place; lair: Place; keeper: Who; other?: Who; gift?: Gift; kin: Partial<Record<Small, number>> }
/** Five lands and the sea. `kin`: who lives there, and how often one meets them. */
export const LANDS: Record<Land, Ground> = {
  shore: { street: 'village', lair: 'church', keeper: 'giant', gift: 'bell', kin: { fisher: 5, hound: 4, whaler: 3, bearer: 2 } },
  ship: { street: 'wreck', lair: 'wreck', keeper: 'mender', kin: { fisher: 5, hound: 3, whaler: 2, wretch: 3, bearer: 2 } },
  gaol: { street: 'cells', lair: 'wheel', keeper: 'morrow', other: 'yoke', gift: 'chain', kin: { wretch: 5, jailer: 5, hound: 2, bearer: 2 } },
  forge: { street: 'foundry', lair: 'crucible', keeper: 'sevrin', other: 'stoker', gift: 'ember', kin: { ladler: 4, husk: 3, fisher: 3, jailer: 2 } },
  span: { street: 'bridge', lair: 'pier', keeper: 'veyra', gift: 'storm', kin: { shrike: 5, warden: 4, fisher: 2, bearer: 2 } },
  sea: { street: 'sea', lair: 'deep', keeper: 'twin', kin: { lurer: 5, echo: 4, shrike: 2, husk: 1, warden: 2, bearer: 1 } },
};
export const LAYERS = 5;
/** What each of them is worth in a fight, and who may turn up far from home. A light under the water needs water. */
const WEIGHT: Record<Small, number> = { fisher: 1, hound: 1, wretch: .7, whaler: 1.5, shrike: 1.6, jailer: 1.8, ladler: 2, lurer: 2, listener: 1.6, mower: 1.6, warden: 2.4, echo: 3, bearer: 3, husk: 3 };
const ROAMS: readonly Small[] = ['fisher', 'hound', 'whaler', 'bearer', 'jailer', 'wretch', 'ladler', 'husk', 'shrike', 'warden'];
/** How much a fight weighs: for each layer its first, second and third. */
const HEAVY: readonly (readonly [number, number, number])[] = [[3.8, 6, 8.2], [7.4, 10.4, 13.6], [10.6, 14.4, 18.4], [13.4, 17.8, 22.4], [15, 20, 25]];
/** Where the street closes behind him, on a long street and in the ship. */
const SPOTS = [400, 860, 1320] as const, ABOARD = [330, 760, 1190] as const;
/** How much of its life a keeper has when it is met this early, and how deep its blows go. The last ones of the story were made to be met last, so they give a little more. */
export const FORCE = [.5, .62, .76, .9, 1] as const, TAME = [.68, .78, .88, 1, 1] as const, SOFT: Partial<Record<Land, number>> = { span: .78, forge: .86 };
/** The two who only wait between the chapters of the story have more to give here. */
export const FIRM = 1.35;
/** Two of the powers fit on him at the same time. */
export const WORN = 2;

/** The same numbers for the same run, wherever they are asked for. */
export class Dice {
  private s: number;
  constructor(seed: number, salt = 0) { this.s = (seed * 2654435 + salt * 7919 + 101) >>> 0; for (let i = 0; i < 4; i++) this.roll(); }
  roll() { this.s = (this.s * 1664525 + 1013904223) >>> 0; return this.s / 4294967296; }
  pick<T>(l: readonly T[]): T { return l[Math.floor(this.roll() * l.length)]; }
  mix<T>(l: readonly T[]): T[] { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.roll() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
  /** One key of a table, the heavier the likelier. */
  weigh<K extends string>(t: Partial<Record<K, number>>): K { const e = Object.entries(t) as [K, number][]; let r = this.roll() * e.reduce((a, [, n]) => a + n, 0); for (const [k, n] of e) if ((r -= n) < 0) return k; return e[0][0]; }
}

/* ---------- what stays ---------- */
/** What he finds from the beginning on, and what opens after so many marks: one for every fight he won, three for every keeper, ten for getting to the end. */
const FIRST: readonly string[] = ['shore', 'gaol', 'forge', 'span', 'fall', 'last', 'hurt', 'life', 'rage', 'bolt', 'heart', 'edge', 'sword', 'shard'];
export const TROVE: readonly { at: number; opens: string; sign: Sign }[] = [
  { at: 6, opens: 'parry', sign: 'turned' }, { at: 13, opens: 'ship', sign: 'ship' }, { at: 21, opens: 'fire', sign: 'ember' }, { at: 30, opens: 'quill', sign: 'quill' }, { at: 41, opens: 'ring', sign: 'bell' }, { at: 53, opens: 'hide', sign: 'hide' },
  { at: 67, opens: 'roll', sign: 'roll' }, { at: 83, opens: 'third', sign: 'third' }, { at: 101, opens: 'anchor', sign: 'anchor' }, { at: 121, opens: 'iron', sign: 'feathers' }, { at: 143, opens: 'wing', sign: 'wing' }, { at: 167, opens: 'breath', sign: 'breath' },
];
export const known = (marks: number) => [...FIRST, ...TROVE.filter(t => marks >= t.at).map(t => t.opens)];
export const marks = (r: Run, won: boolean) => r.fights + r.keepers * 3 + (won ? 10 : 0);

export const setOut = (seed: number, had: number, arm: Arm, hard: Hard = 1): Run => ({ seed: seed >>> 0, layer: 0, lair: false, way: null, been: [], hp: 100, most: 100, rage: 30, arm, gifts: [], ulti: 'hand', scars: [], more: { heart: 0, edge: 0, hide: 0, wing: 0, breath: 0 }, fights: 0, keepers: 0, known: known(had), hard });

/* ---------- the way ---------- */
/** Two ways out of here, and only one into the sea. When a single land is left, two ways lead there, with something else on each. */
export function ways(r: Run): Way[] {
  const d = new Dice(r.seed, 10 + r.layer); if (r.layer >= LAYERS - 1) return [{ land: 'sea', gives: 'heart', grim: false }];
  const left = d.mix((['shore', 'ship', 'gaol', 'forge', 'span'] as const).filter(l => r.known.includes(l) && !r.been.includes(l))), lands = left.length > 1 ? left.slice(0, 2) : [left[0], left[0]], gives = d.mix(r.known.filter(k => ['shard', 'quill', 'anchor'].includes(k)).length && r.layer < 3 ? ['scar', 'arm', 'heart', 'ulti'] as const : ['scar', 'heart', 'ulti'] as const), grim = d.roll() < .62 ? Math.floor(d.roll() * 2) : -1;
  return lands.map((land, i) => ({ land, gives: gives[i], grim: r.layer > 0 && i === grim, ...(LANDS[land].other && new Dice(r.seed, 70 + r.layer * 2 + i).roll() < .5 ? { other: true } : {}) }));
}
/** Who comes out of the ground in this street, fight by fight. */
export function street(r: Run): Wave[] {
  const w = r.way!, d = new Dice(r.seed, 40 + r.layer), land = LANDS[w.land], own = w.land === 'sea' ? land.kin : { ...land.kin }, spots = w.land === 'ship' ? ABOARD : SPOTS;
  return spots.map((at, i) => {
    const foes: [number, number, number, Small, boolean?][] = [], far = r.layer * .1 + i * .04; let left = HEAVY[r.layer][i], after = 0, side = d.roll() < .5 ? 1 : -1, crowd = 0;
    if (w.grim && i === spots.length - 1) { const who = d.pick((Object.keys(own) as Small[]).filter(k => !/^(wretch|hound|lurer|shrike)$/.test(k))); foes.push([side * 190, 36, 0, who, true]); left -= WEIGHT[who] * 1.8; side = -side; after = 60; crowd = 1; }
    while (left > .45) {
      let who = d.roll() < far ? d.pick(ROAMS) : d.weigh(own); for (let k = 0; k < 6 && WEIGHT[who] > left + .5; k++) who = d.weigh(own); if (WEIGHT[who] > left + .6) who = d.roll() < .5 ? 'fisher' : 'hound';
      foes.push([Math.round(side * (110 + d.roll() * 145)), Math.round(12 + d.roll() * 50), Math.round(after), who]); left -= WEIGHT[who]; side = d.roll() < .72 ? -side : side;
      if (++crowd >= 2 + Math.floor(r.layer / 2) + (i > 1 ? 1 : 0)) { crowd = 0; after += 250 + d.roll() * 90; } else after += 16 + d.roll() * 40; // they come in troops
    }
    return { at, foes };
  });
}

/* ---------- what he can take ---------- */
const lights = (r: Run) => r.known.includes('third') ? 3 : 2;
/** Scars and plain things he could be given now, never the same twice in one row. */
function scars(r: Run, d: Dice, n: number): Prize[] {
  const all: Prize[] = [], whens = WHENS.filter(k => r.known.includes(k)), whats = WHATS.filter(k => r.known.includes(k)), mores = (['edge', 'hide', 'wing', 'breath'] as const).filter(k => r.known.includes(k) && (k !== 'breath' || !r.more.breath) && r.more[k] < 3);
  for (let guard = 0; all.length < n && guard < 60; guard++) {
    if (mores.length && d.roll() < .26) { const of = d.pick(mores); if (!all.some(p => p.k === 'more' && p.of === of)) all.push({ k: 'more', of }); continue; }
    const again = r.scars.filter(s => s.n < 3), s = again.length && d.roll() < .34 ? d.pick(again) : { when: d.pick(whens), what: d.pick(whats) };
    if (r.scars.some(q => q.when === s.when && q.what === s.what && q.n > 2) || all.some(p => p.k === 'scar' && (p.what === s.what || p.when === s.when && whens.length > 3))) continue; all.push({ k: 'scar', when: s.when, what: s.what });
  }
  return all;
}
/** What lies on the street after its fight number `i`. Nothing after the first ones, except right at the beginning. */
export function offers(r: Run, i: number): Prize[] {
  const d = new Dice(r.seed, 100 + r.layer * 10 + i), last = i === 2; if (!last) return i === 1 || r.layer === 0 ? scars(r, d, lights(r) + (r.layer ? 0 : 1)).slice(0, 3) : [];
  const g = r.way!.gives; if (g === 'scar') return scars(r, d, 3);
  if (g === 'heart') return [{ k: 'more', of: 'heart' }];
  if (g === 'ulti') return d.mix((['hand', 'line', 'shade'] as const).filter(u => u !== r.ulti)).map(ulti => ({ k: 'ulti', ulti }));
  const arms = (['sword', 'shard', 'quill', 'anchor'] as const).filter(a => a !== r.arm && r.known.includes(a)), others = arms.filter(a => a !== r.spare); return d.mix(others.length ? others : arms).slice(0, 2).map(arm => ({ k: 'arm', arm }));
}
/** What the keeper of a land leaves behind: its power, or something for the way. */
export function spoils(r: Run): Prize[] {
  const d = new Dice(r.seed, 200 + r.layer), land = LANDS[r.way!.land], free = (['bell', 'chain', 'ember', 'storm'] as const).filter(g => !r.gifts.includes(g)), gift = land.gift && free.includes(land.gift) ? land.gift : d.pick(free);
  return [{ k: 'gift', gift, ...(r.gifts.length >= WORN ? { lose: r.gifts[0] } : {}) }, { k: 'more', of: 'heart' }, ...scars(r, d, 1)];
}
/** He has taken it. Only the bookkeeping: what it changes in the fight is up to the world. */
export function take(r: Run, p: Prize) {
  if (p.k === 'scar') { const s = r.scars.find(q => q.when === p.when && q.what === p.what); if (s) s.n = Math.min(3, s.n + 1); else r.scars.push({ when: p.when, what: p.what, n: 1 }); }
  else if (p.k === 'more') { r.more[p.of]++; if (p.of === 'heart') r.most += 20; }
  else if (p.k === 'arm') { r.spare = r.arm; r.arm = p.arm; r.more.edge++; } // it is freshly ground, and what he had goes on his back
  else if (p.k === 'gift') { r.gifts = [...r.gifts.filter(g => g !== p.lose), p.gift].slice(-WORN); }
  else r.ulti = p.ulti;
}
/** One street or one keeper is behind him. Says whether that was the last. */
export function onward(r: Run, hp: number, rage: number): boolean {
  r.hp = Math.max(1, Math.round(hp)); r.rage = Math.round(rage);
  if (!r.lair) { r.lair = true; return false; }
  r.keepers++; r.been.push(r.way!.land); r.layer++; r.lair = false; r.way = r.layer === LAYERS - 1 ? ways(r)[0] : null; return r.layer >= LAYERS;
}

/* ---------- how all of it looks ---------- */
const WHEN: Record<When, Sign> = { fall: 'skull', last: 'four', hurt: 'drop', parry: 'turned', roll: 'roll' }, WHAT: Record<What, Sign> = { life: 'heart', rage: 'rage', bolt: 'storm', fire: 'ember', ring: 'bell', iron: 'feathers' };
/** The signs of something he can take, from left to right, and how strong it would be then. */
export function signsOf(p: Prize, r?: Run): { signs: Sign[]; n: number } {
  if (p.k === 'scar') return { signs: [WHEN[p.when], 'then', WHAT[p.what]], n: (r?.scars.find(s => s.when === p.when && s.what === p.what)?.n ?? 0) + 1 };
  if (p.k === 'more') return { signs: p.of === 'heart' ? ['heart', 'up'] : p.of === 'edge' ? ['attack', 'up'] : [p.of], n: p.of === 'heart' || p.of === 'breath' ? 0 : (r?.more[p.of] ?? 0) + 1 };
  if (p.k === 'arm') return { signs: [p.arm, 'up'], n: 0 };
  if (p.k === 'gift') return { signs: p.lose ? [p.gift, 'swap', p.lose] : [p.gift], n: 0 };
  return { signs: [p.ulti], n: 0 };
}
export const giveSign = (g: Give): Sign => ({ scar: 'scar', arm: 'attack', heart: 'heart', ulti: 'rage' } as const)[g];

/* ---------- kept from one day to the next ---------- */
/** Takes what was stored of a run and gives it back only if all of it makes sense. */
export function mendRun(raw: unknown): Run | null {
  const o = raw as Run; if (!o || typeof o !== 'object') return null;
  const n = (v: unknown, lo: number, hi: number) => typeof v === 'number' && v >= lo && v <= hi, one = (v: unknown, l: readonly string[]) => typeof v === 'string' && l.includes(v), list = (v: unknown, l: readonly string[]) => Array.isArray(v) && v.every(x => one(x, l)), lands = Object.keys(LANDS), arms = ['sword', 'shard', 'quill', 'anchor'];
  const ok = n(o.seed, 0, 4294967295) && n(o.layer, 0, LAYERS - 1) && Number.isInteger(o.layer) && typeof o.lair === 'boolean' && list(o.been, lands) && n(o.hp, 1, 999) && n(o.most, 100, 999) && n(o.rage, 0, 100) && one(o.arm, arms) && (o.spare === undefined || o.spare === null || one(o.spare, arms) && o.spare !== o.arm) && list(o.gifts, ['bell', 'chain', 'ember', 'storm']) && one(o.ulti, ['hand', 'line', 'shade'])
    && Array.isArray(o.scars) && o.scars.every(s => s && one(s.when, WHENS) && one(s.what, WHATS) && n(s.n, 1, 3)) && !!o.more && MORES.every(m => n(o.more[m], 0, 99)) && n(o.fights, 0, 99) && n(o.keepers, 0, 9) && Array.isArray(o.known) && o.known.every(k => typeof k === 'string') && n(o.hard, 0, 2) && Number.isInteger(o.hard)
    && (o.way === null ? !o.lair : !!o.way && one(o.way.land, lands) && one(o.way.gives, ['scar', 'arm', 'heart', 'ulti']) && typeof o.way.grim === 'boolean' && (o.way.other === undefined || o.way.other === true && !!LANDS[o.way.land].other));
  return ok ? o : null;
}
