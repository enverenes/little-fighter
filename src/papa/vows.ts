// By the fire he gives his word. Over the water hangs what he once made out of driftwood and floats for her cradle: every float is something he could be able to do, and each word he gives makes one of them burn.
// Two hang across from each other on every piece of wood, and the one he doesn't take goes out. What he does with it: he looks from one to the other, sees himself do it in the great float below, and holds the key until his word is given. Only with a new rope can he hang all of it anew. What belongs to one of his blades costs no word: for that he gives iron.
// This file knows what hangs where and what he may have; boughs.ts draws it.
import { across, FORKS, IRON, ofLimb, type Limb, type Oath } from './sworn';
import type { Pad } from './world';

/** A float: where it hangs, on which piece of wood, and on which side of it. */
export interface Float { readonly id: Oath; readonly x: number; readonly y: number; readonly fork: typeof FORKS[number]; readonly side: 0 | 1 }
/** Where the pieces of wood hang, one beside and one below the other, and how far to each side of the middle its floats do. */
export const WOOD = { x: [34, 100, 165], y: [23, 67], half: 16, low: 17 } as const;
export const FLOATS: readonly Float[] = FORKS.flatMap(f => f.sides.map((id, side) => ({ id, x: WOOD.x[f.col] + (side ? WOOD.half : -WOOD.half), y: WOOD.y[f.row] + WOOD.low, fork: f, side: side as 0 | 1 })));
export const LIMBS: readonly Limb[] = ['all', 'sword', 'anchor', 'shard'];
/** For how many ticks he has to hold the key, how fast it is lost again if he lets go, how long the board takes to come and to go, and how long he has to look at a float that has just caught. */
export const VOWS = { holds: 78, unties: 100, loses: 3, comes: 34, goes: 22, looks: 46 } as const;
const cut = (p: Pad) => [p.x < -.5, p.x > .5, p.z < -.5, p.z > .5] as const;

export class Vows {
  t = 0; /** The float he looks at, and since when. */ pick: Float; since = 0; /** How long he has been holding the key. */ held = 0; /** Ticks since the last one caught, and which it was. */ caught = -1; last: Oath | null = null;
  /** Ticks since he turned away. */ going = -1; /** What is to be heard: a name, where, how loud, how high. */ says: (readonly [name: string, pan: number, level: number, pitch: number])[] = []; /** What he has just sworn. */ gives: Oath | null = null;
  /** Which piece he looks at, since when, and how long he has been taking it all down. */ limb: Limb = 'all'; turned = 999; untied = 0; /** He has just taken all of it down. */ undoes = false;
  private was = [true, true, true, true] as readonly boolean[]; private key = true; private away = true; private ready = false; private next = true; private rope = true;
  constructor(readonly sworn: Oath[], /** How many words he can still give. */ public owes: number, /** What there is to be seen: a piece for each of his blades. */ readonly limbs: readonly Limb[] = LIMBS, /** What he has been given on his way. */ private readonly gifts: ReadonlySet<string> = new Set(['chain', 'ember']), /** So many new ropes he has. */ public ropes = 0, /** The iron he carries. */ readonly purse: { iron: number } = { iron: 0 }, /** Where he looks first. */ limb: Limb = 'all') { this.limb = limbs.includes(limb) ? limb : 'all'; this.pick = this.first(); }
  /** What the next thing on this page costs him in iron. On the first page nothing: there he gives his word. */
  get iron() { return this.limb === 'all' ? 0 : IRON[Math.min(IRON.length - 1, ofLimb(this.sworn, this.limb).length)]; }
  /** Whether he has what the next one costs. */
  get rich() { return this.limb === 'all' ? this.owes > 0 : this.purse.iron >= this.iron; }
  /** What hangs there now. */
  get floats() { return FLOATS.filter(f => f.fork.limb === this.limb); }
  private first() { const l = this.floats; return l.find(f => this.state(f) === 'open') ?? l.find(f => this.state(f) === 'lit') ?? l[0]; }
  /** Lit: he can do it. Open: he could give his word for it. Shut: he gave it for the one across. Far: not yet. */
  state(f: Float): 'lit' | 'open' | 'shut' | 'far' {
    if (this.sworn.includes(f.id)) return 'lit'; if (this.sworn.includes(across(f.id)!)) return 'shut'; const k = f.fork; if ('gift' in k && !this.gifts.has(k.gift)) return 'far';
    return k.row && !FORKS.some(g => g.limb === k.limb && g.col === k.col && !g.row && g.sides.some(o => this.sworn.includes(o))) ? 'far' : 'open';
  }
  /** He could give his word for this one. */
  get may() { return this.rich && this.state(this.pick) === 'open' && this.going < 0; }
  /** 0 to 1: how far his word is given. */
  get part() { return this.held / VOWS.holds; }
  /** How much of the board is there. */
  get open() { return this.going >= 0 ? Math.max(0, 1 - this.going / VOWS.goes) : Math.min(1, this.t / VOWS.comes); }
  get shut() { return this.going >= VOWS.goes; }
  private say(name: string, x: number, level = 1, pitch = 1) { this.says.push([name, x / 160 - 1, level, pitch]); }
  /** To the nearest one on that side. */
  private looks(dx: number, dy: number) {
    let best: Float | null = null, far = Infinity; for (const f of this.floats) { const x = f.x - this.pick.x, y = f.y - this.pick.y, on = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (f === this.pick || on < 12 || off > on * 1.2) continue; const d = on + off * 1.6; if (d < far) { far = d; best = f; } }
    if (!best) return; this.pick = best; this.since = 0; this.held = 0; this.say('mmove', best.x, .9); this.say('frise', best.x, .35);
  }
  tick(p: Pad) {
    this.says = []; this.gives = null; this.undoes = false; this.t++; this.turned++; this.since++; if (this.caught >= 0) this.caught++; if (this.going >= 0) { this.going++; return; }
    const now = cut(p), way = now.map((on, i) => on && !this.was[i]), leaves = p.jump || p.guard; this.was = now; if (!p.attack) { this.key = false; } if (!leaves) this.away = false; if (!p.swap && this.t >= VOWS.comes) this.next = false; if (!p.rage) this.rope = false; if (this.t < VOWS.comes) return;
    if (p.swap && !this.next && !this.held && this.limbs.length > 1) { this.next = true; this.limb = this.limbs[(this.limbs.indexOf(this.limb) + 1) % this.limbs.length]; this.pick = this.first(); this.since = 0; this.turned = 0; this.say('mmove', 100, .9, .8); this.say('qrope', 100, .5); return; }
    if (p.rage && !this.rope && this.ropes > 0 && this.sworn.length) { if (this.untied++ % 16 === 0) this.say('qrope', 100, .35, .8 + this.untied / 160); if (this.untied >= VOWS.unties) { this.untied = 0; this.rope = true; this.owes += ofLimb(this.sworn, 'all').length; for (const l of LIMBS) if (l !== 'all') this.purse.iron += IRON.slice(0, ofLimb(this.sworn, l).length).reduce((n, i) => n + i, 0); this.sworn.length = 0; this.ropes--; this.undoes = true; this.caught = -1; this.last = null; this.pick = this.first(); this.since = 0; this.say('glass', 100, .8); this.say('qrope', 100, 1); } return; } if (this.untied) this.untied = Math.max(0, this.untied - VOWS.loses);
    if (!this.held) for (const [i, [dx, dy]] of ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).entries()) if (way[i]) { this.looks(dx, dy); break; }
    if (leaves && !this.away && !this.held) { this.going = 0; this.say('mback', 160, .8); return; }
    if (p.attack && !this.key && this.may) {
      if (!this.held) { this.say('mpick', this.pick.x, .6); this.say('eglow', this.pick.x, .5); this.ready = true; } this.held++;
      if (this.held % 11 === 5) this.say('chime', 160 + (this.pick.x - 160) * this.part, .5, .75 + this.part * .6); if (this.held === VOWS.holds - 14) this.say('seabreath', 250, .9);
      if (this.held >= VOWS.holds) { this.held = 0; this.key = true; if (this.limb === 'all') this.owes--; else { this.purse.iron -= this.iron; this.say('clack', this.pick.x, .8, .8); this.say('anvil', this.pick.x, .6); } this.sworn.push(this.pick.id); this.gives = this.last = this.pick.id; this.caught = 0; this.say('plamp', this.pick.x, 1.2); this.say('beat', this.pick.x, .8); this.say('glass', this.pick.x, .5); this.say('qrope', this.pick.x, .6); }
    } else if (this.held > 0) { this.held = Math.max(0, this.held - VOWS.loses); if (this.ready) { this.ready = false; this.say('suck', this.pick.x, .4); } }
  }
}
