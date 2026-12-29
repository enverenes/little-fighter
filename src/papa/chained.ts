// Those who drowned down here in their chains. Some of them have found no rest and take hold of whoever swims by. Whoever is cut loose goes up, and what is left in his chest is for the one who did it.
import { AIR, BODY, type Swim } from './swim';
import type { Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** Where somebody's chain is fixed and how long it is, in units; man or woman; and whether that one still reaches out. */
export interface Bound { readonly x: number; readonly y: number; readonly long: number; readonly who: 0 | 1; readonly wakes?: boolean }
export interface Soul extends Bound { /** How high it is just now. */ at: number; state: 'sleeps' | 'stares' | 'holds' | 'dazed' | 'free' | 'grips'; t: number; face: 1 | -1; readonly id: number; /** So long there has been no water where they are. */ dry: number }
/** The last breath of one of them, on its way up. */
export interface Breath { x: number; y: number; t: number; readonly gives: number; spent: number }
/** From how far somebody who can't rest sees him, from how far he gets hold of him, how long he needs for it, and how hard he holds. Calm, rough, wild. */
export const REACH = { eyes: 104, hands: 32, high: 52, slow: [44, 30, 22], holds: [3, 4, 5], hangs: 34 } as const;

export class Chained {
  readonly souls: Soul[]; breaths: Breath[] = []; /** How many he has cut loose, and how often one has held him. */ freed = 0; holds = 0; private pull = 0;
  constructor(all: readonly Bound[]) { this.souls = all.map((b, id) => ({ ...b, id, at: b.y + b.long, state: 'sleeps', t: id * 37, face: -1, dry: 0 })); }
  get holder() { return this.souls.find(s => s.state === 'holds'); }
  /** One tick. `top`: how high the water stands there, or nothing where there is none. */
  tick(w: World, h: Actor, swim: Swim) {
    const y = h.at! + h.y + 28; for (const s of this.souls) {
      s.t++; const over = swim.top(s.x, s.y + 4), top = over ?? s.y; s.dry = over === null ? s.dry + 1 : 0; if (s.state === 'free') { s.at += Math.min(1.2, s.t * .02); continue; } if (s.state === 'grips') continue;
      s.at += within(Math.min(s.y + s.long, Math.max(s.y, top - 60)) - s.at, 3); if (!s.wakes || h.hp <= 0 || !swim.on) { if (s.state === 'stares') s.state = 'sleeps'; continue; } // without water nothing holds them up
      const dx = h.x - s.x, dy = y - s.at - REACH.hangs, near = Math.abs(dx) < REACH.eyes && Math.abs(dy) < 78 && w.land!.clear(h.x, y, s.x, s.at + REACH.hangs);
      if (s.state === 'sleeps') { if (near) { s.state = 'stares'; s.t = 0; w.cue('seaeyes', s.x); } }
      else if (s.state === 'stares') { if (!near) { if (Math.abs(dx) > REACH.eyes + 30 || Math.abs(dy) > 100) s.state = 'sleeps'; continue; } s.face = dx > 0 ? 1 : -1; if (Math.abs(dx) > REACH.hands || Math.abs(dy) > REACH.high) { s.t = Math.max(0, s.t - 2); continue; }
        if (s.t > REACH.slow[w.hard] && swim.soft <= 0 && !swim.held) { s.state = 'holds'; s.t = 0; this.pull = 0; this.holds++; swim.held = true; h.vx = h.vy = 0; w.cue('seagrab', s.x); w.shake(5); w.set(h, 'treads'); } }
      else if (s.state === 'holds') { if (!swim.held) { s.state = 'dazed'; s.t = 0; continue; } h.vx += within(s.x + s.face * 14 - h.x, 1) * .3; h.vy += within(s.at + 6 - (h.at! + h.y), 1) * .3; h.vx *= .7; h.vy *= .7;
        if (w.take('attack') || w.take('jump') || w.take('guard')) { this.pull++; w.shake(2); w.cue('cloth', h.x, 1.1); if (this.pull >= REACH.holds[w.hard]) { swim.held = false; swim.soft = 60; h.vx = (h.x > s.x ? 1 : -1) * 2.6; s.state = 'dazed'; s.t = 0; } } }
      else if (s.t > 150) { s.state = 'stares'; s.t = 0; }
    }
    for (let i = this.souls.length; i--;) if (this.souls[i].state === 'free' && this.souls[i].t > 230) this.souls.splice(i, 1);
    for (const b of this.breaths) { b.t++; if (b.spent) { b.spent++; continue; } b.y += Math.min(.42, b.t * .02); const d = Math.hypot(b.x - h.x, b.y - y); if (d < 66 && h.hp > 0 && swim.on) { b.x += (h.x - b.x) * .05; b.y += (y - b.y) * .05; }
      if (d < 26 && h.hp > 0 && swim.on) { b.spent = 1; swim.air = Math.min(AIR.most, swim.air + b.gives); w.cue('seaair', b.x); } else { const top = swim.top(b.x, b.y); if (top === null || b.y > top - 4) { b.spent = 1; w.cue('gurgle', b.x, 1, .5); } } }
    this.breaths = this.breaths.filter(b => b.spent < 22);
  }
  /** Something breathed out. */
  exhale(w: World, x: number, y: number, gives: number = AIR.gives[w.hard]) { this.breaths.push({ x, y, t: 0, gives, spent: 0 }); }
  /** His blade goes through a chain. Says whether it did. */
  cut(w: World, h: Actor, hit: Hit, swim: Swim) {
    const y = h.at! + h.y + BODY.low + BODY.tall / 2; let met = false; for (const s of this.souls) { const d = (s.x - h.x) * h.face; if (s.state === 'free' || s.state === 'grips' || d < hit.from - 16 || d > hit.to + 12 || y < s.at - 40 || y > s.at + 78) continue; this.frees(w, s, swim); met = true; } return met;
  }
  private frees(w: World, s: Soul, swim: Swim) {
    if (s.state === 'holds') { swim.held = false; w.set(w.hero, 'treads'); } s.state = 'free'; s.t = 0; this.freed++; w.cue('seachain', s.x); w.cue('seabreath', s.x); w.cue('seachoir', s.x, .94 + this.freed % 4 * .05); w.shake(2); w.say({ k: 'own', what: 'loose', x: s.x, z: -s.at, y: 0, n: s.id }); this.exhale(w, s.x, s.at + 58);
  }
}
