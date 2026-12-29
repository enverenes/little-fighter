// By the fire he gives his word. Over the water hangs what he once made out of driftwood and floats for her cradle: every float is something he could be able to do, and each word he gives makes one of them burn.
// What he does with it: he looks from one to the other, sees himself do it in the great float below, and holds the key until his word is given. Nobody can take it back. This file knows what hangs where and what he may have; boughs.ts draws it.
import type { Oath } from './sworn';
import type { Pad } from './world';

/** A float: where it hangs, what has to be sworn before it, or that one of the great ones must have fallen first. */
export interface Float { readonly id: Oath; readonly x: number; readonly y: number; readonly after?: Oath; readonly first?: true }
export const FLOATS: readonly Float[] = [
  { id: 'breath', x: 34, y: 28 }, { id: 'counter', x: 34, y: 51, after: 'breath' }, { id: 'edge', x: 67, y: 28 }, { id: 'great', x: 67, y: 51, after: 'edge', first: true },
  { id: 'heavy', x: 100, y: 28 }, { id: 'split', x: 100, y: 51, after: 'heavy' }, { id: 'edge2', x: 84, y: 79, after: 'split' }, { id: 'life', x: 133, y: 28 }, { id: 'life2', x: 133, y: 51, after: 'life' }, { id: 'turned', x: 165, y: 28 }, { id: 'steady', x: 165, y: 51, after: 'turned' },
];
/** For how many ticks he has to hold the key, how fast it is lost again if he lets go, how long the board takes to come and to go, and how long he has to look at a float that has just caught. */
export const VOWS = { holds: 78, loses: 3, comes: 34, goes: 22, looks: 46 } as const;
const cut = (p: Pad) => [p.x < -.5, p.x > .5, p.z < -.5, p.z > .5] as const;

export class Vows {
  t = 0; /** The float he looks at, and since when. */ pick: Float; since = 0; /** How long he has been holding the key. */ held = 0; /** Ticks since the last one caught, and which it was. */ caught = -1; last: Oath | null = null;
  /** Ticks since he turned away. */ going = -1; /** What is to be heard: a name, where, how loud, how high. */ says: (readonly [name: string, pan: number, level: number, pitch: number])[] = []; /** What he has just sworn. */ gives: Oath | null = null;
  private was = [true, true, true, true] as readonly boolean[]; private key = true; private away = true; private ready = false;
  constructor(readonly sworn: Oath[], /** How many words he can still give. */ public owes: number, /** One of the great ones has fallen. */ private readonly beaten: boolean) { this.pick = FLOATS.find(f => f.id === 'heavy' && this.state(f) === 'open') ?? FLOATS.find(f => this.state(f) === 'open') ?? FLOATS[3]; }
  state(f: Float): 'lit' | 'open' | 'far' { return this.sworn.includes(f.id) ? 'lit' : f.first && !this.beaten || f.after && !this.sworn.includes(f.after) ? 'far' : 'open'; }
  /** He could give his word for this one. */
  get may() { return this.owes > 0 && this.state(this.pick) === 'open' && this.going < 0; }
  /** 0 to 1: how far his word is given. */
  get part() { return this.held / VOWS.holds; }
  /** How much of the board is there. */
  get open() { return this.going >= 0 ? Math.max(0, 1 - this.going / VOWS.goes) : Math.min(1, this.t / VOWS.comes); }
  get shut() { return this.going >= VOWS.goes; }
  private say(name: string, x: number, level = 1, pitch = 1) { this.says.push([name, x / 160 - 1, level, pitch]); }
  /** To the nearest one on that side. */
  private looks(dx: number, dy: number) {
    let best: Float | null = null, far = Infinity; for (const f of FLOATS) { const x = f.x - this.pick.x, y = f.y - this.pick.y, on = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (f === this.pick || on < 12 || off > on * 1.2) continue; const d = on + off * 1.6; if (d < far) { far = d; best = f; } }
    if (!best) return; this.pick = best; this.since = 0; this.held = 0; this.say('mmove', best.x, .9); this.say('frise', best.x, .35);
  }
  tick(p: Pad) {
    this.says = []; this.gives = null; this.t++; this.since++; if (this.caught >= 0) this.caught++; if (this.going >= 0) { this.going++; return; }
    const now = cut(p), way = now.map((on, i) => on && !this.was[i]), leaves = p.jump || p.guard || p.rage; this.was = now; if (!p.attack) { this.key = false; } if (!leaves) this.away = false; if (this.t < VOWS.comes) return;
    if (!this.held) for (const [i, [dx, dy]] of ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).entries()) if (way[i]) { this.looks(dx, dy); break; }
    if (leaves && !this.away && !this.held) { this.going = 0; this.say('mback', 160, .8); return; }
    if (p.attack && !this.key && this.may) {
      if (!this.held) { this.say('mpick', this.pick.x, .6); this.say('eglow', this.pick.x, .5); this.ready = true; } this.held++;
      if (this.held % 11 === 5) this.say('chime', 160 + (this.pick.x - 160) * this.part, .5, .75 + this.part * .6); if (this.held === VOWS.holds - 14) this.say('seabreath', 250, .9);
      if (this.held >= VOWS.holds) { this.held = 0; this.key = true; this.owes--; this.sworn.push(this.pick.id); this.gives = this.last = this.pick.id; this.caught = 0; this.say('plamp', this.pick.x, 1.2); this.say('beat', this.pick.x, .8); this.say('glass', this.pick.x, .5); this.say('qrope', this.pick.x, .6); }
    } else if (this.held > 0) { this.held = Math.max(0, this.held - VOWS.loses); if (this.ready) { this.ready = false; this.say('suck', this.pick.x, .4); } }
  }
}
