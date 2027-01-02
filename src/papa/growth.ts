// By the fire he looks at what he is, and gives silver for being more: he throws it into the flames, and what they give back is his. Four things of his own, and under them the blade in his hand and his word: what he can make of those hangs somewhere else (vows.ts).
// This file knows what stands where, what it costs and whether he has it; tablet.ts draws it.
import { copy, may, price, STATS, type Grown, type Stat } from './grown';
import type { Loan } from './lent';
import type { Limb } from './sworn';
import type { Purse } from './coins';
import type { Arm, Pad } from './world';
import { ROADS, type Road } from './roads';

export type Row = Stat | 'blade' | 'sea' | 'word' | 'road';
/** For how many ticks he has to hold the key, and for how many for each one after that without letting go. How long the picture takes to come and to go, and how long a row still glows. */
export const GROWTH = { holds: 26, again: 17, comes: 20, goes: 12, glows: 40 } as const;

export class Growth {
  /** Which of his blades lies on the board. To the side he takes up the next one. */ arm: Arm;
  t = 0; pick = 0; since = 0; held = 0; /** Which one grew last, and how long ago. */ grew: Row | null = null; age = 99; going = -1; /** How many he has bought without letting go. */ private chain = 0;
  /** What has just happened: he is more, or he wants to give his word. */ gives: 'grows' | 'word' | 'road' | 'loan' | null = null; /** Which other fire he thinks of. */ road: Road | null; /** What he will ask the sea for. */ loan: Loan | null; /** What is to be heard. */ says: (readonly [name: string, pan: number, level: number, pitch: number])[] = []; /** Ticks since he asked for something he can't have, and since another blade lay there. */ no = 99; turned = 99;
  private was = [true, true, true, true] as readonly boolean[]; private key = true; private away = true;
  readonly rows: readonly Row[];
  constructor(public grown: Grown, readonly purse: Purse, readonly arms: readonly Arm[], /** Whether his word has any place here. */ word: boolean, /** The other fires that burn for him (trove.ts). */ readonly ways: readonly Road[] = [], /** What the sea lends him (lent.ts), and what he asks it for now. */ readonly loans: readonly Loan[] = [], loan: Loan | null = null) { this.arm = arms[0]; this.road = ways[0] ?? null; this.loan = loan ?? loans[0] ?? null; this.rows = [...STATS, 'blade', ...(loans.length ? ['sea'] as const : []), ...(word ? ['word'] as const : []), ...(ways.length ? ['road'] as const : [])]; }
  /** Which page of it he wants to see. */
  get limb(): Limb { return this.row === 'blade' && this.arm !== 'quill' ? this.arm : 'all'; }
  get goal() { return this.road ? ROADS[this.road][0] : ''; }
  get land() { return this.road ? ROADS[this.road][2] : ''; }
  get row() { return this.rows[this.pick]; }
  /** What it costs in silver. Nothing: it can't grow any more, or it isn't bought here. */
  costs(r: Row): number | null { return r !== 'word' && r !== 'road' && r !== 'blade' && r !== 'sea' && may(this.grown, r) ? price(this.grown) : null; }
  has(r: Row) { const c = this.costs(r); return r === 'word' || r === 'road' || r === 'blade' || r === 'sea' && this.loans.length > 1 || !!c && this.purse.have >= c; }
  get open() { return this.going >= 0 ? Math.max(0, 1 - this.going / GROWTH.goes) : Math.min(1, this.t / GROWTH.comes); }
  get shut() { return this.going >= GROWTH.goes; }
  get part() { return Math.min(1, this.held / (this.chain ? GROWTH.again : GROWTH.holds)); }
  /** What he would be with one more of it. */
  next(r: Row): Grown { const g = copy(this.grown); if (r !== 'word' && r !== 'road' && r !== 'blade' && r !== 'sea') g.stats[r]++; return g; }
  /** Another one of what the sea has. */
  private calls(by: number) { if (this.loans.length < 2) return; this.loan = this.loans[(this.loans.indexOf(this.loan!) + by + this.loans.length) % this.loans.length]; this.turned = 0; this.held = 0; this.key = true; this.gives = 'loan'; this.says.push(['lentnext', 0, .8, .94 + this.loans.indexOf(this.loan) * .12]); }
  tick(p: Pad) {
    this.says = []; this.gives = null; this.t++; this.since++; this.age++; this.no++; this.turned++; if (this.going >= 0) { this.going++; return; }
    const now = [p.z < -.5, p.z > .5, p.x < -.5, p.x > .5], way = now.map((on, i) => on && !this.was[i]), leaves = p.jump || p.guard || p.rage; this.was = now; if (!p.attack) { this.key = false; this.chain = 0; } if (!leaves) this.away = false; if (this.t < GROWTH.comes) return;
    if (way[0] || way[1]) { this.pick = (this.pick + (way[0] ? -1 : 1) + this.rows.length) % this.rows.length; this.since = 0; this.held = 0; this.key = p.attack; this.says.push(['mmove', 0, .9, 1]); }
    if ((way[2] || way[3]) && this.row === 'road') { if (this.ways.length > 1) { const i = this.ways.indexOf(this.road!); this.road = this.ways[(i + (way[2] ? -1 : 1) + this.ways.length) % this.ways.length]; this.turned = 0; this.held = 0; this.key = p.attack; this.says.push(['mmove', 0, .9, 1.2]); } }
    else if ((way[2] || way[3]) && this.row === 'sea') this.calls(way[2] ? -1 : 1);
    else if ((way[2] || way[3]) && this.arms.length > 1) { const i = this.arms.indexOf(this.arm); this.arm = this.arms[(i + (way[2] ? -1 : 1) + this.arms.length) % this.arms.length]; this.turned = 0; this.held = 0; this.key = p.attack; this.says.push(['mmove', 0, .9, 1.2]); }
    if (leaves && !this.away) { this.going = 0; this.says.push(['mback', 0, .8, 1]); return; }
    if (!p.attack || this.key) { this.held = Math.max(0, this.held - 3); return; } const r = this.row;
    if (r === 'word' || r === 'blade') { this.gives = 'word'; this.key = true; this.says.push(['mpick', 0, .8, 1]); return; }
    if (r === 'sea' && this.loans.length > 1) { this.key = true; this.calls(1); return; }
    if (!this.has(r)) { this.key = true; this.held = 0; this.no = 0; this.says.push(['mback', 0, .6, .8]); return; }
    if (r === 'road') { if (this.held++ % 9 === 0) this.says.push(['cloth', 0, .4, .8 + this.part * .3]); if (this.part < 1) return; this.held = 0; this.key = true; this.gives = 'road'; this.says.push(['eburst', 0, .6, .7]); return; }
    if (this.held++ % 7 === 0) this.says.push(['coin', .2, .4, .9 + this.part * .5]); if (this.part < 1) return;
    this.purse.pays(this.costs(r)!); this.grown = this.next(r); this.held = 0; this.chain++; this.grew = r; this.age = 0; this.gives = 'grows'; this.says.push(['purse', .2, .6, 1.2], ['eburst', .2, .35, 1.3], ['beat', 0, .8, 1]);
  }
}
