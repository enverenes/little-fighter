// One of the drowned comes up out of the sea like all the others, and he wants nothing from anybody. He goes to where his house stood. One wall is left of it, and the door in it.
// Nobody ever says what it means. Whoever lets him go sees it: when his hand is on it the sea runs off him, and he is a man. Then a light leaves him, as they leave the net (forty.ts), and nobody comes up after him.
// Whoever strikes him sees him get up and go on. Whoever strikes him down sees what he always sees.
import { CREW } from './forty';
import { MOVES } from './moves';
import { toward } from './pace';
import { atHisDoor } from './scenes';
import type { Actor, World } from './world';

/** After which fight and from where on he comes, how far before the other one he gets up, and how fast he goes. Where the door stands, and where he kneels down before it. How near one has to be to be shown it, and how long after his arrival the light leaves him. */
export const DOOR = { after: 2, from: 1490, ahead: 118, pace: .74, x: 1838, z: -6, at: 1813, kneels: 11, near: 280, light: 268 } as const;

/** The step of the last drawing of him (asked for late: the moves are read after this file). */
const last = () => MOVES.fisher.homes.steps.length - 1;

export class Homing {
  /** He himself, as soon as he is there. */
  a: Actor | null = null;
  private part: 'sea' | 'goes' | 'home' | 'over' = 'over'; private t = 0;
  /** `homed`: how it went the first time, or null. `late`: it was before that part of the street. */
  constructor(w: World, homed: boolean | null, late: boolean) {
    w.yard!.put({ name: 'house', pic: w.empty ? 'house1' : 'house', x: DOOR.x, z: DOOR.z, still: true, stays: true }); if (homed === null && !late) this.part = 'sea'; if (!homed) return;
    const a = this.a = w.spawn('fisher', DOOR.at, DOOR.kneels, 1, 1); a.meek = true; a.move = 'homes'; a.step = last(); a.t = 0; w.beats = [];
  }
  fly(w: World) {
    const h = w.hero, a = this.a; if (a?.move === 'homes' && a.step === last()) a.t = 0;
    if (this.part === 'sea') { if (w.wave === DOOR.after && !w.locked && !w.scene && h.hp > 0 && h.x > DOOR.from) { const n = this.a = w.drown(Math.min(h.x + DOOR.ahead, DOOR.at - 90), 22); n.meek = true; n.face = 1; this.part = 'goes'; } return; }
    if (this.part === 'goes' && (a!.hp <= 0 || a!.gone)) { this.part = 'over'; w.say({ k: 'homed', is: false }); return; }
    if (this.part === 'home' && ++this.t === DOOR.light) { this.part = 'over'; w.say({ k: 'leaves', x: a!.x + 6, z: a!.z, n: CREW }); w.cue('chime', a!.x, .8, .4); }
  }
  /** All that he still thinks. */
  mind(w: World, a: Actor) {
    if (this.part !== 'goes' || a.move !== 'walk') return; a.face = DOOR.at >= a.x ? 1 : -1; if (toward(a, DOOR.at, DOOR.kneels, DOOR.pace)) return;
    a.x = DOOR.at; a.face = 1; this.part = 'home'; w.set(a, 'homes'); w.say({ k: 'homed', is: true }); if (!w.locked && w.hero.hp > 0 && !w.great && w.hero.y <= 0 && Math.abs(w.hero.x - a.x) < DOOR.near) w.play(atHisDoor());
  }
}
