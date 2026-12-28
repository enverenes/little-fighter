// Somebody walks along behind the wall, on the other side, as fast as he does, and drags something. Where he is going to be next the plaster trickles down, and then the iron comes through the stones.
// Nobody is to be seen, only the ball on its chain. It breaks what it hits: the wall, the floor, a cage.
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** Where it comes through: how high the floor is there, so far before it he sets it off, and whether it takes the floor with it. */
export interface Blow { readonly x: number; readonly at: number; readonly lead: number; readonly breaks?: boolean; /** The cage before him is torn off by it. */ readonly tears?: boolean }
/** How long the wall trickles, how long the iron flies, lies there, and is dragged back. How far to both sides and how high it hits. */
export const BALL = { tells: 40, flies: 7, lies: 46, back: 40, wide: 32, high: 62, r: 15 } as const;
const SMASH: Hit = { dmg: 13, from: 0, to: 0, depth: 0, push: 8, lift: 4.4, stop: 9, shake: 10, breaks: true };

export class Ball {
  /** For each of its blows: ticks since the wall began to trickle, -1: it hasn't yet. */ readonly t: number[]; private readonly by: Actor; private hit = -1; /** How many ticks ago he has heard the steps. */ private steps = 0;
  constructor(w: World, readonly blows: readonly Blow[], done: (b: Blow) => boolean) { this.t = blows.map(b => done(b) ? 9999 : -1); this.by = { ...w.hero, id: -79, who: 'yoke' } as Actor; }
  /** Which of them is coming through just now: the last one that has begun. */
  get on() { return this.t.findIndex(t => t >= 0 && t < BALL.tells + BALL.flies + BALL.lies + BALL.back); }
  /** One tick. `struck`: what else it does when it is through. */
  tick(w: World, struck: (b: Blow, i: number) => void) {
    const h = w.hero, q = BALL;
    for (const [i, b] of this.blows.entries()) {
      if (this.t[i] < 0) { const d = b.x - h.x; if (h.hp > 0 && d > (b.breaks ? -240 : -40) && d < b.lead && Math.abs(h.at! + h.y - b.at) < 70 && (b.breaks || this.t.every((t, k) => k >= i || t >= 0))) { this.t[i] = 0; w.cue('qdrag', b.x, .8); } continue; } if (this.t[i] > 9000) continue; const t = ++this.t[i];
      if (t < q.tells) { if (t % 13 === 1) { w.cue('ground', b.x, .7 + t / 90, .6); w.shake(2); w.say({ k: 'own', what: 'trickles', x: b.x, z: -b.at, y: 40, n: i }); } continue; }
      if (t === q.tells) { w.cue('qslam', b.x, .9); w.cue('pcrash', b.x, .8); w.cue('chainsnap', b.x, .6, .5); w.shake(13); w.say({ k: 'own', what: 'through', x: b.x, z: -b.at, y: 34, n: i }); struck(b, i); }
      if (t < q.tells + q.flies && this.hit !== i) for (const a of [...w.actors]) { if (a.hp <= 0 || a.gone || Math.abs(a.x - b.x) > q.wide || a.at! + a.y > b.at + q.high || a.at! + a.y < b.at - 30 || w.now(a).safe) continue; const dir = a.x >= b.x ? 1 : -1; this.by.x = b.x - dir * 30; this.by.at = a.at; this.by.y = a.y; this.by.face = dir; w.hurt(a, a === h ? SMASH : { ...SMASH, dmg: 80 }, this.by, dir); if (a === h) this.hit = i; }
      if (t === q.tells + q.lies) { w.cue('qdrag', b.x, .9); w.cue('gchain', b.x, .8, .7); }
    }
    if (h.at! > 1100 && this.on >= 0 && ++this.steps % 27 === 0) { w.cue('ground', h.x + 40, .5, .5); }
  }
}
