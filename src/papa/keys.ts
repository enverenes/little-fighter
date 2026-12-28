// The doors of the prison have no locks. They hang on chains, two on each, and when the one goes up the other one comes down. Whoever has the keys there lifts them, and it turns.
// A jailer who sees him does that at once: he shuts the door between the two of them, and that opens another one. Whoever knows it lets himself be seen.
import type { Land, Slab } from './land';
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** A door: where it hangs, on which floor, how high it is, whether it is up at first, and on which chain it hangs. In units. */
export interface Door { readonly x: number; readonly at: number; readonly h: number; readonly up: boolean; readonly chain: number }
/** How thick a door is, how fast it goes up and comes down, how long its chain rattles before it does, how long the arm is tired that has lifted the keys, how far and how high he who has them sees, and how long a door stays up that hangs alone. */
export const DOOR = { thick: 14, rises: 5.4, falls: 4.2, rattles: 20, tires: 250, sees: 470, storey: 128, stays: 300, gate: 9 } as const;
const CRUSH: Hit = { dmg: 10, from: 0, to: 0, depth: 0, push: 6, lift: 2.4, stop: 7, shake: 6, breaks: true }, FELLS: Hit = { ...CRUSH, dmg: 60 };

/** It goes up into the stone over it: only what hangs out of it is in the way. */
export function hangs(s: Slab, h: number, up: number) { s.h = Math.max(.1, h * (1 - up)); s.on = up < 1; }

export class Locks {
  /** How far each door is up, from 0 to 1. */ readonly open: number[]; /** Each chain: whether it has been turned, since when, how long his arm is still tired, and whether nobody holds it any more. */ readonly chains: { turned: boolean; t: number; rest: number; free: boolean; keeper: Actor | null; alone: boolean }[];
  private readonly by: Actor;
  constructor(w: World, readonly doors: readonly Door[], n: number, private readonly slab: (i: number) => Slab) { this.open = doors.map(d => d.up ? 1 : 0); this.chains = Array.from({ length: n }, (_, i) => ({ turned: false, t: 999, rest: 40, free: false, keeper: null, alone: doors.filter(d => d.chain === i).length === 1 })); this.by = { ...w.hero, id: -78, who: 'jailer' } as Actor; }
  /** Whether that door is to be up just now. */
  wants(i: number) { const d = this.doors[i], c = this.chains[d.chain]; return c.free || (c.t > DOOR.rattles ? d.up !== c.turned : d.up === c.turned); }
  /** Whether a closed door is between those two places of one floor. */
  shut(x0: number, x1: number, at: number) { return this.doors.some((d, i) => d.at === at && this.open[i] < .5 && (d.x - x0) * (d.x - x1) < 0); }
  chain(a: Actor) { return this.chains.findIndex(c => c.keeper === a); }
  /** Nobody holds it any more: everything that hangs on it goes up and stays there. */
  frees(i: number) { const c = this.chains[i]; c.free = true; c.keeper = null; }
  /** He has lifted his keys. */
  turns(w: World, i: number) { const c = this.chains[i]; if (c.free) return; c.turned = !c.turned; c.t = 0; for (const [k, d] of this.doors.entries()) if (d.chain === i) { w.cue('gchain', d.x, .9, .8); w.say({ k: 'own', what: 'rattles', x: d.x, z: -d.at, y: d.h, n: k }); } }
  /** How the one with the keys thinks. Says whether that was all. */
  minds(w: World, a: Actor): boolean {
    const i = this.chain(a); if (i < 0) return false; const c = this.chains[i], h = w.hero, gap = Math.abs(h.x - a.x), sees = h.hp > 0 && gap < DOOR.sees && Math.abs(h.at! + h.y - a.at!) < DOOR.storey, shut = this.shut(a.x, h.x, a.at!); a.poise = Math.max(a.poise, 2); if (a.move !== 'walk' && a.move !== 'stand') return true; if (sees) a.face = h.x > a.x ? 1 : -1;
    if (sees && c.rest <= 0 && (c.alone ? !c.turned : gap > 74)) { c.rest = DOOR.tires; w.set(a, 'call'); return true; } return shut || !sees || gap > 130;
  }
  /** One tick. */
  tick(w: World, l: Land) {
    for (const [i, c] of this.chains.entries()) { c.t++; if (c.rest > 0) c.rest--; if (c.keeper && (c.keeper.hp <= 0 || c.keeper.gone)) { w.cue('dclang', c.keeper.x, 1.3, .7); w.cue('gchain', c.keeper.x, .7); w.say({ k: 'own', what: 'keys', x: c.keeper.x, z: -c.keeper.at!, y: 20, n: i }); this.frees(i); } if (c.alone && c.turned && !c.free && c.t > DOOR.stays) this.turns(w, i); }
    for (const [i, d] of this.doors.entries()) {
      const s = this.slab(i), up = this.wants(i), was = this.open[i], low = d.at + d.h * was; if (up === (was >= 1) && (up || was <= 0)) continue; let k = Math.max(0, Math.min(1, was + (up ? DOOR.rises : -DOOR.falls) / d.h));
      if (!up) for (const a of [...w.actors]) { if (a.hp <= 0 || a.gone || Math.abs(a.x - d.x) > DOOR.thick / 2 + 8 || a.at! + a.y > low || a.at! + a.y < d.at - 4) continue; const tall = a === w.hero ? /^(roll|slide|dash)$/.test(a.move) ? 28 : 56 : 54; if (d.at + d.h * k > a.at! + a.y + tall) continue; k = was; const dir = a.x >= d.x ? 1 : -1; this.by.x = d.x - dir * 20; this.by.at = a.at; this.by.y = a.y; this.by.face = dir; if (a === w.hero ? !w.now(a).safe : true) w.hurt(a, a === w.hero ? CRUSH : FELLS, this.by, dir); if (!l.blocked(a.x + dir * 3, a.at! + a.y)) a.x += dir * 3; }
      this.open[i] = k; hangs(s, d.h, k); if (k >= 1 && was < 1) { w.cue('dclang', d.x, 1.1, .5); w.shake(1); } if (k <= 0 && was > 0) { w.cue('dclang', d.x, .7); w.cue('heavy', d.x, 1.2, .5); w.shake(4); w.say({ k: 'own', what: 'shuts', x: d.x, z: -d.at, y: 0, n: i }); } else if (Math.floor(k * 8) !== Math.floor(was * 8)) w.cue('gchain', d.x, up ? 1.2 : 1, .4);
    }
  }
}
