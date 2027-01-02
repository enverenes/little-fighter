// The great wheel under the prison. Men have walked in it for two hundred years without coming any further, and with every step of theirs a door has gone up somewhere and another one has come down.
// Its floor is round (land.ts, bend). Whoever stands on it goes with it, and whoever walks on it turns it: that is how Morrow fetches somebody without taking a step towards him. What he drives his hooks into takes him along.
// How he thinks is in gaoler.ts, what the wheel looks like in spokes.ts.
import type { Land } from './land';
import type { Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** How large it is, and how far to either side its floor can be walked on at all. From there on he slides, and how fast. `boards`: how many cross beams are nailed over its floor, how high and how thick they are. */
export const DRUM = { r: 420, wide: 346, /** On the left it begins where the ledge ends. */ sill: 300, slides: 176, slip: .042, boards: 8, high: 15, thick: 13, /** How wide a piece is that has broken out. */ hole: 74 } as const;
/** How fast its floor runs under somebody who treads it, in both halves of the fight, how fast when he has torn at the ring, and for how long. How fast it takes along whoever has his hooks in it. How slowly it comes to rest. */
const RUNS = { treads: [1.35, 1.8], race: [2.7, 3.2], lasts: 270, hooked: 2.7, rests: .011, gains: .05 } as const;
/** So far out he has to be when his hooks let go of the wood, and he comes down on his back. */
const TOPPLES = 84;
/** What a beam does to whoever lets himself be carried up in front of it until it goes away under him. */
const THROWS: Hit = { dmg: 6, from: 0, to: 0, depth: 0, push: 3.4, lift: 3, stop: 4, shake: 4, breaks: true };
const TURN = Math.PI * 2;

/** So many ticks a beam takes to go by under somebody who lies there. */
const PASSES = 9;

export class Drum {
  /** How far it has turned, how fast its floor runs just now, to the right is more than nothing, and how fast it wants to. */
  turned = .2; run = 0; private want = 0; private treads = 0;
  /** What he in there is about: he treads, he has noticed somebody, he fights. */ sees: 'treads' | 'hears' | 'fights' = 'treads';
  /** For how many ticks it still races, and to which side. */ race = 0; private way: 1 | -1 = 1; private hooked = false; private creaks = 0; private met = -99; private t = 0;
  /** Where pieces of its floor are missing: how far around they are nailed. */ readonly torn: number[] = [];
  /** Which of its beams are gone. */ readonly gone = new Set<number>();
  constructor(/** Where its lowest point is. */ readonly x: number, readonly y: number, private readonly land: Land) { land.bend = q => this.floor(q); }
  /** A piece of its floor breaks out, with the beam that lay on it. */
  tears(nailed: number) { this.torn.push(nailed); for (let n = 0; n < DRUM.boards; n++) { const d = Math.abs(Math.atan2(Math.sin(n * TURN / DRUM.boards - nailed), Math.cos(n * TURN / DRUM.boards - nailed))); if (d * DRUM.r < DRUM.hole / 2 + 10) this.gone.add(n); } }
  /** How high its rim is there. */
  rim(x: number) { const d = Math.max(-DRUM.r, Math.min(DRUM.r, x - this.x)); return this.y + DRUM.r - Math.sqrt(DRUM.r ** 2 - d * d); }
  /** How high its floor is there. Nothing: it doesn't go that far, or a piece of it is missing. */
  floor(x: number): number | null { return x - this.x > DRUM.wide || this.x - x > DRUM.sill || this.torn.some(q => Math.abs(this.around(q) - Math.asin((x - this.x) / DRUM.r)) < DRUM.hole / 2 / DRUM.r) ? null : this.rim(x); }
  /** How far around from the lowest point something is that is nailed to it, -PI to PI, to the right is more than nothing. */
  around(nailed: number) { const a = (nailed + this.turned) % TURN; return a > Math.PI ? a - TURN : a < -Math.PI ? a + TURN : a; }
  /** Where its beams are just now: those one can meet. */
  *boards(): Generator<{ n: number; x: number; y: number; a: number }> { for (let n = 0; n < DRUM.boards; n++) { if (this.gone.has(n)) continue; const a = this.around(n * TURN / DRUM.boards); if (Math.abs(a) < .97) yield { n, a, x: this.x + Math.sin(a) * DRUM.r, y: this.y + DRUM.r - Math.cos(a) * DRUM.r }; } }

  /* ---------- who turns it ---------- */
  /** Somebody walks in it: he stays where he is, and the floor comes to him with whatever stands on it. */
  strides(w: World, a: Actor, by: number) { const dir = Math.sign(by); if (!dir) return; this.treads = 3; if (this.race <= 0) this.want = -dir * RUNS.treads[w.phase === 2 ? 1 : 0]; a.x += within(this.x - a.x, .5); if (!this.ups(a)) a.x -= this.run * this.flat(a.x); }
  /** He has torn at the ring under the axle, and nothing holds the wheel any more. */
  heaves(w: World) { this.race = RUNS.lasts; const m = w.morrow!, h = w.hero; this.way = h.x > m.x ? -1 : 1; this.want = this.way * RUNS.race[w.phase === 2 ? 1 : 0]; w.cue('gwheel', this.x, .8); w.cue('chainsnap', this.x, .7, .7); w.shake(7); return true; }
  /** It turns by itself, that fast, and nobody has to tread it. */
  rolls(run: number) { this.want = run; this.treads = 3; }
  private flat(x: number) { return Math.cos(Math.asin(Math.max(-1, Math.min(1, (x - this.x) / DRUM.r)))); }
  private ups(a: Actor) { return a.y > 0; }

  /* ---------- one tick ---------- */
  tick(w: World) {
    this.t++; if (this.race > 0) { this.race--; this.want = this.way * RUNS.race[w.phase === 2 ? 1 : 0]; } else if (--this.treads < 0) this.want = 0; const m = w.morrow; if (m) this.nails(w, m);
    const gains = this.hooked ? .12 : this.want ? RUNS.gains : RUNS.rests; this.run += within(this.want - this.run, gains); if (Math.abs(this.run) < .01 && !this.want) this.run = 0; this.turned = (this.turned + this.run / DRUM.r) % TURN;
    this.creaks += Math.abs(this.run); if (this.creaks > 92) { this.creaks = 0; const v = Math.min(1, .25 + Math.abs(this.run) * .22); w.cue(this.t % 3 ? 'creak' : 'gchain', this.x + (w.rand() - .5) * 300, .62 + Math.abs(this.run) * .07, v); }
    for (const a of w.everybody) this.takes(w, a);
  }
  /** Whoever stands on it goes with it, and where it is too steep he slides back. */
  private takes(w: World, a: Actor) {
    const over = this.past.get(a); if (over) { this.shifts(a, over.by); if (--over.left <= 0 || a.gone) this.past.delete(a); }
    const h = a.who === 'hero'; if (this.floor(a.x) === null || a.y > 0 || a.at! > this.floor(a.x)! + 2 || a.freeze > 0 || h && (w.mount.on || a.taken || a.move === 'dragged') || w.great) return;
    const d = a.x - this.x, slide = Math.max(0, Math.abs(d) - DRUM.slides) * DRUM.slip * (a.hp <= 0 || /^(hurt|floor|dying|thrown|flung)$/.test(a.move) ? 2 : 1), by = this.run * this.flat(a.x) - Math.sign(d) * Math.min(4, slide);
    this.shifts(a, by); if (a.who === 'morrow') return; // he has walked over those beams for longer than anybody remembers
    if (!over) for (const b of this.boards()) { const e = a.x - b.x, reach = DRUM.thick / 2 + 8; if (Math.abs(e) >= reach || a.at! + a.y > b.y + DRUM.high - 2) continue; const side = Math.sign(e) || 1; this.shifts(a, side * reach - e);
      const goes = Math.sign(this.run) === side, up = Math.abs(a.x - this.x); if (goes && up > DRUM.slides + 60 && Math.sign(a.x - this.x) === side && this.t - this.met > 40) { if (h) this.met = this.t; if (h && a.hp > 0 ? w.hurt(a, THROWS, { ...a, x: a.x + side * 20, face: -side as 1 | -1 }, -side) : false) w.cue('plank', a.x, .8); this.past.set(a, { by: -side * (reach * 2 + 4) / PASSES, left: PASSES }); } }
  }
  /** A beam goes on under whoever it has thrown down: so far each tick, for so long. */
  private readonly past = new Map<Actor, { by: number; left: number }>();
  private shifts(a: Actor, by: number) { a.x += by; a.lx = a.x; a.px = (a.px ?? a.x) + by; const f = this.floor(a.x); if (f !== null && a.y <= 0) { a.at = f; a.z = -f; } }
  /** Both his hooks are in the wood, and the wood goes on. It takes him up its side as far as it can, and when they come out he falls. */
  private nails(w: World, m: Actor) {
    const pic = w.now(m).pic, was = this.hooked; this.hooked = (m.move === 'slam' || m.move === 'snap') && (pic === 'ob8' || pic === 'ob9') && !m.freeze;
    if (this.hooked) { if (!was) { w.cue('creak', m.x, .5); w.cue('plank', m.x, .6); } this.treads = 2; if (this.race <= 0) this.want = m.face * RUNS.hooked; return; }
    if (was && (m.move === 'slam' || m.move === 'snap') && Math.abs(m.x - this.x) > TOPPLES) { m.poise = 0; m.move = ''; w.set(m, 'hurt'); w.cue('gfall', m.x, 1.1); w.shake(9); w.say({ k: 'own', what: 'topples', x: m.x, z: m.z, y: 0, n: 1 }); }
  }
}
