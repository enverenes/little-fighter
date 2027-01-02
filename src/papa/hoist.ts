// The gate under the tower. It only stays open as long as somebody holds it, and the boy has the free hands. He turns the wheel, and the chain draws the gate up tooth by tooth.
// On the other end of that chain hangs a stone. If the man hangs himself on to it as well, it goes four times as quickly, but then nobody stands between the boy and those who come for him.
// Whoever gets near the boy makes him let go, and it falls back to where the wheel was wedged last, on everybody who stands under it.
import { hangs, DOOR } from './keys';
import type { Slab } from './land';
import { flattens } from './stamps';
import type { World } from './world';

/** Where it hangs, how high the opening is, the wheel, and the stone: its middle, how wide it is, and how high it hangs when the gate is shut and when it is open. */
export const GATE = { x: 526, at: 240, h: 120 } as const, WHEEL = { x: 340, at: 240 } as const, STONE = { x: 130, w: 64, high: 372, low: 262 } as const;
/** How far it is up after each of the three fights: there the wheel is wedged. */
export const NOTCH = [0, .34, .67, 1] as const;
/** Each tick he turns it so far, and so far when the man hangs on the stone. How fast it falls. */
const TURNS = { boy: 1 / 1500, both: 1 / 300, falls: 1 / 26 } as const;

export class Hoist {
  /** How far it is up, from 0 to 1. Which wedge holds it. Ticks since it came down last. */ up = 0; notch = 0; crash = 999; /** It is falling. */ falls = false;
  constructor(readonly door: Slab, readonly stone: Slab) { this.puts(); }
  private puts() { hangs(this.door, GATE.h, this.up); }
  /** It is open for good. */ opens() { this.up = 1; this.notch = 3; this.puts(); }
  /** One tick. `turns`: he has his hands on the wheel. Says whether it has come to the next wedge. */
  tick(w: World, turns: boolean, moves: (s: Slab, x: number, top: number) => void) {
    this.crash++; const was = this.up, least = NOTCH[this.notch], heavy = w.land!.on(w.hero) === this.stone; let said = false;
    if (this.notch < 3) {
      if (turns) { this.falls = false; this.up = Math.min(NOTCH[this.notch + 1], this.up + (heavy ? TURNS.both : TURNS.boy)); if (this.up === NOTCH[this.notch + 1]) { this.notch++; said = true; w.cue('dclang', WHEEL.x, .9); w.cue('wood', WHEEL.x, 1.2); w.shake(3); } } else if (this.up > least) { this.falls = true; this.up = Math.max(least, this.up - TURNS.falls); }
      if (this.falls && this.up === least) { this.falls = false; this.crash = 0; w.cue('cgate', GATE.x); w.shake(8); w.say({ k: 'own', what: 'gate', x: GATE.x, z: -GATE.at, y: 0, n: this.notch }); if (least * GATE.h < 46) flattens(w, GATE.x, 12, GATE.at, 14, 90); }
      if (turns && Math.floor(was * 24) !== Math.floor(this.up * 24)) w.cue('gwheel', WHEEL.x, 1 + this.up * .2, .5);
    }
    this.puts(); moves(this.stone, STONE.x - STONE.w / 2, STONE.high + (STONE.low - STONE.high) * this.up); return said;
  }
}
export const THICK = DOOR.thick;
