// The great lamp on the tower in the middle of the road (mole.ts). Once it burns it turns, and its light goes along the stones, away from the tower, as fast as a man who doesn't run all the time. In it everybody stands still.
import type { Light } from './lamps';
import type { World } from './world';

/** Where its fire is, from where to where its light goes along the road and how high that lies, how fast, how far it reaches to either side, and for how long it is over the sea after that. And how long it takes to wake. */
export const BEACON = { x: 147 * 20, y: 37 * 20, from: 155 * 20, to: 207 * 20, at: 300, goes: 1.86, wide: 92, away: 150, wakes: 70 } as const;

export class Beacon {
  /** Ticks since it burns, -1: it is dark. */ on: number; /** Where on its way it is: ticks. */ t = 0;
  constructor(lit: boolean) { this.on = lit ? 999 : -1; this.t = lit ? 60 : 0; }
  static readonly long = (BEACON.to - BEACON.from) / BEACON.goes;
  wakes(w: World) { this.on = 0; this.t = 0; w.cue('eburst', BEACON.x, .8); w.cue('eglow', BEACON.x, .6); w.cue('gchain', BEACON.x, .5); w.cue('glass', BEACON.x, .5, .5); w.shake(8); w.flash(.6); w.say({ k: 'own', what: 'wakes', x: BEACON.x, z: -34 * 20, y: 40, n: 0 }); }
  tick(w: World) { if (this.on < 0) return; this.on++; if (this.on < BEACON.wakes) return; if (++this.t > Beacon.long + BEACON.away) this.t = 0; if (this.t % 96 === 0) w.cue('creak', BEACON.x, .6, .35); }
  /** Where its light lies on the road just now, or null: it goes over the sea. */
  get spot(): number | null { return this.on < BEACON.wakes || this.t > Beacon.long ? null : BEACON.from + this.t * BEACON.goes; }
  /** Which way it looks: 0 to the right along the road, 1 to the left, through the picture in between. A whole turn takes as long as its light needs to come back. */
  get turn() { return this.t / (Beacon.long + BEACON.away); }
  lights(): Light[] { const x = this.spot, l: Light[] = []; if (this.on > 20) l.push({ x: BEACON.x, y: BEACON.y, r: 400 }); if (x !== null) l.push({ x, y: BEACON.at + 20, r: BEACON.wide }); return l; }
}
