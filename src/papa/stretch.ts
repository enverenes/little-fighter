// A stretch of his way that looks after itself: its rules stand in a file of their own, its pictures in another. The rules are listed in stretches.ts, the pictures in looks.ts.
// The engine asks each of them for whatever is written here, at the right moment, and knows nothing else about any of them.
import type { Drum } from './drum';
import type { Hearths } from './hearths';
import type { Lad } from './lad';
import type { Land } from './land';
import type { Hit, Step, Who } from './moves';
import type { Actor, Beat, Pad, Wave, World } from './world';

export type Name = 'causeway' | 'gate' | 'rails' | 'vein' | 'sluice' | 'frost' | 'ebb' | 'belfry' | 'roofs' | 'marsh' | 'hulk' | 'mole' | 'ward' | 'cistern' | 'tread' | 'tideway' | 'works' | 'delve' | 'pit';

/** Somebody who has to be fought and who belongs to such a stretch alone. The engine shows his bar and gives him what it gives everybody of his size. */
export interface Rival { /** It goes its own ways: neither ground nor walls hold it. */ readonly own?: boolean;
  readonly a: Actor;
  /** He is there, and it counts. */
  readonly up: boolean;
  /** One tick of thought, what he does when a move has run its course, and what a drawing of his sets off besides a blow. */
  think(w: World, a: Actor): void; after(w: World, a: Actor): void; act?(w: World, a: Actor, s: Step): void;
  /** A blow has reached him: how much of him is left, and how firm he still stands. And the great one, that throws everybody about. */
  wear(w: World, a: Actor, dmg: number): void; stagger(w: World, a: Actor): void; /** Iron: it isn't hurt like the others, it says itself what a blow does to it. */ bangs?(w: World, a: Actor, hit: Hit, by: Actor, dir: number): boolean;
}

/** What happens there. Everything but `fly` may be missing. */
export interface Stretch {
  /** His sword isn't with him there. */
  readonly unarmed?: boolean;
  /** The fires he can wake there. */
  readonly hearths?: Hearths;
  /** The ground, where it has heights. */
  readonly land?: Land;
  /** Once a tick, after everybody has moved. Not while a great blow holds everybody still. */
  fly(w: World): void;
  /** What his keys do here, before anybody moves. */
  keys?(w: World, p: Pad): Pad;
  /** Somebody else than the father goes here (Plan.who): what his keys do. Then nobody fights, everybody else has only a `mind`, and what he does when a move has run its course stands in `after`. */
  leads?(w: World, a: Actor, p: Pad): void;
  after?(w: World, a: Actor): void;
  /** How much of a figure the ground gives back at this place (shine.ts, mirror). Without it, what the whole street gives back. */
  sheen?(x: number, z: number): number;
  /** There is deep water, and he is in it: what his keys do there. Says whether that was all of his way in this tick. And whether he is in it just now (swim.ts). */
  wades?(w: World, a: Actor, p: Pad): boolean; readonly swims?: boolean; /** How much breath he has left down there, 0 to 100. Nothing: it doesn't matter just now. */ readonly air?: number | null;
  /** Where somebody can stand. Asked for everybody after each step he takes. */
  holds?(w: World, a: Actor): void;
  /** The boy, unless he has been told something (lad.ts, go and does). Says whether he has been looked after for this tick. */
  boy?(w: World, lad: Lad): boolean;
  /** One tick of thought for one of the drowned. Says whether that was all it thinks. */
  mind?(w: World, a: Actor): boolean;
  /** Something heavy that only just hangs there and that his chain could tear down from where he stands. */ hung?(w: World, h: Actor): { x: number; y: number; pulls: () => void } | null;
  /** He has hold of something that belongs to this place, and keeps hold of it (yard.ts would let go). */
  busy?(): boolean;
  /** A jailer has lifted his keys: who listens to that here. */
  keyed?(w: World, a: Actor): void;
  /** Somebody of a fight has just come in. */
  enters?(w: World, a: Actor): void;
  /** Where the picture looks: its left edge. Null: at him, as everywhere else. */
  eye?(w: World): number | null;
  /** The wheel in which Morrow walks (drum.ts). */ readonly drum?: Drum | null;
  /** Whoever stands in the way here (above). */
  readonly rival?: Rival | null;
  /** Somebody who is there to be seen and has no part in any fight. */
  readonly guest?: Actor | null;
  /** The last one of the last fight has fallen. */
  won?(w: World): void;
  /** Whoever stood in the way has fallen, and what he leaves behind is still to be taken. */
  wins?(w: World): void;
  /** Who plays: which piece (score.ts), what share of its loudness, and how many seconds until it is there. Without it the fight plays in a fight and nobody otherwise. */
  tune?(w: World): readonly [name: string, level: number, fade: number];
  /** Other loops and how loud each is just now. All of them have to be named every time, also those that are silent. */
  hum?(w: World): Readonly<Record<string, number>>;
}

/** What is known about it before he is there. */
export interface Plan {
  /** How long it is, and where he begins: at the beginning, or again at its second part, its third... */
  wide: number; starts: readonly number[]; waves: readonly Wave[]; begins(w: World, part: number, intro: boolean): Stretch;
  mood: World['mood']; rage?: number;
  /** The boy is with him. Or it isn't him at all who goes there. */
  boy?: boolean; who?: Who;
  /** Pictures of its own besides `<name>-far` and `<name>-floor`, and whether `<name>.json` says where the pieces are in `<name>.webp`. */
  art?: readonly string[]; pieces?: boolean;
  /** Where the ground begins, in units from above, and how much darker the ground is than it was painted. */
  line: number; dark?: number;
  /** What passes close to the eye (view.ts, NEAR). */
  near?: readonly (readonly [thing: string, x: number, deep: number])[];
  /** Light, air, the line of light from behind, glints and how wet the stones are (shine.ts). */
  lamps?: readonly { x: number; color: string; reach: number; power: number; fire?: boolean }[]; air: readonly [color: string, thick: number]; back?: readonly [color: string, a: number, from?: 'top' | 'ground'];
  glints?: readonly { on: 'far' | 'floor'; at: readonly [x: number, y: number, w: number, h: number]; n: number; color: string }[]; wet?: number;
  /** How large the room sounds, what is always heard there, and what now and then from far away. */
  echo: number; beds: Readonly<Record<string, number>>; far: readonly (readonly [cue: string, level: number])[];
  /** Its small picture in the menu: how far the backdrop is moved, what lies over it, and who stands in it. And how many dots it has there. */
  thumb: { /** One picture of it as it is, 320 dots wide, instead of all that follows. */ still?: string; pan: number; over?: readonly string[]; put: readonly (readonly [who: Who, pic: string, x: number, y: number, face?: 1 | -1])[] }; parts: number;
}

/** What it looks like. All of it may be missing. Everything is painted on `v.g`, in units, from the left edge of the picture. */
export interface Look {
  fresh?(): void;
  tick?(w: World): void;
  /** What a beat of the rules looks like. */
  react?(b: Beat, w: World): void;
  /** Over the backdrop, behind the ground. `pan`: how far the backdrop is moved. */
  far?(w: World, pan: number): void;
  /** The ground, instead of the painted one. Says whether it has painted it. */
  street?(w: World, line: number): boolean;
  /** What belongs to the wall and stands on the ground: the mist, the cold and the dark lie on it as they lie on the wall. */
  behind?(w: World): void;
  /** There is no ground at this point of the picture, or it doesn't stay there: no blood stays lying on it. */
  bare?(w: World, x: number, y: number): boolean;
  /** Nothing at all is there: what falls there falls on. */
  gap?(w: World, x: number, y: number): boolean;
  /** On the ground, under everybody. */
  under?(w: World): void;
  /** What stands in the street further back than `z`, as far as it isn't there yet. Asked before every figure, and at the end with 999. */
  upto?(w: World, z: number): void;
  /** In front of everybody. */
  over?(w: World): void;
  /** What throws light on everybody just now, besides the lamps that always hang there. */
  hung?(w: World): { x: number; color: string; reach: number; power: number; fire?: boolean }[];
  /** Over the whole picture, under his bars: how dark it is there. */
  light?(w: World): void;
  /** How somebody lies in the water: how far their head is over their feet's way, up is more than nothing, 0: as they are drawn. */
  leans?(w: World, a: Actor): number;
  /** How much lower somebody stands in the picture than in the rules, where the ground hangs crooked. */ dips?(w: World, a: Actor): number;
  /** The keys over his head. */
  signs?(w: World): { keys: readonly string[]; now?: boolean; how?: 'press' | 'hold' | 'mash'; part?: number; sign?: string } | null;
}
