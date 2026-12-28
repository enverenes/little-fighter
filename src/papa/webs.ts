// Her nets, all over the ship. Some are slung between two posts: whoever falls into them is thrown up again. Some lie on the planks: whoever steps into them hangs under the beams, whoever it is.
import type { Land, Slab } from './land';
import { isSmall } from './moves';
import type { Actor, World } from './world';

/** One that is slung there, in units. `knot`: at that end it is only lashed, and one blow opens it. */
export interface Web { x: number; w: number; top: number; knot?: 1 | -1 }
/** How far it gives way under him and for how many ticks, how fast it throws him up, how much of that whoever leaps off it takes along; and for how long it hangs down once it is cut. */
export const WEB = { gives: 26, sinks: 8, lifts: 4, throws: 11.4, helps: 7, limp: 540 } as const;

export class Sling {
  /** How deep he lies in it just now, and how that goes on: it swings for a while. */ sag = 0; private v = 0; /** Ticks since somebody fell into it, -1: nobody. */ t = -1; /** And since it was cut. */ cut = -1; private rode = false;
  constructor(readonly web: Web, readonly slab: Slab) {}
  /** `fell`: how fast he came down in the tick before. */
  tick(w: World, l: Land, moves: (s: Slab, x: number, top: number) => void, cuts: (x: number, at: number) => boolean, fell: number) {
    const s = this.slab, q = this.web, h = w.hero, mid = q.x + q.w / 2; if (this.cut >= 0) { if (++this.cut > WEB.limp && !(Math.abs(h.x - mid) < q.w && Math.abs(h.at! + h.y - q.top) < 90)) { this.cut = -1; s.on = true; } return; }
    if (q.knot) { const x = q.knot > 0 ? q.x + q.w - 6 : q.x + 6; if (cuts(x, q.top - 8) || cuts(x, q.top + 12)) { this.opens(w, x); return; } }
    const on = l.on(h) === s; if (on && !this.rode) { this.t = fell < -2.5 ? 0 : -1; if (this.t === 0) { w.cue('qrope', mid, .8); w.cue('cloth', h.x, .8); this.throws(w, l); } else w.cue('creak', mid, 1.4, .4); } this.rode = on; s.up = on ? WEB.helps : 0; if (!on && this.t < WEB.sinks) this.t = -1;
    if (this.t >= 0) {
      this.t++; const k = this.t < WEB.sinks ? Math.sin(this.t / WEB.sinks * Math.PI / 2) : 1 - (this.t - WEB.sinks) / WEB.lifts; this.sag = WEB.gives * Math.max(0, k); this.v = -4; moves(s, q.x, q.top - Math.round(this.sag));
      if (this.t >= WEB.sinks + WEB.lifts) { this.t = -1; if (on) { h.vy = WEB.throws; h.y = .1; h.off = 900; h.vx = w.held.x * 2.55; w.set(h, 'rise'); w.cue('qrope', mid, 1.35); w.cue('flip', h.x, .8, .7); w.say({ k: 'own', what: 'flings', x: h.x, z: -q.top, y: 0, n: 1 }); } } return;
    }
    // it comes to rest again, or lies a little under him who only stands in it
    const goal = on ? 7 : 0; this.v = (this.v + (goal - this.sag) * .16) * .86; this.sag += this.v; moves(s, q.x, q.top - Math.round(this.sag));
  }
  /** Whoever else stands in it flies out of it. */
  private throws(w: World, l: Land) { for (const a of w.actors) if (a !== w.hero && isSmall(a.who) && a.hp > 0 && l.on(a) === this.slab) { a.y = 1; a.vy = 7.4; a.vx = Math.sign(a.x - w.hero.x || 1) * 2.4; a.move = ''; w.set(a, 'thrown'); } }
  private opens(w: World, x: number) { this.cut = 0; this.t = -1; this.sag = 0; this.v = 0; this.slab.on = false; w.cue('snap', x); w.cue('qrope', x, .7); w.shake(3); w.say({ k: 'own', what: 'opens', x, z: -this.web.top, y: 0, n: this.web.knot! }); }
}

/** One that lies there: its middle, the floor, and the beam its rope runs over, all in units. `n`: how many steps it takes away with it. */
export interface Trap { x: number; y: number; beam: number }
/** How wide it lies, for how many ticks it draws somebody up, how high his feet hang under the beam at least, and how high they hang over the floor when it is him. */
export const NOOSE = { half: 26, takes: 16, under: 96, his: 58, waits: 200, /* he lies in it on his back, and that is behind his feet */ lies: 30 } as const;

export class Noose {
  /** It lies there, it goes up with somebody, somebody hangs in it, or it has been cut open and is only a rag. */ part: 'lies' | 'holds' | 'open' = 'lies'; t = 0; /** Who hangs in it. */ who: Actor['who'] | null = null; face: 1 | -1 = 1; /** How high over the floor it is just now. */ lift = 0; /** How far it swings. */ sway = 0; private v = 0;
  constructor(readonly at: Trap) {}
  get x() { return this.at.x + this.sway; }
  tick(w: World, cuts: (x: number, at: number) => boolean) {
    const q = this.at, h = w.hero; this.t++; if (this.part === 'open') return;
    if (this.part === 'lies') { const a = this.t > 0 ? [h, ...w.actors.filter(b => b !== h && isSmall(b.who) && b.who !== 'shrike')].find(b => Math.abs(b.x - q.x) < NOOSE.half - 8 && Math.abs(b.at! - q.y) < 2 && b.y < 5 && b.hp > 0 && !w.now(b).safe && !/^(thrown|floor|dying|roll)$/.test(b.move)) : null; if (a) this.takes(w, a); return; }
    // whoever hangs there swings, and kicks
    this.v = (this.v - this.sway * .006) * .994; this.sway += this.v; if (this.t % 34 === 0) { this.v += (this.t % 68 ? .5 : -.5) * (this.who === 'hero' ? 1 : .7); w.cue('creak', q.x, 1.2, .3); }
    if (this.who === 'hero') {
      if (h.move !== 'caught') { this.frees(w); return; } const k = Math.min(1, this.t / NOOSE.takes); this.lift = NOOSE.his * (1 - (1 - k) ** 3); h.x = h.lx = this.x + h.face * NOOSE.lies * k; h.vx = 0; h.vy = 0; h.y = Math.max(.1, q.y + this.lift - h.at!); h.z = -h.at!; return;
    }
    const top = q.beam - NOOSE.under - q.y, k = Math.min(1, this.t / NOOSE.takes); this.lift = top * (1 - (1 - k) ** 3); if (this.t > 24 && cuts(this.x, q.y + this.lift + 24)) { this.frees(w); w.cue('body', q.x); w.say({ k: 'own', what: 'drops', x: this.x, z: -q.y, y: this.lift, n: 1 }); }
  }
  private takes(w: World, a: Actor) {
    this.t = 0; this.face = a.face; this.who = a.who; this.part = 'holds'; this.v = a.vx * .4; w.cue('mcatch', a.x); w.cue('qrope', a.x, 1.2); w.cue('gwheel', a.x, 1.5, .5); w.shake(5); w.say({ k: 'own', what: 'noose', x: this.at.x, z: -this.at.y, y: 0, n: 1 });
    if (a === w.hero) { w.snare.catch(w); w.snare.hung = true; return; } a.gone = true; a.hp = 0; w.rage = Math.min(100, w.rage + 10);
  }
  private frees(w: World) { this.part = 'open'; this.t = 0; w.cue('mrip', this.at.x); w.say({ k: 'own', what: 'ragged', x: this.x, z: -this.at.y, y: this.lift, n: 1 }); }
}
