// The rules of the story mode, without a single line about drawing or audio, so tests can play it.
// One tick is 1/60 s. x runs along the street, z is how far down the street one stands, y is height.
import { EMBER } from './flint';
import type { Hooked } from './hook';
import type { Grasp } from './land';
import { within } from './pace';
import { Bond } from './bond';
import { doors, Grip } from './cells';
import { Chain, CHAIN } from './chain';
import { Den } from './den';
import { Eve } from './eve';
import { Carry } from './carry';
import { Cove } from './cove';
import { Hide } from './hide';
import type { From, Memory, Past } from './past';
import { after, fly, loose, MINDS, type Bolt } from './foes';
import { CORE, shell, Slag } from './foundry';
import { Furnace } from './furnace';
import { Gaoler } from './gaoler';
import { Purse, type Lost } from './coins';
import { bears, burns, edge, force, fresh, type Grown } from './grown';
import { crowds, deep, EAGER, LEVELS, MEETS, SPARED, STAR, type Hard } from './hard';
import { MILL } from './hammer';
import { Ears } from './ears';
import { DEN, HIDE, HOME, LIFT, MART, RAFT, REED } from './kin';
import { along, Lad, rests } from './lad';
import { Mill } from './mill';
import { Mount, OPEN } from './mount';
import { sunken } from './mirror';
import { Nest, PLEA } from './nest';
import { Night, NIGHT } from './night';
import { SUNK } from './breath';
import { Sunk } from './sunk';
import { Rise } from './rise';
import { ringerFalls, ringerHears } from './peak';
import type { Name as StretchName, Stretch } from './stretch';
import { each, stretchOf } from './stretches';
import { isSmall, MOVES, type Hit, type Move, type Small, type Step, type Who } from './moves';
import { FLIT, Flash, flies } from './flash';
import { Quills } from './quill';
import { aside, NEAR, type Lens, type Spot } from './lens';
import { Lift } from './lift';
import { Market } from './market';
import { Reeds } from './reeds';
import type { Surf } from './surf';
import type { Stand } from './stand';
import { Heel } from './heel';
import { Homing } from './homing';
import { Raft } from './raft';
import { Ruin, RUIN } from './ruin';
import { FIRM, FORCE, offers, SOFT, spoils, street, take, TAME, type Prize, type Run } from './run';
import { MORE, Scars } from './scars';
import type { Script } from './scenes';
import { furnish, GRAVE, meanwhile, rest, strikesIt } from './ends';
import { Yard } from './yard';
import { theyCame, bellFalls, bridgeFalls, bridgeIntro, cellsIntro, childIntro, churchIntro, finishIt, floodComes, foundryIntro, galeComes, goesDown, heHums, hearsTheSea, hisChain, intoReeds, leavesIt, lightsOut, letsFind, millIntro, morrowIntro, fortySailed, theFortieth, onlyDown, openDoors, openWater, pastHerWatch, roused, seaGoesBack, seaIntro, sevrinIntro, stepsIn, tooCold, veyraIntro, villageIntro, whatIsLeft, hisHouse, whoLiesThere, wreckIntro } from './scenes';
import type { PartName } from './score';
import { HANGS, ONCE_MORE, SLASHES, slashes, DOWN, HEFTED, TWICE } from './slash';
import { Smith } from './smith';
import type { Oath } from './sworn';
import { allSailed } from './loft';
import { hangs, hidden, Snare } from './snare';
import { aloft, Storm } from './storm';
import { Himself } from './twin';
import { Owed } from './owed';
import { Two, TURN } from './two';
import { Keeper } from './keeper';
import { AWAY, Turned } from './turned';
import { strike, swerve, TIMES, type Feat, type Ulti } from './ulti';
import { Given, KINDLED, TURNED } from './given';
import { Lent, type Loan } from './lent';
import type { Kept } from './trove';
import { LastBlow } from './lastblow';
import { SPARE, Waif } from './waif';
import { BEGINS, DEED } from './won';

export interface Pad { x: number; z: number; attack: boolean; jump: boolean; guard: boolean; rage: boolean; /** The other blade. */ swap?: boolean }
export const REST: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };

export type Place = 'home' | 'village' | 'wreck' | 'church' | 'cells' | 'sunk' | 'den' | 'wheel' | 'foundry' | 'mill' | 'crucible' | 'night' | 'rise' | 'flooded' | 'bridge' | 'pier' | 'sea' | 'deep' | 'raft' | 'shells' | 'lift' | 'reeds' | 'hide' | 'cove' | StretchName;
/** What he fights with: the long sword, the short blade in his left hand, iron feathers that he throws, or the anchor of his boat. */
/** From so much harm on a blow is heard in the ground. */
const HEAVY = 18;
export const ARMS = ['sword', 'shard', 'quill', 'anchor'] as const;
export type Arm = typeof ARMS[number];
export type Beat =
  | { k: 'cue'; name: string; x: number; pitch?: number; level?: number }
  | { k: 'voice'; name: string; ghost?: boolean }
  | { k: 'spark'; x: number; z: number; y: number; dir: number; kind: 'water' | 'blood' | 'iron' | 'stone' | 'fire' | 'coal' | 'wood'; big: boolean; /** Only water, and nobody has been struck. */ wet?: true; /** Only the ground has been. */ floor?: true; /** Iron met at the right moment: it has a picture of its own. */ met?: true }
  | { k: 'shake'; v: number } | { k: 'kick'; dir: number; v: number; up: number }
  | { k: 'flash'; v: number; rage?: boolean }
  | { k: 'peal'; x: number; z: number }
  /** What the sea has lent him leaves his hand, bursts, falls apart or bites (spectres.ts). And which of it he calls for from now on. */
  | { k: 'lent'; what: 'bite' | 'hoop'; x: number; s: number } | { k: 'loan'; of: Loan }
  /** A net comes apart: around him, or up in the air. */
  | { k: 'torn'; x: number; z: number; y?: number }
  /** Molten iron comes down, or iron that the sea has put out already. A husk loses its shell. */
  | { k: 'melt'; x: number; z: number; cold: boolean } | { k: 'shell'; x: number; z: number }
  /** Something that had grown on the last one falls off him: the iron, the boats, the bells, the lights. */
  | { k: 'shed'; n: number; x: number }
  /** A shell breaks, and voices get away. */
  | { k: 'shards' | 'frees'; x: number; z: number; y: number; n: number }
  /** One of the lights in her net goes up into the air: the first, the second, and so on up to the fortieth (forty.ts). */
  | { k: 'leaves'; x: number; z: number; n: number }
  /** His lowered blade rings along with somebody's iron (hum.ts). */
  | { k: 'hums'; n: number }
  /** Lightning so near that the place has only two colours left (stark.ts). */
  | { k: 'stark' }
  /** The one who only wanted to go home (homing.ts): whether he got there. */
  | { k: 'homed'; is: boolean }
  /** Reeds fall there, and so many birds fly up. */
  | { k: 'reeds'; x: number; z: number; dir: 1 | -1; n: number }
  /** Like lightning from here to there. */
  | { k: 'flit'; x: number; z: number; y: number; to: number; toZ?: number; toY?: number; /** He himself: which time in a row, and whether he went through somebody. */ n?: number; face?: 1 | -1; met?: boolean; /** Somebody in the air he went through on his way. */ over?: { x: number; y: number; z: number } }
  /** He has no lightning left. */
  | { k: 'fizz'; x: number; z: number; y: number }
  /** It thunders: every line he has left tears. Somebody he went through comes apart there, the first, the second or the third time. */
  | { k: 'rends' } | { k: 'opens'; x: number; z: number; y: number; dir: 1 | -1; n: number; big: boolean }
  /** He has turned his back on her and walked home. */
  | { k: 'home' }
  /** Knuckles on a wall, and a wall that comes down. */
  | { k: 'knock'; x: number; z: number; y: number } | { k: 'breach'; x: number }
  /** So much of what he has lost comes back out of the one he has struck. */
  | { k: 'back'; x: number; z: number; n: number }
  /** The sword goes into somebody from above, `n` times deeper, or it is torn out again (9). */
  | { k: 'stab'; x: number; z: number; y: number; n: number; who: Who }
  /** He has changed his blades. `strikes`: out of a blow. */
  | { k: 'turn'; arm: Arm; spare: Arm; x: number; z: number; y: number; strikes: boolean }
  /** What he has cut closes again. */
  | { k: 'heal'; x: number; z: number }
  /** A little of his own strength comes back to him. He has taken something the water gave him. */
  | { k: 'star'; /** Where, and which. */ of: string } | { k: 'gets'; /** Where, and what (trove.ts). */ of: string; what: Kept } | { k: 'woken'; /** Which of the fires (hearths.ts). */ of: string } | { k: 'breath'; /** From whose blow he has just taken it. */ x: number; z: number } | { k: 'spring'; /** Under his boots. */ x: number; z: number; y: number } | { k: 'rests'; /** He has asked for it himself. */ asks?: boolean } | { k: 'mend'; x: number; z: number } | { k: 'took'; prize: Prize; x: number; z: number }
  /** Whoever was speaking or singing falls silent. */
  | { k: 'quiet' }
  /** Something so great that the music strikes with it (score.ts). */
  | { k: 'strikes'; part: PartName }
  /** For a few seconds everything stands still, and he will want to remember how it looked. */
  | { k: 'seen'; pic: 'yard' | 'raid' | 'years' | 'twig' | 'palm' | 'arms' | 'asleep' | 'woke' | 'embrace' | 'parts' }
  /** In a moment it cuts to that picture, and it has to lie ready. */
  | { k: 'soon'; pic: 'twig' | 'palm' | 'arms' | 'asleep' | 'embrace' | 'parts' | 'grows' }
  /** Something comes back to him, and he is there again for a while. And then he isn't any more. */
  | { k: 'past'; of: Memory } | { k: 'woke' }
  /** A gift has its price: the first, the second or the third thing he can't remember any more (tale.ts, mine). */
  | { k: 'mine'; n: 1 | 2 | 3 }
  /** Something he took goes to him, something that was hers, or something that is his from now on. */
  | { k: 'taken'; pic: string; x: number; z: number; y: number; /** His hand has closed on it. */ held?: boolean } | { k: 'found'; name: string } | { k: 'won'; gift?: 'bell' | 'chain' | 'ember' | 'storm' | 'eddy'; arm?: Arm; ulti?: Ulti; x?: number; up?: number }
  /** A stretch of the way (stretch.ts) tells its own pictures something nobody else understands. */
  | { k: 'own'; what: string; x: number; z: number; y: number; n: number }
  /** What he has, or what lies where he fell, is no longer the same (coins.ts). */
  | { k: 'purse' }
  | { k: 'lost' } | { k: 'cleared' } | { k: 'end' };

export interface Actor {
  id: number; who: Who; x: number; z: number; y: number; vx: number; vy: number; face: 1 | -1;
  move: string; step: number; t: number; hp: number; max: number;
  /** Ticks frozen by a blow, and ticks drawn white after one. */
  freeze: number; flash: number;
  /** Who the current blow already struck. */
  struck: number[];
  /** How often he has been brought to his knees. And for how long he still strides past whoever has driven him into a corner. */ knelt?: number; march?: number; /** The blow he is at is his answer to too many of somebody's. */ stung?: boolean; /** How many blows in a row he has taken from somebody who doesn't let go of him, when the last one was, and from when on he may make room again. */ pressed?: number; touched?: number; fended?: number;
  wait: number; poise: number; plan: string[]; aim: number; side: number; gone: boolean;
  /** Ticks left in which the bell still rings in its skull and it can't do anything at all. */
  daze: number;
  /** Ticks for which the burning sword still burns in it. */
  burn: number;
  /** Where it was a tick ago. */
  px?: number; pz?: number;
  /** For so many ticks it has been waiting on both feet. */
  still?: number;
  /** Larger than life: it takes more, hits harder, and light cuts don't stop it. */
  grim?: boolean;
  /** Wants nothing from anybody (homing.ts). */
  meek?: boolean;
  /** When it last made which sound of its own. */
  said?: Record<string, number>;
  /** It has just stopped walking: where in the step it was, and for how many ticks it has been standing. For so long it is still seen in that step (flow.ts), and if it walks on, it walks on from there. */
  paused?: { move: string; step: number; t: number; n: number };
  /** Where the ground has heights (land.ts): how high it lies under him, where he was a tick ago, for how many ticks there has been nothing under him, for how many he lets himself fall through planks or keeps his hands off every edge, and the edge he hangs on. */
  at?: number; lx?: number; off?: number; falls?: number; lets?: number; grip?: Grasp; hook?: Hooked;
  /** Iron has gone through him (thorns.ts): for how long he has been hanging there, on which of them, and where. And for how many ticks he doesn't rule himself after they have thrown him back. */
  nailed?: { t: number; n: number; x: number; y: number }; numb?: number;
  /** The hand out of the sea has him, and he goes where it goes (surge.ts). */ taken?: true;
}
/** Something he can take, standing in its own light. Whatever he doesn't take sinks again. */
export interface Light { x: number; z: number; prize: Prize; t: number; gone: number }
/** The ring his own bell sends down the street. */
export interface Peal { x: number; z: number; r: number; struck: number[]; reach?: number }
export interface Ring { x: number; z: number; r: number; spent: boolean }

export const STREET = { top: 262, depth: 74 } as const;
export const WIDTH: Record<Place, number> = { home: HOME.wide, village: 2900, wreck: 1780, church: 1000, cells: 2620, sunk: SUNK.wide, den: DEN.wide, wheel: 1000, foundry: 2620, mill: MILL.wide, crucible: 1000, night: NIGHT.wide, rise: 640, flooded: 1000, bridge: 2620, pier: 1000, sea: 2620, deep: 1400, raft: RAFT.wide, shells: MART.wide, reeds: REED.wide, lift: LIFT.wide, hide: REED.wide, cove: 1080, ...each(p => p.wide) };
/** What is his own voice. Whoever else has his sword doesn't groan like him. */
const HIS = new Set(['effort', 'hurt', 'howl']);
/** One throat, two feet: whoever begins the same thing again at once doesn't make the same sound again at once. A breath that is taken away is taken away for longer. */
const AGAIN = { any: 7, gasp: 45 } as const, GASPS = /gasp$|^sob$/;
/** Whoever stops walking is seen to stand only after so many ticks. Otherwise it would twitch between the two wherever it has to decide anew at every tick. */
const PAUSES = 5, GAIT = /^(walk|run|stroll|hurry|creeps)$/, STANDS = /^(idle|stand)$/;
const VIEW = 640, AHEAD = 26, GLIDE = { more: .42, less: .8, most: 9, rest: 9, lost: 40 } as const, RUN = 2.55, WALK = 1.02, GRAVITY = .33, LEAP = 6.2, BUFFER = 10;
const BODY: Record<Who, { half: number; tall: number }> = { hero: { half: 9, tall: 48 }, pair: { half: 12, tall: 48 }, dad: { half: 11, tall: 50 }, girl: { half: 8, tall: 32 }, wife: { half: 10, tall: 48 }, boy: { half: 8, tall: 34 }, twin: { half: 11, tall: 48 }, giant: { half: 34, tall: 100 }, mender: { half: 15, tall: 84 }, fisher: { half: 11, tall: 46 }, hound: { half: 14, tall: 28 }, whaler: { half: 11, tall: 58 }, bearer: { half: 16, tall: 58 }, jailer: { half: 12, tall: 54 }, wretch: { half: 15, tall: 24 }, morrow: { half: 31, tall: 100 }, sevrin: { half: 26, tall: 104 }, ladler: { half: 12, tall: 48 }, husk: { half: 17, tall: 66 }, veyra: { half: 15, tall: 78 }, shrike: { half: 14, tall: 28 }, warden: { half: 12, tall: 52 }, child: { half: 20, tall: 66 }, echo: { half: 9, tall: 48 }, lurer: { half: 18, tall: 34 }, yoke: { half: 20, tall: 92 }, stoker: { half: 30, tall: 88 }, crowned: { half: 15, tall: 96 }, ram: { half: 42, tall: 150 }, diver: { half: 11, tall: 30 }, eel: { half: 40, tall: 44 }, angler: { half: 62, tall: 90 }, listener: { half: 11, tall: 56 }, collector: { half: 42, tall: 112 }, mower: { half: 14, tall: 40 }, searcher: { half: 11, tall: 56 }, man: { half: 9, tall: 48 } };
const LIFE: Record<Small, number> = { fisher: 38, hound: 18, whaler: 34, bearer: 66, jailer: 50, wretch: 20, ladler: 40, husk: 70, shrike: 22, warden: 44, echo: 46, lurer: 40, listener: 36, mower: 40 };
/** So long everything stands still when a great one has had the last blow. */
const LAST = 26;
/** How whoever he kills goes down, as his weapon is: from how heavy a blow it carries him off his feet, how high and how far. Out of a dive it only drives him into the ground. */
const FALLS: Record<Arm, { from: number; up: number; far: number }> = { sword: { from: 12, up: 2.7, far: 4.6 }, shard: { from: 99, up: 0, far: 2 }, quill: { from: 99, up: 0, far: 1.4 }, anchor: { from: 0, up: 3.5, far: 7.4 } };
/** And how long both of them stand still for a blow of it. */
const HALTS: Record<Arm, number> = { sword: 1, shard: .75, quill: 1, anchor: 1.25 };
/** What one stroke of his bell costs, and how far it carries. */
export const PEAL = { price: 30, reach: 250, daze: 95 } as const;
export { EMBER } from './flint';
/** Who comes out of the ground: how far from the middle of the picture, how far down the street, after how many ticks, and what it is. */
export type Come = readonly [x: number, z: number, after: number, who?: Small, grim?: boolean];
/** `at`: where the street closes behind him. */
export interface Wave { at: number; foes: readonly Come[] }
// Every fight in the village brings one new thing, and the last one brings all of them.
export const WAVES: readonly Wave[] = [
  { at: 300, foes: [[150, 40, 0], [-250, 24, 60]] },
  { at: 930, foes: [[190, 20, 0, 'hound'], [-230, 52, 40, 'hound'], [220, 36, 230, 'hound']] },
  { at: 1440, foes: [[255, 34, 0, 'whaler'], [130, 58, 50], [-240, 20, 150]] },
  { at: 1950, foes: [[190, 36, 0, 'bearer'], [-240, 24, 260, 'hound'], [-200, 56, 290, 'hound']] },
  { at: 2460, foes: [[210, 40, 0, 'bearer'], [-265, 26, 90, 'whaler'], [150, 14, 330], [-150, 60, 360], [240, 30, 560, 'hound'], [-240, 50, 590, 'hound']] },
];
/** In the belly of the stranded ship they also come from above, out of the ropes. */
export const HOLD: readonly Wave[] = [
  { at: 400, foes: [[96, 30, 0], [-130, 52, 26], [190, 14, 90], [-60, 16, 330, 'hound'], [60, 60, 350, 'hound']] },
  { at: 900, foes: [[200, 36, 0, 'bearer'], [-250, 34, 60, 'whaler'], [-90, 20, 210], [120, 60, 240], [0, 38, 480]] },
];
/** The net-mender: where she sits, from where he sees what she does there, and where he stands when he tries again. */
const NEST = { x: 1560, near: 1392, again: 1330 } as const;
/** The two who wait at the end of a street: from where they see him, where they are, and where he stands when he tries again. The stoker sits where nobody sees him from the last fight. */
const LONE = { cells: { near: 2130, x: 2404, again: 2084 }, foundry: { near: 2290, x: 2545, again: 2200 } } as const, COAL = [2050, 2270, 2468] as const;
/** The wheel stands still and every door is open. He walks out the way he came, with Morrow's chain. */
export const OUT: readonly Wave[] = [
  { at: 430, foes: [[205, 36, 0, 'jailer'], [-215, 24, 30, 'jailer'], [230, 60, 200, 'hound'], [-240, 50, 420, 'jailer'], [250, 20, 440, 'hound']] },
  { at: 1000, foes: [[230, 34, 0, 'bearer'], [250, 60, 40, 'whaler'], [-230, 30, 260, 'jailer'], [-250, 52, 480, 'whaler'], [210, 14, 520, 'jailer']] },
  { at: 1570, foes: [[215, 40, 0, 'jailer'], [-235, 40, 40, 'bearer'], [250, 14, 240, 'whaler'], [240, 58, 420, 'hound'], [-250, 20, 440, 'hound'], [220, 34, 700, 'bearer'], [-230, 24, 760, 'jailer']] },
];
/** Whoever he was cruel to in there no longer lets him pass. */
const FOUL: readonly Come[] = [[120, 20, 150, 'wretch'], [-120, 56, 190, 'wretch']];
/** After the bell has fallen the sea comes into the church. He has the bell's voice now. */
export const FLOOD: readonly Wave[] = [
  { at: 0, foes: [[110, 30, 0], [170, 56, 10], [-120, 22, 20], [-190, 52, 30]] },
  { at: 0, foes: [[200, 40, 0, 'bearer'], [-210, 20, 40, 'hound'], [-240, 56, 50, 'hound'], [250, 14, 70, 'hound']] },
  { at: 0, foes: [[-250, 34, 0, 'whaler'], [260, 34, 30, 'whaler'], [130, 20, 60], [-120, 56, 80], [190, 60, 100, 'bearer']] },
];
/** Back in the prison: first those who crawl, then those who hold the keys. */
export const CELLS: readonly Wave[] = [
  { at: 430, foes: [[130, 30, 0, 'wretch'], [-170, 50, 30, 'wretch'], [215, 14, 60, 'wretch'], [-80, 12, 230, 'wretch'], [100, 62, 250, 'wretch'], [240, 40, 270, 'wretch'], [-230, 30, 480, 'wretch'], [150, 20, 500, 'wretch']] },
  { at: 1000, foes: [[215, 36, 0, 'jailer'], [80, 58, 60, 'wretch'], [-60, 14, 80, 'wretch'], [-225, 30, 300, 'jailer'], [240, 60, 560, 'jailer']] },
  { at: 1570, foes: [[200, 40, 0, 'bearer'], [-235, 24, 60, 'jailer'], [90, 62, 120, 'wretch'], [240, 16, 380, 'hound'], [-250, 56, 400, 'hound'], [230, 30, 640, 'jailer']] },
  { at: 2130, foes: [[225, 34, 0, 'jailer'], [-235, 40, 30, 'jailer'], [110, 14, 90, 'wretch'], [-100, 62, 110, 'wretch'], [200, 58, 460, 'bearer'], [-240, 14, 500, 'whaler'], [60, 30, 760, 'wretch'], [-140, 40, 780, 'wretch'], [240, 24, 820, 'jailer']] },
];
/** Those who come through the boy's door when a wall falls. Some of them come from behind, out of the hole in the floor. */
export const HEARD: readonly Wave[] = [
  { at: 1e9, foes: [] },
  { at: 1e9, foes: [[200, 20, 0, 'jailer'], [200, 40, 90, 'wretch'], [200, 30, 210, 'jailer'], [-200, 40, 330, 'wretch'], [200, 24, 460, 'jailer'], [-200, 26, 500, 'wretch']] },
  { at: 1e9, foes: [[200, 24, 0, 'bearer'], [200, 50, 50, 'jailer'], [-200, 20, 150, 'jailer'], [-200, 50, 230, 'wretch'], [200, 30, 380, 'jailer'], [200, 54, 440, 'wretch'], [-200, 36, 620, 'jailer'], [-200, 20, 680, 'jailer'], [200, 40, 760, 'wretch']] },
];
/** The night on the raft. They come up over the edge behind and over the one in front, and most of them were fishermen once. The last fight there is maw.ts. */
export const BOARD: readonly Wave[] = [
  { at: 1e9, foes: [] },
  { at: 1e9, foes: [[-150, 20, 0], [170, 50, 40], [60, 12, 200], [-220, 50, 230, 'hound'], [220, 20, 260, 'hound']] },
  { at: 1e9, foes: [[210, 24, 0, 'bearer'], [-210, 20, 40, 'whaler'], [120, 56, 90], [-120, 50, 240], [-230, 14, 420, 'hound'], [230, 56, 440, 'hound'], [200, 20, 620, 'whaler'], [-180, 44, 680, 'fisher', true]] },
];
/** The reeds. They are all in there already, and only the tips give them away (reeds.ts). The first of the second fight comes running through the whole field. */
export const SEDGE: readonly Wave[] = [
  { at: 820, foes: [[76, 38, 0], [-150, 40, 60, 'hound'], [206, 54, 90], [70, 10, 330, 'hound']] },
  { at: 1590, foes: [[300, 36, 0, 'mower'], [190, 7, 210, 'hound'], [110, 65, 260], [270, 65, 520, 'mower']] },
  { at: 2560, foes: [[-126, 35, 0, 'mower'], [190, 39, 40], [262, 57, 90, 'mower'], [-200, 62, 330, 'hound'], [184, 10, 470], [262, 23, 640, 'mower', true]] },
];
/** The market. Those who already stand there are in market.ts, these come out of the heaps. After the second fight nobody is left but him who sells. */
export const STALLS: readonly Wave[] = [
  { at: 840, foes: [[250, 22, 300, 'listener'], [-250, 52, 460, 'listener']] },
  { at: 1330, foes: [[-200, 22, 0, 'listener'], [210, 50, 24, 'listener'], [60, 12, 210, 'listener', true], [-250, 52, 380], [250, 20, 520], [-120, 60, 640, 'listener']] },
];
/** The foundry. First those who throw, then those who no longer feel anything. */
export const FORGE: readonly Wave[] = [
  { at: 430, foes: [[215, 36, 0, 'ladler'], [-190, 56, 80], [-230, 20, 260, 'ladler'], [150, 14, 330]] },
  { at: 1000, foes: [[150, 36, 0, 'husk'], [-235, 20, 300, 'ladler'], [225, 58, 520, 'husk']] },
  { at: 1570, foes: [[230, 18, 0, 'ladler'], [245, 58, 30, 'ladler'], [-190, 40, 150, 'husk'], [-250, 18, 460, 'hound'], [250, 50, 480, 'hound'], [-240, 56, 700, 'jailer']] },
  { at: 2130, foes: [[170, 36, 0, 'husk'], [-190, 48, 40, 'husk'], [240, 16, 200, 'ladler'], [-250, 24, 480, 'ladler'], [215, 40, 700, 'bearer'], [130, 60, 980, 'husk']] },
];
/** The lift. Whoever stands at the very back (0) waits behind the railing of a gangway, everybody else drops onto it from above (lift.ts). */
export const DECK: readonly Wave[] = [
  { at: 1e9, foes: [[-190, 0, 0, 'ladler'], [192, 0, 0, 'jailer'], [84, 0, 250, 'jailer'], [-84, 0, 420, 'ladler']] },
  { at: 1e9, foes: [[-84, 0, 0, 'jailer'], [84, 0, 10, 'jailer'], [-190, 0, 40, 'ladler'], [20, 40, 330, 'husk'], [170, 30, 560, 'wretch'], [-170, 52, 590, 'wretch'], [-60, 20, 760, 'jailer']] },
  { at: 1e9, foes: [[-120, 44, 0, 'husk'], [150, 24, 220, 'husk'], [-200, 20, 430, 'ladler'], [200, 50, 620, 'jailer'], [0, 30, 900, 'husk', true]] },
];
/** The bridge. What comes out of the clouds first comes alone, then the rods, then the storm itself is a weapon. */
export const SPAN: readonly Wave[] = [
  { at: 430, foes: [[190, 36, 0, 'shrike'], [-170, 50, 120], [-230, 24, 330, 'shrike'], [170, 18, 380]] },
  { at: 1000, foes: [[210, 36, 0, 'warden'], [-160, 54, 60], [-215, 20, 300, 'warden'], [130, 60, 330], [230, 14, 560, 'shrike']] },
  { at: 1570, foes: [[215, 36, 0, 'bearer'], [-230, 20, 60, 'shrike'], [230, 58, 120, 'shrike'], [-240, 44, 460, 'warden'], [250, 24, 620, 'ladler']] },
  { at: 2130, foes: [[220, 24, 0, 'warden'], [-200, 50, 40, 'shrike'], [200, 60, 80, 'shrike'], [-240, 34, 420, 'husk'], [230, 14, 440, 'jailer'], [240, 40, 760, 'warden'], [-160, 16, 800, 'shrike'], [160, 56, 840, 'shrike'], [-220, 36, 880, 'bearer']] },
];
/** Nobody holds them back any more. He has her storm now. */
export const GALE: readonly Wave[] = [
  { at: 0, foes: [[190, 30, 0, 'shrike'], [-200, 50, 20, 'shrike'], [240, 58, 40, 'shrike'], [-150, 22, 60], [150, 50, 90]] },
  { at: 0, foes: [[230, 24, 0, 'warden'], [-230, 48, 20, 'warden'], [120, 60, 120, 'shrike'], [-120, 14, 140, 'shrike'], [200, 40, 300, 'bearer'], [-210, 30, 340, 'whaler'], [150, 14, 480, 'shrike'], [-150, 56, 500, 'shrike']] },
  { at: 0, foes: [[-240, 36, 0, 'warden'], [240, 20, 40, 'whaler'], [180, 56, 80, 'shrike'], [-180, 16, 100, 'shrike'], [60, 40, 260, 'shrike'], [-220, 58, 420, 'husk'], [240, 40, 520, 'warden'], [-240, 20, 660, 'bearer'], [200, 60, 700, 'husk'], [-160, 50, 900, 'shrike'], [160, 16, 920, 'shrike'], [0, 34, 940, 'shrike']] },
];
/** The drowned village. First only lights on the water, then somebody who knows his every move, and at the end both of him. */
export const MIRROR: readonly Wave[] = [
  { at: 430, foes: [[170, 40, 0, 'lurer'], [-190, 24, 90, 'lurer'], [120, 60, 300], [-150, 50, 330], [210, 20, 420, 'lurer']] },
  { at: 1000, foes: [[130, 38, 0, 'echo'], [-200, 56, 260, 'lurer'], [180, 18, 420, 'echo']] },
  { at: 1570, foes: [[220, 34, 0, 'bearer'], [-210, 20, 60, 'lurer'], [160, 58, 200, 'echo'], [-230, 44, 420, 'whaler'], [200, 22, 620, 'lurer'], [240, 50, 700, 'shrike']] },
  { at: 2130, foes: [[140, 24, 0, 'echo'], [-140, 52, 20, 'echo'], [210, 60, 240, 'lurer'], [-210, 16, 260, 'lurer'], [230, 36, 560, 'husk'], [-240, 40, 640, 'warden'], [120, 40, 900, 'echo'], [-190, 30, 960, 'lurer']] },
];
/** Every time somebody large has been brought to his knees it takes so much more to do it again. */
const FIRMER = 60;
/** The ringer out of his corner: so near a wall has to be, so many ticks he walks and up to so many more, so fast; for so long whoever stands there sees him come, and so far before him are his feet. */
/** After so many blows without a pause of `lets` ticks between them he makes himself room, and not again for `rests` ticks. */
const FENDS = { after: 3, lets: 90, rests: 130 } as const;
const PAST = { near: 90, takes: 84, more: 40, v: 1.6, warns: 26, feet: 40 } as const, TRAMPLES: Hit = { dmg: 7, from: 0, to: 40, depth: 20, push: 4.2, lift: 3.2, stop: 5, shake: 4 };
const NEUTRAL = new Set(['idle', 'walk', 'run', 'land', 'guard', 'hold']);
const AIR = new Set(['rise', 'float', 'drop', 'eddy']);
/** What he can break off with a roll, any time. What he paid for with rage he sees through. */
const BLOWS = /^(cut\d|slam|dash|quick\d|stab|throw\d|haul\d|graze|recall|crash)$/;
/** Sounds of the sword on its way: while it burns there is fire in them. */
const SWINGS = new Set(['slash', 'wide', 'thrust', 'round', 'heavy', 'dash', 'qcut', 'qstab']);
/** Out of the first blow the heavy one begins here: he has the sword over his head already. */
/** So long after a roll the next one can begin, in ticks: whoever only rolls is no faster than whoever runs. */
const WINDED = 24;
/** What each blade does when he strikes up at somebody over him, and how he takes one of them up off his back. */
const UPS: Partial<Record<Arm, string>> = { sword: 'cut6', shard: 'stab', anchor: 'haulup' }, WIELDS: Record<Arm, string> = { sword: 'wieldsword', shard: 'wieldshard', quill: 'wieldshard', anchor: 'wieldanchor' };
const RAISED = MOVES.hero.slam.steps.findIndex(s => s.pic === 'H15');
/** Here he slams his boot down in his run: it is only as long as the way to the first one in front of him. */
const SLAMS = MOVES.hero.dash.steps.findIndex(s => s.pic === 'Rc11');

/** So far he goes in a scene with every tick. */
const STROLL = .51;
export interface Scene {
  len: number; beats: { at: number; act: (w: World) => void }[]; t: number; next: number; done: (w: World) => void;
  /** Where a world is `lean` only these stretches of it are played, from one tick to another: somebody comes, or goes, or what a blow has done. All the rest happens at once. */
  brief?: readonly (readonly [from: number, to: number])[];
}

/** What each blade is worth over the stones: the short one strikes oftener and the anchor farther than the long one, so they go a little less deep. */
const HEFTS: Record<Arm, number> = { sword: 1, shard: .93, quill: 1, anchor: .85 };
export class World {
  /** Where the picture stands. It goes after `cam`, but softly; the rules go by `cam` (the walls of a fight, who waits outside), and only the painter knows of this one. */ pane = 0;
  /** How far it looks ahead of him, how fast it goes, where `cam` was left, and whether the question is where the picture wants to be. */ private ahead = 0; private pace = 0; private left = 0; private soft = false;
  tick = 0; cam = 0; actors: Actor[] = []; rings: Ring[] = []; beats: Beat[] = []; bolts: Bolt[] = []; peals: Peal[] = [];
  /** The powers he has won. */
  gifts = new Set<string>(); private waves: readonly Wave[] = [];
  /** Behind the next corner there are more of them. */
  get more() { return this.wave < this.waves.length - 1; }
  /** The sea has come into the church after the bell fell. */
  flood: boolean;
  /** He walks back through the village, and nobody is there any more. */
  readonly empty: boolean;
  /** Only what is played: of every scene no more than its brief stretches (Scene.brief). */
  readonly lean: boolean;
  /** On his way out of the prison, and whether he spared Morrow. Null before that. */
  readonly out: boolean | null;
  /** He has rung his bell at least once, so nobody has to show him how any more. */
  rung = false;
  hero: Actor; giant: Actor | null = null;
  /** She waits at the end of the ship. `met`: he knows by now that she is not his daughter. */
  mender: Actor | null = null; met = false; readonly snare = new Snare();
  /** The jailer of his three years, at the wheel. */
  morrow: Actor | null = null; readonly gaol = new Gaoler(); readonly grip = new Grip(); readonly chain = new Chain();
  /** He has thrown his chain once: nobody has to show him how any more. The same for the fire on his sword. */
  roped = false; lit = false;
  /** The smith who counts, what he and his people throw, and how long the sword still burns. */
  sevrin: Actor | null = null; readonly smith = new Smith(); readonly slag = new Slag(); hot = 0;
  /** Lightning and the rods that call it, the feathers that fly, and she who keeps the bridge. `flown`: he has passed behind somebody once. */
  veyra: Actor | null = null; readonly mother = new Nest(); readonly storm = new Storm(); readonly quills = new Quills(); readonly flight = new Flash(); flown = false;
  /** Her storm has nobody left who holds it, and it takes the bridge. */
  readonly ruin: Ruin | null;
  /** The last evening, and nobody knows it yet. */
  readonly eve: Eve | null = null;
  /** That evening, or any other one he remembers (past.ts). */
  readonly past: Past | null = null; readonly hide: Hide | null = null; readonly cove: Cove | null = null; readonly carry: Carry | null = null;
  /** The night they came. He has no blade in it, and nobody falls: it has rules of its own. */
  readonly night: Night | null = null;
  /** The cellar under the cells. He swims in it, and it has rules of its own as well. */
  readonly sunk: Sunk | null = null; readonly rise: Rise | null = null;
  /** One of those that look after themselves (stretch.ts). */
  readonly stretch: Stretch | null = null;
  /** The ground here has heights, and the street has no depth (land.ts). */
  get land() { return this.stretch?.land ?? null; }
  /** Somebody in the village who only wants to go home (homing.ts). */
  readonly homing: Homing | null = null;
  /** The stranded ship leans every now and then (heel.ts). */
  readonly heel: Heel | null = null;
  /** Three cells in a row, and the boy from the last one (lad.ts). */
  readonly den: Den | null = null; readonly raft: Raft | null = null; readonly market: Market | null = null; readonly reeds: Reeds | null = null; stand: Stand | null = null; readonly lift: Lift | null = null; surf: Surf | null = null; readonly ears = new Ears(); lad: Lad | null = null;
  /** The hall of the hammers. */
  readonly mill: Mill | null = null;
  /** The last one: her hand on the street, and everything else she is. */
  child: Actor | null = null; readonly waif = new Waif(); /** The same place years later: now he stands there, and somebody comes for him. */ turned: Turned | null = null; /** What stands here does what he does. */ keeper: Keeper | null = null;
  arm: Arm = 'sword'; readonly two = new Two();
  /** What he can still take back of his last wounds. */
  readonly owed = new Owed(); /** Who struck him last, and when. */ private bitten = { by: -1, at: -99 };
  /** On the shoulders of whoever staggers. */
  readonly mount = new Mount();
  /** On a run (run.ts): what he carries and where he is. Null in the story. `twin`: he himself, at the end of it. */
  run: Run | null = null; scars: Scars | null = null; lights: Light[] = []; private picks = 0;
  twin: Actor | null = null; readonly himself = new Himself(); hard: Hard; wide: number;
  /** The two who wait between the chapters: the one who carries his brother, and the one who is never warm. `up`: he has met them. */
  yoke: Actor | null = null; readonly bond = new Bond(); stoker: Actor | null = null; readonly furnace = new Furnace(); up = false;
  /** What he is doing just now, as Sevrin sees it: a new number for every new thing he begins. */
  deed = { n: 0, kind: '' }; private skims = 0; /** Something has thrown him up again: he can strike in the air as if he had just leapt. */ rests() { this.skims = 0; } private quicks = 0;
  rage = 0; phase = 1; wave = -1; locked = false; slow = 0; over = false;
  /** 'cold' is grief, 'hope' after her voice, 'rage' once he hears her suffer. */
  mood: 'cold' | 'hope' | 'rage' = 'cold';
  scene: Scene | null = null;
  /** Where the story walks him to while a scene runs. */
  lead: number | null = null; /** A scene lets him hold his guard. */ braces = false;
  /** How near one stands while it runs (lens.ts). */
  lens: Lens | null = null;
  /** While it runs, nobody else on the street can move. */
  great: Feat | null = null; ulti: Ulti = 'hand';
  /** What stands around here, and everything he can do with it (yard.ts). A run has none of that. */
  /** How many lights he has found, those of just now with them. */ bright = 0; yard: Yard | null = null; finds: readonly string[] = []; /** The lights he has found so far, in places with heights. */ stars: readonly string[] = []; /** The fires he has woken (hearths.ts). */ fires: readonly string[] = []; /** What he has fetched (trove.ts). */ trove: readonly string[] = []; /** He has been through here and comes back: whoever only waits there waits there again, but what could happen only once has happened. */ back = false;
  /** Nobody is left who would lift a hand against him. */
  quiet = false;
  private heavyFeet = 0; // ticks he can only walk, right after standing up
  /** For so many ticks he doesn't roll again: he has to come to his feet first. */ private winded = 0;
  /** What he has sworn to and can do since then (sworn.ts). Nobody has asked: he can do everything. */ sworn: ReadonlySet<Oath> | null = null; /** What he has become (grown.ts), and what he carries (coins.ts). */ grown: Grown = fresh(); readonly purse: Purse;
  /** How much deeper the blade in his hand goes than on the first day. */ get keen() { return edge(this.grown, this.arm) * (this.land ? HEFTS[this.arm] : 1); }
  /** He has grown, by the fire: it counts at once. */ grows(g: Grown) { const more = bears(g) - bears(this.grown); this.grown = g; if (more > 0) { this.hero.max += more; this.hero.hp = this.hero.max; } }
  /** He has given one more word, by the fire: it counts at once. */ swears(all: readonly Oath[]) { this.sworn = new Set(all); } knows(o: Oath) { return !this.sworn || this.sworn.has(o); }
  /** What his word has given him. */ readonly given = new Given(); /** What the sea lends him. */ readonly lent: Lent; /** Whoever kneels, and what comes of it. */ readonly last = new LastBlow();
  private queue: { foe: number; in: number }[] = [];
  private ids = 1; private seed: number; private hush = false;
  held: Pad = REST; private want = { attack: 99, jump: 99, guard: 99, rage: 99, swap: 99 };
  private holdA = 0; private guardAge = 99; /** When the blade last sank without having met anything, and whether it was raised again too soon after it. */ private sank = -999; private dull = false;

  constructor(public place: Place, opts: { lent?: readonly Loan[]; loan?: Loan | null; intro?: boolean; wave?: number; seed?: number; rage?: number; flood?: boolean; gifts?: readonly string[]; rung?: boolean; roped?: boolean; lit?: boolean; out?: boolean | null; arm?: Arm; spare?: Arm | null; more?: readonly Arm[]; flown?: boolean; half?: 'plea' | 'dark' | 'song' | 'last' | 'turned' | 'keeper' | 'bows' | 'wakes'; fall?: boolean; hard?: Hard; run?: Run; stars?: readonly string[]; fires?: readonly string[]; trove?: readonly string[]; back?: boolean; finds?: readonly string[]; first?: boolean; empty?: boolean; past?: Memory; from?: From; homed?: boolean | null; lean?: boolean; sworn?: readonly Oath[]; grown?: Grown; purse?: { readonly have: number; readonly lost: Lost | null; readonly iron: number } } = {}) {
    if (opts.grown && !opts.run) this.grown = opts.grown; this.purse = opts.run ? new Purse() : new Purse(opts.purse?.have, opts.purse?.lost, opts.purse?.iron);
    this.lent = new Lent(opts.lent, opts.loan); this.lean = !!opts.lean; if (opts.sworn && !opts.run) this.sworn = new Set(opts.sworn); this.hard = opts.hard ?? 1; this.wide = WIDTH[place]; if (opts.run) { this.run = opts.run; this.scars = new Scars(opts.run); opts = { ...opts, gifts: opts.run.gifts, arm: opts.run.arm, spare: opts.run.spare, rage: opts.run.rage, rung: true, roped: true, lit: true, flown: true, intro: false, ...(opts.run.lair && place === 'wreck' ? { wave: HOLD.length } : {}) }; this.ulti = opts.run!.ulti; }
    if (opts.half === 'turned') { this.turned = new Turned(); this.wide = AWAY.wide; opts = { ...opts, gifts: [], arm: 'sword', spare: null, rage: 0, finds: [] }; } this.stars = opts.half === 'turned' ? [] : opts.stars ?? []; this.fires = opts.fires ?? []; this.trove = opts.trove ?? []; this.back = !!opts.back; this.seed = opts.seed ?? 7; this.flood = !!opts.flood; this.out = opts.out ?? null; this.rung = !!opts.rung; this.roped = !!opts.roped; this.lit = !!opts.lit; this.arm = opts.arm ?? 'sword'; this.two.spare = opts.spare && opts.spare !== this.arm ? opts.spare : null; if (this.two.spare && !opts.run) this.two.more = (opts.more ?? []).filter(a => a !== this.arm && a !== opts.spare); this.flown = !!opts.flown; this.empty = !!opts.empty; this.ruin = opts.fall ? new Ruin(opts.wave ?? 0) : null; if (this.ruin) this.wide = RUIN.wide;
    const plan = stretchOf(place); this.waves = this.ruin || opts.empty ? [] : plan ? plan.waves : place === 'village' ? WAVES : place === 'wreck' ? HOLD : place === 'cells' ? this.out === null ? CELLS : this.out ? OUT : OUT.map(v => ({ ...v, foes: [...v.foes, ...FOUL] })) : place === 'foundry' ? FORGE : place === 'bridge' ? SPAN : place === 'sea' ? MIRROR : place === 'den' ? HEARD : place === 'raft' ? BOARD : place === 'shells' ? STALLS : place === 'reeds' ? SEDGE : place === 'lift' ? DECK : opts.flood ? FLOOD : []; if (this.run && !this.run.lair) { this.waves = street(this.run); this.wide = Math.min(this.wide, this.waves[this.waves.length - 1].at + 560); } this.waves = crowds(this.waves, this.hard);
    const start = place === 'home' ? HOME.from : place === 'reeds' ? REED.again[opts.wave ?? 0] || REED.from : place === 'den' ? opts.wave ? DEN.again : DEN.hole : place === 'raft' ? RAFT.begins : place === 'lift' ? opts.wave ? 320 : LIFT.begins : place === 'rise' ? 320 : plan ? plan.starts[opts.wave ?? 0] ?? plan.starts[0] : place === 'shells' ? opts.wave ? opts.wave > 1 ? MART.again : MART.ears[2] - 80 : MART.from : opts.empty ? this.wide - 40 : place === 'sunk' ? opts.intro ? 72 : SUNK.from[opts.wave ?? 0] : place === 'mill' ? opts.wave ? MILL.from[opts.wave] : opts.intro ? 30 : MILL.from[0] : place === 'night' ? opts.intro ? 40 : NIGHT.from[opts.wave ?? 0] : this.ruin ? this.ruin.arch ? RUIN.arch + 60 : opts.wave ? RUIN.half : opts.intro ? 60 : RUIN.from : this.run && !this.run.lair ? 60 : place === 'deep' ? opts.run ? 480 : this.turned ? opts.intro ? AWAY.comes : AWAY.stands : opts.intro ? 380 : 560 : opts.half ? opts.half === 'plea' ? PLEA.from : 420 : place === 'flooded' ? 330 : place === 'wheel' || place === 'crucible' || place === 'pier' ? opts.intro ? 60 : 200 : place === 'church' ? opts.flood ? 420 : 190 : opts.wave ? this.waves[opts.wave] ? this.waves[opts.wave].at - 90 : place === 'wreck' ? NEST.again : LONE[place as 'cells' | 'foundry'].again : opts.intro ? 20 : 170; opts.gifts?.forEach(g => this.gifts.add(g));
    this.hero = this.spawn(plan?.who ?? (place === 'night' || place === 'home' ? 'pair' : place === 'hide' || place === 'cove' ? 'dad' : place === 'sunk' || place === 'rise' ? 'diver' : 'hero'), start, 40, opts.empty ? -1 : 1, this.run?.most ?? 100 + 5 * (opts.finds?.length ?? 0) + STAR * (this.bright = this.stars.length) + bears(this.grown)); if (this.run) this.hero.hp = Math.min(this.run.hp, this.hero.max);
    if (opts.wave) this.wave = opts.wave - (place === 'den' || place === 'raft' ? 0 : 1); if (place === 'foundry' && !this.run) this.furnace.pile(COAL);
    this.rage = opts.rage ?? (plan ? plan.rage ?? 60 : this.out === null && !/^(foundry|mill|crucible|flooded|sunk|bridge|pier|sea|deep|raft|shells|lift)$/.test(place) ? 0 : 60);
    let begins: Script | null = null;
    if (plan) this.mood = plan.mood; else if (/^(home|raft|shells|reeds|hide|cove)$/.test(place)) this.mood = 'hope'; else if (place === 'den' || place === 'lift') this.mood = 'cold';
    else if (place === 'mill') { this.wave = opts.wave ?? 0; this.up = this.wave > 3; this.mill = new Mill(this, this.wave, !!opts.intro); if (opts.intro) this.play(millIntro()); }
    else if (place === 'rise') { this.wave = opts.wave ?? 0; this.mood = 'cold'; this.rise = new Rise(this, this.wave); }
    else if (place === 'sunk') { this.wave = opts.wave ?? 0; this.mood = 'cold'; this.sunk = new Sunk(this, this.wave); if (opts.intro) this.play(goesDown()); }
    else if (place === 'night') { this.wave = opts.wave ?? 0; this.mood = 'hope'; this.night = new Night(this, this.wave); if (opts.intro) this.play(theyCame()); }
    else if (opts.flood) { // the bell lies where it fell
      const g = this.giant = this.spawn('giant', 600, 30, -1, 600); g.hp = 0; g.move = 'dying'; g.step = MOVES.giant.dying.steps.length - 1; this.gifts.add('bell'); this.rage = Math.max(this.rage, 60); this.beats = []; if (opts.run || !opts.intro) this.play(floodComes());
    } else if (place === 'church') {
      this.giant = this.spawn('giant', 560, 36, -1, 600); this.giant.wait = 70; this.mood = 'hope';
      if (opts.intro) this.play(churchIntro());
    } else if (this.run?.lair && this.run.way!.other) {
      if (place === 'wheel') this.chained(590); else { this.heaped(590); this.furnace.pile([170, 500, 830]); } this.up = true; this.boss!.wait = 60;
    } else if (place === 'wheel') {
      this.morrow = this.spawn('morrow', 590, 36, -1, 760); this.morrow.wait = 60; if (opts.intro) this.play(morrowIntro());
    } else if (place === 'crucible' || place === 'flooded') {
      const a = this.sevrin = this.spawn('sevrin', place === 'flooded' ? 580 : 590, 36, -1, 900); a.wait = 60;
      if (place === 'flooded') { a.hp = a.max / 2; this.phase = 2; this.gifts.add('ember'); this.mood = 'rage'; if (opts.intro) { this.set(this.hero, 'under'); this.set(a, 'away'); this.smith.rise(this); } } else if (opts.intro) this.play(sevrinIntro());
    } else if (place === 'deep' && this.run) {
      this.twin = this.spawn('twin', 690, 36, -1, 1080); this.set(this.twin, 'rise');
    } else if (place === 'deep') {
      const a = this.child = this.spawn('child', 700, 36, -1, 760); a.wait = 80;
      if (this.turned) this.turned.begins(this, a, !!opts.intro); else if (opts.half === 'keeper' || opts.half === 'bows' || opts.half === 'wakes') { a.hp = a.max / 2; this.mirrors(!!opts.intro, opts.half === 'wakes'); if (opts.half === 'bows') { a.hp = 1; this.waif.up = 0; this.keeper!.bows(this); } } else if (opts.half) { a.hp = a.max / 2; this.phase = 2; this.mood = 'hope'; if (opts.half === 'last') { this.waif.waits(this); this.play(whatIsLeft()); } else { this.waif.begins(this); if (opts.intro) { this.hero.z = 11; this.play(finishIt()); } else this.waif.once!.begun = true; } } else if (opts.intro) this.play(childIntro());
    } else if (place === 'pier') {
      const a = this.veyra = this.spawn('veyra', 620, 36, -1, 1120); a.wait = 60;
      if (opts.half) { a.hp = a.max / 2; this.phase = 2; this.mother.mercy = 0; this.mood = 'cold'; if (opts.half === 'plea') { a.x = PLEA.at; this.mother.plea = { t: 0, blows: false, braced: false }; this.set(a, 'bar'); this.set(this.hero, 'bowed'); } else { this.mother.dark = true; a.x = 760; } }
      else if (opts.intro) this.play(veyraIntro());
    } else {
      if (opts.empty) { this.quiet = true; this.mood = 'cold'; } else if (opts.intro) { if (this.ruin) this.play(bridgeFalls()); else begins = place === 'sea' ? seaIntro() : place === 'bridge' ? bridgeIntro() : place === 'wreck' ? wreckIntro() : place === 'cells' ? this.out === null ? cellsIntro() : openDoors() : place === 'foundry' ? foundryIntro() : villageIntro(); } else this.mood = place === 'cells' && !this.out || place === 'foundry' || place === 'bridge' || place === 'sea' ? 'cold' : 'hope';
      if (place === 'wreck' && opts.wave === HOLD.length) { this.nest(); this.met = this.locked = true; this.mood = 'cold'; this.wave = HOLD.length; this.mender!.face = -1; this.set(this.mender!, 'rise'); }
      else if (this.ruin) { this.ruin.loose = !opts.intro && !this.ruin.arch; if (opts.wave) { this.gifts.add('storm'); this.wave = 1; } } else if (opts.wave && !this.waves[opts.wave]) { this.waits(); this.up = this.locked = true; this.mood = 'cold'; this.wave = this.waves.length; if (this.yoke) this.set(this.yoke, 'warns'); else this.furnace.opens(this); }
    }
    if (this.run) { this.mother.mercy = 0; const k = this.boss; if (k && this.run.lair) { k.max = k.hp = Math.round(k.max * FORCE[this.run.layer] * (this.run.way!.other ? FIRM : SOFT[this.run.way!.land] ?? 1)); } this.play(stepsIn(this.yoke ? 110 : this.stoker ? 68 : 0)); }
    else if (!opts.intro && !opts.empty && !plan?.who && opts.half !== 'plea' && !this.turned && !this.night && !this.sunk && !this.rise && !/^(home|hide|cove)$/.test(place)) this.set(this.hero, 'wake');
    if (!this.run) { this.finds = opts.finds ?? []; this.yard = new Yard(); if (place === 'wreck') this.heel = new Heel(this); if (place === 'home') { if (opts.past === 'lost' || opts.past === 'carry') this.past = this.carry = new Carry(this, opts.past === 'lost'); else this.past = this.eve = new Eve(this); } else if (place === 'hide') this.past = this.stand = this.hide = new Hide(this, opts.from ?? { x: 2640, z: 20, cam: HIDE.cam }); else if (place === 'cove') this.past = this.cove = new Cove(this); else if (place === 'den') this.den = new Den(this, opts.wave ?? 0, !!opts.intro); else if (place === 'raft') this.raft = new Raft(this, opts.wave ?? 0); else if (place === 'shells') this.market = new Market(this, opts.wave ?? 0); else if (place === 'reeds') { this.stand = this.reeds = new Reeds(this, opts.wave ?? 0); if (opts.intro) this.play(intoReeds()); } else if (place === 'lift') this.lift = new Lift(this, this.waves, opts.wave ?? 0); else if (plan) this.stretch = plan.begins(this, opts.wave ?? 0, !!opts.intro); else furnish(this, opts); if (place === 'village' && !this.ruin) this.homing = new Homing(this, opts.homed ?? null, !!opts.empty); if (begins) meanwhile(this, begins); if (opts.flood && opts.intro) strikesIt(this, () => floodComes(true)); if (along(this) && !this.turned) this.lad = new Lad(this, this.hero.x + (place === 'sea' ? 130 : place === 'deep' ? -190 : -44), 10); }
    if (this.ruin?.arch) { this.gather(); this.lad!.a.x = this.hero.x + 30; } if (opts.half === 'wakes') this.keeper!.gone(this);
    this.cuts();
  }
  /** The last arch. He can't go any further, and everything that lived on her storm comes here. */
  gather() { this.waves = GALE; this.wave = -1; this.locked = true; this.rage = Math.max(this.rage, 60); this.play(galeComes()); }

  /* ---------- small tools ---------- */
  rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  /** While something is left out nobody hears it. But what still sounds stops, and where the story goes on from in the middle of it, it goes on. */
  say(b: Beat) { if (!this.hush || b.k === 'quiet' || b.k === 'seen' && b.pic === 'parts') this.beats.push(b); }
  cue(name: string, x: number, pitch?: number, level?: number) { this.say({ k: 'cue', name, x, pitch, level }); }
  /** What is under the hiss of a cut: that somebody of flesh and bone was hit. What ends them, and whatever is heavy, goes on into the ground; many small ones together don't become a rumble. */
  private weighs(b: Actor, hit: Hit) { const soon = this.rolls > 0; this.rolls = 9; this.cue(b.hp <= 0 || hit.dmg >= HEAVY ? 'fells' : 'thews', b.x, 1.06 - Math.min(.2, hit.dmg * .008), soon ? .5 : 1); }
  private rolls = 0;
  voice(name: string, ghost = false) { this.say({ k: 'voice', name, ghost }); }
  shake(v: number) { this.say({ k: 'shake', v }); }
  /** A blow has gone home: the picture is pushed `v` dots the way it goes (kick.ts), and whoever holds a controller feels it. */
  kick(dir: number, v: number, up = 0) { this.say({ k: 'kick', dir, v, up }); }
  flash(v: number, rage = false) { this.say({ k: 'flash', v, rage }); }
  spawn(who: Who, x: number, z: number, face: 1 | -1, hp: number): Actor { const a = this.person(who, x, z, face, hp); this.actors.push(a); return a; }
  /** Somebody who is there, but not in the fight. */
  person(who: Who, x: number, z: number, face: 1 | -1, hp: number): Actor {
    const a: Actor = { id: this.ids++, who, x, z, y: 0, vx: 0, vy: 0, face, move: 'idle', step: 0, t: 0, hp, max: hp, freeze: 0, flash: 0, struck: [], wait: 0, poise: 0, plan: [], aim: z, side: this.ids % 2 ? 1 : -1, gone: false, daze: 0, burn: 0 };
    if (isSmall(who)) a.move = 'walk';
    this.enter(a); return a;
  }
  now(a: Actor): Step { return this.def(a).steps[a.step]; }
  def(a: Actor): Move { return MOVES[a.who][a.move]; }
  /** Which beat of a move somebody is in, however many drawings it has, and for how long already. */
  beat(a: Actor): number { return this.now(a).beat ?? a.step; }
  into(a: Actor): number { const l = this.def(a).steps, b = l[a.step].beat; let t = a.t; if (b !== undefined) for (let i = a.step - 1; i >= 0 && l[i].beat === b; i--) t += l[i].ticks; return t; }
  /** Something new for Sevrin to count. A jump with several cuts is one thing, and so are two rounds with the short blade: they are over in half the time. */
  private begun(move: string) {
    const kind = DEED[move]; if ((move === 'skim' || SLASHES.test(move)) && this.skims !== 1) return;
    if (move === 'quick1' && kind === this.deed.kind && ++this.quicks % 2) return; if (move !== 'quick1') this.quicks = 0; this.deed = { n: this.deed.n + 1, kind };
  }
  set(a: Actor, move: string) {
    if (this.land && a.who === 'hero') move = this.land.begins(a, move);
    if (a.move === move && this.def(a).loop) return;
    const p = a.paused; a.paused = STANDS.test(move) && GAIT.test(a.move) && (a !== this.hero || this.turned) ? { move: a.move, step: a.step, t: a.t, n: 0 } : undefined;
    if (p?.move === move) { a.move = move; a.step = p.step; a.t = p.t; a.still = 0; a.struck = []; return; }
    const m = MOVES[a.who][move], feet = m?.stride && m.rest?.[0] || 0; // a walk begins with both feet next to each other
    a.move = move; a.step = m?.first ?? feet; a.t = 0; a.still = feet ? 1 : 0; a.struck = []; if (a.who === 'hero' && BEGINS.has(move)) this.begun(move); this.enter(a, true);
  }
  /** It takes the boy's breath away, once. Then he stands there like that. */
  gapes(boy: Actor) { if (!/^(start|gapes)$/.test(boy.move)) this.set(boy, this.tick - (boy.said?.boygasp ?? -999) > 400 ? 'start' : 'gapes'); }
  /** Shows a certain picture of the move somebody is in. */
  /** So many ticks the beat lasts that it is in now, with all its drawings. */
  long(a: Actor): number { const l = this.def(a).steps, s = l[a.step]; return s.beat === undefined ? s.ticks : l.reduce((n, q) => q.beat === s.beat ? n + q.ticks : n, 0); }
  stepTo(a: Actor, step: number) { a.step = step; a.t = 0; this.enter(a); }
  /** What a step sounds like. Whoever isn't seen standing yet isn't heard to stand either. */
  private sounds(a: Actor, fresh: boolean) {
    if (a.paused) return; const said = a.said ??= {};
    this.now(a).cue?.forEach(c => { if (fresh && this.tick - (said[c] ?? -99) < (GASPS.test(c) ? AGAIN.gasp : AGAIN.any)) return; said[c] = this.tick; if (!(this.turned && a.who === 'hero' && HIS.has(c))) this.cue(c, a.x); });
  }
  private enter(a: Actor, fresh = false) {
    const s = this.now(a); this.sounds(a, fresh); if (s.shake) this.shake(s.shake);
    // a second blow in one move may strike the same body again, two pictures of one blow may not
    const before = this.def(a).steps[a.step - 1];
    if (s.hit && !before?.hit && a.who === 'hero') this.given.lands(this, a);
    if (s.hit && !before?.hit) a.struck = [];
    if (s.pic === 'wa8') this.bolts.push(loose(a)); if (s.pic === 'nb1') this.snare.throw(this, a);
    if (s.pic === 'oa8') this.gaol.cast(a); if (s.pic === 'oc6') this.gaol.release(this); if (s.pic === 'ja11') doors(this, a); 
    if (s.pic === 'la8') this.slag.toss(this, a); if (s.pic === 'ua9') this.slag.burn(a.x + a.face * 40, a.z, 16, 120); if (a.who === 'sevrin') this.smith.act(this, a, s.pic); if (s.pic === 'fa10' && this.beat(a) === 1) this.furnace.fling(this, a);
    if (s.pic === 'za7') this.storm.plant(a); if (s.pic === 'kb6') this.quills.shed(this, a); if (a.who === 'veyra') this.mother.act(this, a, s.pic); if (a.who === 'child') { if (this.turned) this.turned.act(this, a); else if (this.keeper) this.keeper.act(this, a); else this.waif.act(this, a, s.pic); } if (a.who === 'angler') { if (this.raft) this.raft.maw.act(this, a, s.pic); else this.stretch?.rival?.act?.(this, a, s); } if (a.who === 'collector') this.market?.hoard.act(this, a, s.pic); if (a.who === 'twin' && s.act) this.himself.act(this, a, s.act); if (a.who === 'crowned') this.stretch?.rival?.act?.(this, a, s); if (a.who === 'hero') { if (a.move === 'roll' && !a.step) this.scars?.on(this, 'roll', a.x, a.z); if (s.act) this.acts(a, s.act); }
    if (this.hot > 0 && a.who === 'hero' && s.cue?.some(c => SWINGS.has(c))) this.cue('ecut', a.x);
    if (a.move === 'knell' && s.cue?.includes('knell')) this.peal(a);
    if (a.who === 'giant' && a.move === 'toll' && s.cue?.includes('toll') && this.phase === 2 && !this.scene) this.rings.push({ x: a.x, z: a.z, r: 26, spent: false });
  }
  /** What a drawing of his sets off besides a blow. What it does to whoever he hangs on is in mount.ts. */
  private acts(a: Actor, what: NonNullable<Step['act']>) {
    if (what === 'lends') this.lent.comes(a); else if (what === 'throws') this.chain.throw(a); else if (what === 'looses') this.quills.act(this, a); else if (what === 'appears') this.flight.comes(this, a); else if (what === 'burns') { this.hot = EMBER.burns; this.flash(.35); }
  }
  /** They fight on the last arch. */
  get gale() { return !!this.ruin?.arch; }
  /** How much of an evening can be seen in the water under them, 0 to 1. */
  get warm() { return this.waif.once?.warm ?? this.turned?.below.warm ?? 0; }
  /** Everybody there is to be seen. */
  get everybody() { const s = this.waif.small ?? this.turned?.man, q = this.reeds?.seeker, l = q && !q.hidden ? q.a : this.stretch?.guest ? this.stretch.guest : this.lad && !this.lad.away ? this.lad.a : null; return s || l ? [...this.actors, ...(l ? [l] : []), ...(s ? [s] : [])] : this.actors; }
  /** One tick of a body: its picture goes on, and it moves. */
  moves(a: Actor) { this.advance(a); this.travel(a); }
  play(s: Omit<Scene, 't' | 'next'>) { this.scene = { ...s, t: 0, next: 0 }; }
  /** Nobody speaks here, so nobody has to be waited for either. What lies between the brief stretches of a scene is done at once and isn't heard, and he goes on from where he stands. Only where the picture is cut anyway has he walked on in the meantime. */
  private hurries() {
    const s = this.scene; if (!s) return; const on = s.brief?.find(([, to]) => s.t < to), until = on ? on[0] : Infinity; if (s.t >= until) return;
    const h = this.hero, was = !!this.lens; let x = h.x, t = s.t; const walks = (to: number) => { if (this.lead !== null) x += Math.sign(this.lead - x) * Math.min(Math.abs(this.lead - x), (to - t) * STROLL); t = to; };
    this.hush = true; this.asked = null; while (s.next < s.beats.length && s.beats[s.next].at < until) { const b = s.beats[s.next++], stood = h.x; walks(b.at); b.act(this); if (h.x !== stood) x = h.x; } this.hush = false; if (on) walks(until);
    const a = this.asked as Parameters<World['closer']> | null, near = !!this.lens; if (was || a || this.tick < 2) { h.x = x; if (a || !near) { this.lens = null; this.cuts(); if (a && near) this.closer(...a); } }
    if (on) s.t = until; else this.end(s);
  }
  /** The last cut to somebody, as it was asked for. */
  private asked: Parameters<World['closer']> | null = null;
  private end(s: Scene) { this.scene = null; this.lead = null; this.braces = false; this.whole(); s.done(this); }
  /** A cut to twice as near, on whoever stands there: so high above his feet, so far beside him, and where to it goes on from there. The street stands still meanwhile. */
  closer(of: Spot, up: number, on = 0, to?: Lens['to']) {
    this.asked = [of, up, on, to]; this.cam = this.pane = Math.round(this.cam); const low = this.cam, high = low + NEAR.w, left = Math.max(low, Math.min(high, of.x + on - NEAR.w / 2)), by = of === this.hero ? 0 : aside(this.lead ?? this.hero.x, left, low, high);
    const now = by ? left + by + NEAR.w / 2 - of.x : on; this.lens = { of, up, on: now, to: to && [to[0], to[1] + now - on, to[2]], t: 0 };
  }
  /** And a cut back to all of it. */
  whole() { if (!this.lens) return; this.lens = null; this.cuts(); }
  /** A cut: what one looks at now is there at once, and nothing goes by on the way. */
  cuts() { this.ahead = this.hero.face * AHEAD; this.cam = this.left = this.pane = this.camGoal(); this.pace = 0; }
  /** One tick of the way to where it wants to be. The picture starts softly, and when he turns round it does so in its own time. Whoever puts `cam` somewhere else has cut to there, and where he isn't to be seen any more there is nothing to be soft about. */
  private pan(by: number) {
    const at = this.hero.x - this.pane; if (this.cam !== this.left || at < -GLIDE.lost || at > VIEW + GLIDE.lost) { this.pane = this.cam; this.pace = 0; } this.cam += (this.camGoal() - this.cam) * by; this.left = this.cam;
    this.ahead += (this.hero.face * AHEAD - this.ahead) * .07; this.soft = true; const want = within((this.camGoal() - this.pane) * by, GLIDE.most), more = (want - this.pace) * .3; this.soft = false;
    this.pace += within(more, want * this.pace >= 0 && Math.abs(want) > Math.abs(this.pace) ? GLIDE.more : GLIDE.less); this.pane += this.pace; // it stops faster than it gathers speed
  }
  /** Which way one looks ahead of him: his face, and for the picture something between the two as long as it turns. */
  get way() { return this.soft ? this.ahead / AHEAD : this.hero.face; }
  /** While something great has the street the rules stand still, and the picture comes to rest where they stand: whoever they put at the edge of it is seen. */
  private settles() { const d = this.cam - this.pane; this.pace = 0; this.pane = Math.abs(d) < .5 ? this.cam : this.pane + within(d * .07, 4); }
  /** Whatever is painted stands where the picture is. */
  painted<T>(does: () => T): T { const at = this.cam; if (this.land) this.pane = at + (this.great ? swerve(this.great, this.hero.x, at) : 0); this.cam = this.pane; try { return does(); } finally { this.cam = at; } }
  /** Jump to the end of a scene: everything it changes still happens, silently. */
  skip() {
    const s = this.scene; if (!s) return;
    this.hush = true;
    while (s.next < s.beats.length) s.beats[s.next++].act(this);
    this.hush = false; if (this.lead !== null) this.hero.x = this.lead; this.end(s);
  }
  foes() { return this.quiet || this.keeper?.free ? [] : this.actors.filter(a => a !== this.hero && a.move !== 'dying' && a.hp > 0 && a.move !== 'shut' && a.move !== 'homes'); }
  /** Whoever has a bar of its own at the bottom of the screen. */
  get boss() { return this.quiet || this.turned?.free || this.keeper?.free ? null : this.giant ?? (this.gaol.plea || this.stretch?.drum && this.stretch.drum.sees !== 'fights' ? null : this.morrow) ?? (this.smith.grasp && this.smith.grasp.t > 100 || this.stretch && !this.up ? null : this.sevrin) ?? (this.met ? this.mender : null) ?? (this.waif.known ? null : this.child) ?? (this.up ? this.yoke ?? this.stoker : null) ?? this.twin ?? (this.up ? this.mill?.ram.a ?? this.sunk?.eel.a ?? this.raft?.maw.a ?? this.market?.hoard.a : null) ?? (this.stretch?.rival?.up ? this.stretch.rival.a : null) ?? (this.mother.plea || this.gale ? null : this.veyra); }
  private nest() { this.mender = this.spawn('mender', NEST.x, 34, 1, 540); this.set(this.mender, 'sews'); }

  private chained(x: number) { this.yoke = this.spawn('yoke', x, 24, -1, 540); this.set(this.yoke, 'tend'); }
  private heaped(x: number) { this.stoker = this.spawn('stoker', x, 26, -1, 700); this.set(this.stoker, 'sit'); }
  /** At the end of these two streets somebody is left. */
  private waits() { if (this.place === 'cells') this.chained(LONE.cells.x); else this.heaped(LONE.foundry.x); }

  /* ---------- one tick ---------- */
  step(pad: Pad) {
    if (this.rolls > 0) this.rolls--;
    this.tick++; if (this.turned) pad = this.turned.takes(this, pad);
    if (this.slow > 0) this.slow--;
    if (this.lean) this.hurries(); const s = this.scene;
    if (s) {
      while (s.next < s.beats.length && s.beats[s.next].at <= s.t) s.beats[s.next++].act(this);
      if (this.lens) this.lens.t++;
      if (++s.t >= s.len) this.end(s);
    }
    this.read(s ? REST : pad); this.yard?.tick(this); if (this.past) { this.dusk(this.past, pad); return; } if (this.night) { this.dark(this.night, this.scene ? this.led() : pad); return; } if (this.sunk) { this.swims(this.sunk, pad); return; } if (this.rise) { this.ascends(this.rise, pad); return; } if (this.stretch?.leads) { this.small(this.stretch, this.scene ? REST : pad); return; }
    const g = this.great, still = !!g && g.t < TIMES[g.kind].free;
    if (g) { if (!g.t) this.stand?.sweeps(this); strike(this, g); if (++g.t >= TIMES[g.kind].over || this.hero.move !== g.kind) { this.great = null; if (this.morrow) this.gaol.stagger(this, this.morrow); if (this.sevrin) this.smith.stagger(this, this.sevrin); if (this.veyra) this.mother.stagger(this, this.veyra); if (this.child) { if (this.turned) this.turned.winces(this, this.child); else if (this.keeper) { this.keeper.stagger(this, this.child); this.keeper.storms(this); } else this.waif.stagger(this, this.child); } if (this.twin) this.himself.stagger(this, this.twin); if (this.yoke) this.bond.stagger(this, this.yoke); if (this.stoker) this.furnace.stagger(this, this.stoker); this.mill?.ram.stagger(this); if (this.raft?.maw.a) this.raft.maw.stagger(this, this.raft.maw.a); if (this.market && this.up) this.market.hoard.stagger(this, this.market.hoard.a); const o = this.stretch?.rival; if (o?.up) o.stagger(this, o.a); } }
    if (this.hot > 0 && !still && !this.scene && --this.hot === 0) this.cue('eend', this.hero.x); this.smith.age++;
    for (const a of this.actors) {
      if (still && a.who !== 'hero') { if (a.flash > 0) a.flash--; continue; }
      if (a.flash > 0) a.flash--;
      if (a.freeze > 0) { a.freeze--; continue; } if (this.given.waits(this, a)) continue;
      if (a.who === 'ram' || a.who === 'eel') { this.advance(a); continue; } // it hangs on a chain: ram.ts says where
      if (a.daze > 0 && a.y <= 0 && a.move !== 'dying' && isSmall(a.who)) { a.daze--; a.x += a.vx; a.vx *= .82; continue; }
      if (a.who === 'hero') { if (this.turned?.leads(this, a)) { this.advance(a); this.travel(a); continue; } if (this.ruin?.down) { this.ruin.carry(this, a); continue; } if (this.mount.on) { this.mount.carry(this, a); this.advance(a); continue; } if (this.yard?.through) { this.yard.going(this, a); this.advance(a); continue; } if (this.stretch?.wades?.(this, a, this.scene ? REST : pad)) { this.advance(a); continue; } this.steer(a, this.scene ? this.led() : this.market ? this.market.hoard.legs(this, pad) : this.stretch?.keys ? this.stretch.keys(this, pad) : pad); } else if (!this.scene && !this.quiet) { if (a.who === 'giant') this.think(a); else if (a.who === 'mender') { if (this.met && a === this.mender) this.snare.think(this, a); } else if (a.who === 'morrow') this.gaol.think(this, a); else if (a.who === 'sevrin') this.smith.think(this, a); else if (a.who === 'child') (this.turned ?? this.keeper ?? this.waif).think(this, a); else if (a.who === 'angler') (this.raft?.maw ?? this.stretch?.rival)?.think(this, a); else if (a.who === 'collector') { if (this.up && a.hp > 0) this.market!.hoard.think(this, a); } else if (a.who === 'twin') this.himself.think(this, a); else if (a.who === 'crowned') { const o = this.stretch!.rival!; if (o.up && a.hp > 0) o.think(this, a); } else if (a.who === 'yoke') { if (this.up && a === this.yoke && a.hp > 0) this.bond.think(this, a); } else if (a.who === 'stoker') { if (this.up && a.hp > 0) this.furnace.think(this, a); } else if (a.who === 'veyra') { if (a.hp > 0) this.mother.think(this, a); } else if (a.meek) (this.stretch ? this.stretch.mind?.(this, a) : this.homing!.mind(this, a)); else if (isSmall(a.who)) { if (a.wait > 0) a.wait--; if (this.hero.hp <= 0 && a.move === 'walk') this.turn(a); else if (!this.stretch?.mind?.(this, a)) MINDS[a.who](this, a); } } // once he has fallen they stop and look at him
      this.advance(a); this.travel(a); if (a.burn > 0) this.sear(a);
    }
    if (!still) { this.given.tick(this); this.lent.tick(this); this.last.tick(this); this.owed.tick(this); this.two.tick(); this.mount.tick(); this.lad?.tick(this); this.den?.fly(this); this.raft?.fly(this); this.lift?.fly(this); this.market?.fly(this); this.stand?.fly(this); this.stretch?.fly(this); this.heel?.fly(this); this.homing?.fly(this); this.ears.tick(this); }
    if (!still) { for (const a of this.actors) if (a.freeze === 0 && a.daze === 0) this.strike(a); this.ripple(); fly(this); this.snare.fly(this); this.gaol.fly(this); this.chain.fly(this); this.slag.fly(this); this.storm.fly(this); this.quills.fly(this); this.flight.fly(this); this.mother.fly(this); this.waif.fly(this); this.keeper?.fly(this); this.turned?.fly(this); this.bond.fly(this); this.furnace.fly(this); this.ruin?.fly(this); this.mill?.fly(this); this.smith.drag(this, this.want.attack === 0 || this.want.jump === 0 || this.want.guard === 0); this.crowd(); this.stage(); this.scars?.watch(this); }
    if (!still && this.land && !this.run) this.purse.tick(this); this.actors = this.actors.filter(a => !a.gone);
    if (this.great) this.settles(); else if (!this.lens) { if (this.land) this.land.pans(this); else this.pan(this.locked ? .05 : .09); }
  }

  /** One tick of the evening. */
  private dusk(e: Past, p: Pad) {
    for (const a of this.actors) { if (a === this.hero) { if (this.yard!.through) this.yard!.going(this, a); else e.lead(this, a, p); } else e.mind(this, a); this.advance(a); const up = a.y > 0; this.travel(a); if (up && a.y <= 0) e.landed(this, a); }
    e.fly(this); if (e.slows()) this.slow = Math.max(this.slow, 2); this.actors = this.actors.filter(a => !a.gone); this.pan(.06);
  }
  /** One tick of the night. */
  private dark(n: Night, p: Pad) {
    for (const a of this.actors) {
      if (a === this.hero) n.lead(this, a, p); else if (!this.scene) n.mind(this, a);
      if (!n.waits(this, a)) this.advance(a); const up = a.y > 0; this.travel(a); if (a === this.hero && up && a.y <= 0 && a.move === 'rise') this.set(a, 'land');
    }
    n.fly(this); this.actors = this.actors.filter(a => !a.gone); this.pan(.08);
  }
  /** One tick under water. */
  private swims(n: Sunk, p: Pad) {
    for (const a of this.actors) { if (a.flash > 0) a.flash--; if (a.freeze > 0) { a.freeze--; continue; } if (a === this.hero) n.lead(this, a, p); this.advance(a); }
    n.fly(this); this.pan(this.locked ? .05 : .07);
  }
  private ascends(r: Rise, p: Pad) {
    for (const a of this.actors) { if (a.flash > 0) a.flash--; if (a.freeze > 0) { a.freeze--; continue; } r.lead(this, a, p); this.advance(a); }
    r.fly(this);
  }
  /** One tick in which somebody else goes there than the father. */
  private small(n: Stretch, p: Pad) {
    for (const a of this.actors) { if (a === this.hero) n.leads!(this, a, p); else n.mind?.(this, a); this.advance(a); this.travel(a); }
    n.fly(this); this.actors = this.actors.filter(a => !a.gone); this.pan(.07);
  }
  private led(): Pad {
    const way = this.lead === null ? 0 : this.lead - this.hero.x; if (Math.abs(way) < 2) { this.lead = null; return this.braces ? { ...REST, guard: true } : REST; }
    return { ...REST, x: Math.sign(way) * .5 };
  }
  /** What he has just asked for. While a blow stands still nothing of it is forgotten. */
  private read(p: Pad) {
    const on = this.hero.freeze > 0 ? 0 : 1; for (const k of ['attack', 'jump', 'guard', 'rage', 'swap'] as const) this.want[k] = p[k] && !this.held[k] ? 0 : this.want[k] + (k !== 'guard' && this.hero.move === 'roll' && this.want[k] > 0 && this.want[k] <= BUFFER ? 0 : k === 'jump' && /^(air|dive|plunge|crash)/.test(this.hero.move) ? on / 6 : k === 'jump' && BLOWS.test(this.hero.move) ? on / 2 : on); /* what he wants in the middle of a roll he still wants at the end of it, and a leap asked for in a blow comes when the blow lets go */
    this.holdA = p.attack ? this.holdA + 1 : 0; this.held = p;
  }
  take(k: 'attack' | 'jump' | 'guard' | 'rage' | 'swap') { if (this.want[k] > BUFFER) return false; this.want[k] = 99; return true; }

  private advance(a: Actor) {
    if (a.paused && ++a.paused.n > PAUSES) { a.paused = undefined; this.sounds(a, true); }
    const m = this.def(a), s = m.steps[a.step], way = this.came(a);
    if (m.stride) { this.strides(a, m, way); return; }
    if (s.move && !(a.who === 'hero' && (a.move === 'dash' && this.meets(a, 34) || this.yard?.stops(this, a)))) a.x += a.face * s.move / s.ticks; // he comes no closer than his blade is long, so that it falls on whoever stands there and not behind him
    if (++a.t < s.ticks) return;
    a.t = 0;
    if (a.step + 1 < m.steps.length) { a.step++; this.enter(a); return; }
    if (m.loop) { a.step = m.later ?? 0; this.enter(a); return; }
    this.finish(a);
  }
  /** How far it has come since the last tick, and less than nothing if it went backwards. Whoever was put somewhere else has not walked there. */
  private came(a: Actor) {
    const dx = (a.x - (a.px ?? a.x)) * a.face, dz = Math.abs(a.z - (a.pz ?? a.z)), way = Math.hypot(dx, dz); a.px = a.x; a.pz = a.z; return way > 9 ? 0 : dx < -dz ? -way : way;
  }
  /** One foot after the other, as fast as the ground goes by. Whoever stops ends the step first. */
  private strides(a: Actor, m: Move, way: number) {
    const all = m.steps.reduce((n, s) => n + s.ticks, 0), n = m.steps.length, on = Math.abs(way) >= .02; if (!on && m.rest?.includes(a.step)) { a.still = (a.still ?? 0) + 1; return; } a.still = 0;
    a.t += on ? way / m.stride! * all : .5;
    while (a.t >= m.steps[a.step].ticks) { a.t -= m.steps[a.step].ticks; a.step = (a.step + 1) % n; this.enter(a); }
    while (a.t < 0) { a.step = (a.step + n - 1) % n; a.t += m.steps[a.step].ticks; this.enter(a); }
  }
  private finish(a: Actor) {
    if (this.past) { this.past.after(this, a); return; }
    if (this.night) { this.night.after(this, a); return; } if (this.sunk) { this.sunk.after(this, a); return; } if (this.rise) { this.rise.after(this, a); return; }
    if (a === this.hero && this.stretch?.swims && a.move !== 'dying') { this.set(a, 'treads'); return; } if (a === this.hero && this.stretch?.after) { this.stretch.after(this, a); return; }
    if (a.move === 'dying') {
      const all = this.def(a).steps; a.step = all.length - 1; a.t = all[a.step].ticks - 1; // he has come to lie, and doesn't come to lie again
      if (isSmall(a.who)) a.gone = true;
      if (a.who === 'hero' && !this.over && !this.turned) { this.over = true; this.say({ k: 'lost' }); }
      return;
    }
    if (a.who === 'boy') { if (this.lad) this.lad.after(this); else this.set(a, 'idle'); return; } if (a.who === 'girl') { this.waif.once?.after(this, a); return; }
    if (a.who === 'hero') {
      if (a.move === 'crouch') { this.set(a, 'rise'); a.vy = LEAP; a.y = .1; return; }
      if (a.move === 'dive' || a.move === 'dive2') { this.set(a, 'plunge'); a.vy = Math.min(a.vy, -3.4); a.vx = a.face * 1.9; return; }
      if (a.move === 'guard') { this.set(a, 'hold'); return; }
      if (a.move === 'block' && this.held.guard && this.stands()) { this.set(a, 'hold'); return; }
      if (a.move === 'toss' && this.chain.link) { this.set(a, 'reach'); return; }
      if (a.move === 'airspring') { this.set(a, 'float'); return; }
      if (a.y > 0 && (a.move === 'skim' || a.move === 'hail' || a.move === 'heave' || SLASHES.test(a.move))) { this.set(a, 'drop'); return; }
      if (a.move === 'struck' || a.move === 'yield') { this.set(a, 'bare'); return; }
      this.set(a, 'idle'); return;
    }
    if (a.who === 'husk' && a.move === 'burst') { this.set(a, 'bare'); return; }
    const had = a.wait; this.next(a); const k = LEVELS[this.hard].rest * (this.land && isSmall(a.who) ? EAGER : 1); if (k !== 1 && a.wait !== had) a.wait = Math.round(a.wait * k);
  }
  /** What somebody does when a move of his has run its course. */
  private next(a: Actor) {
    if (isSmall(a.who)) { after(this, a); return; } if (a.who === 'mender') { this.snare.after(this, a); return; } if (a.who === 'morrow') { this.gaol.after(this, a); return; } if (a.who === 'sevrin') { this.smith.after(this, a); return; } if (a.who === 'veyra') { this.mother.after(this, a); return; } if (a.who === 'child') { (this.turned ?? this.keeper ?? this.waif).after(this, a); return; } if (a.who === 'twin') { this.himself.after(this, a); return; } if (a.who === 'yoke') { this.bond.after(this, a); return; } if (a.who === 'stoker') { this.furnace.after(this, a); return; } if (a.who === 'angler') { (this.raft?.maw ?? this.stretch?.rival)?.after(this, a); return; } if (a.who === 'collector') { this.market!.hoard.after(this, a); return; } if (a.who === 'crowned') { this.stretch!.rival!.after(this, a); return; }
    const next = a.plan.shift();
    if (next) { this.turn(a); this.set(a, next); return; }
    if (a.move !== 'idle' && a.move !== 'walk') a.wait = this.phase === 2 ? 34 : 50;
    this.set(a, 'idle');
  }
  /** Nobody leaves the street at its ends, whoever pushes. */
  private inside(a: Actor) { const held = this.locked && a.who === 'hero'; return Math.max(held ? this.cam + 18 : (this.land?.from ?? 0) + 18, Math.min(held ? this.cam + VIEW - 18 : this.wide - 18, a.x)); }
  /** His feet are on the ground again: what comes of what he was at. */
  private lands(a: Actor) {
    if (a.move === 'thrown' || a.move === 'flung') { if (a.hp <= 0) { this.cue('body', a.x); this.set(a, 'dying'); } else this.set(a, 'floor'); }
    else if (a.move === 'plunge') this.set(a, 'crash'); else if (a.move === 'heave') this.set(a, 'quake');
    else if (a.move === 'dive' || a.move === 'dive2') this.set(a, 'crash');
    // whoever a hound has met in the air isn't met a second time when it comes down
    else if (a.move === 'leap') { const was = a.struck; this.set(a, 'skid'); a.struck = was; } else if (a.move === 'tumble') this.set(a, 'floor'); else if (a.move === 'fall') this.snare.landed(this, a); else if (a.move === 'bound') { if (a.who === 'stoker') this.furnace.landed(this, a); else this.set(a, 'crash'); }
    else if (a.who === 'hero' && (AIR.has(a.move) || a.move === 'skim' || a.move === 'hail' || SLASHES.test(a.move))) this.set(a, 'land'); // `rise` is also how others come out of the ground
  }
  private travel(a: Actor) {
    if (this.land) { const r = this.stretch!.rival; if (r?.own && r.a === a) return; this.land.travel(this, a, () => this.lands(a)); this.stretch!.holds?.(this, a); return; }
    a.x += a.vx;
    if (hangs(a) || aloft(a)) a.vy = 0;
    else if (a.y > 0 || a.vy !== 0) {
      a.y += a.vy; a.vy -= GRAVITY * (a.move === 'plunge' ? 1.7 : 1);
      if (a.y <= 0) {
        a.y = 0; a.vy = 0; a.vx = 0; this.lands(a);
      }
    } else a.vx *= .82;
    a.x = this.inside(a); if (this.den) this.den.holds(a); if (this.raft) this.raft.holds(this, a); if (this.lift) this.lift.holds(this, a); if (this.market) this.market.holds(this, a); this.stand?.holds(this, a); this.stretch?.holds?.(this, a);
    if (this.locked && isSmall(a.who) && !((this.raft || this.lift) && a.y > 0)) a.x += within(Math.max(this.cam + 14, Math.min(this.cam + VIEW - 14, a.x)) - a.x, 3.4); // nobody waits where he can't follow
    a.z = Math.max(0, Math.min(STREET.depth, a.z));
  }

  /* ---------- the father ---------- */
  private steer(a: Actor, p: Pad) {
    if (this.surf && !this.surf.taken) { this.surf.lead(this, a, p); return; } if (this.mother.plea && !this.scene) { this.mother.lead(this, a, p); return; }
    if (this.keeper?.steers(this, a, p)) return; if (this.waif.way && !this.scene) { this.waif.lead(this, a, p); return; } if (this.waif.beyond) { if (this.waif.bare > 60 && !this.scene && (this.take('attack') || this.take('jump') || this.take('guard'))) this.play(heHums()); return; } if (this.ruin?.hang && this.ruin.hang.held >= 0 && !this.scene) { this.ruin.holds(this, a); return; }
    if (a.move === 'lays' && this.waif.known && (this.waif.lowered(this, a, p) || p.guard)) return;
    this.guardAge = a.move === 'guard' || a.move === 'hold' ? this.guardAge + 1 : 0;
    if (this.heavyFeet > 0) this.heavyFeet--; if (this.winded > 0 && this.hero.move !== 'roll') this.winded--;
    if (a.move === 'caught') {
      if (this.rage >= 100 && this.take('rage')) { this.cue('mrip', a.x); this.say({ k: 'torn', x: a.x, z: a.z }); this.begin(); return; }
      const pull = this.take('attack') || this.take('jump') || this.take('guard'); if (this.snare.struggle(this, pull)) this.set(a, 'idle'); return;
    }
    if (a.move === 'gripped' || a.move === 'dragged') {
      if (this.rage >= 100 && this.knows('great') && this.take('rage')) { this.begin(); return; }
      const pull = this.take('attack') || this.take('jump') || this.take('guard'); if (a.move === 'gripped' ? this.grip.struggle(this, pull) : this.gaol.struggle(this, pull)) this.set(a, 'idle'); return;
    }
    const s = this.now(a), len = Math.hypot(p.x, p.z), dx = len > 1 ? p.x / len : p.x, dz = len > 1 ? p.z / len : p.z;
    if (this.held.z < -.4 && this.want.swap <= BUFFER && this.lent.all.length > 1 && this.lent.here(this) && !this.great) { this.take('swap'); this.lent.next(this); } if (this.two.spare && this.want.swap <= BUFFER && !this.quiet && this.turns(a, p, !!s.free)) return;
    if (a.move === 'heave' && a.vy < 0 && !s.hit && this.now(a).act !== 'swings' && a.y < DOWN) { const i = this.def(a).steps.findIndex(q => q.act === 'swings'); if (a.step < i) { a.step = i; a.t = 0; this.enter(a); return; } }
    if (AIR.has(a.move) || SLASHES.test(a.move) && !!s.free && a.y > 0) {
      if (!this.land) { a.vx += (dx * 2.3 - a.vx) * .12; a.z += dz * .9; }
      if (dx && (AIR.has(a.move) || this.want.attack <= BUFFER)) a.face = dx > 0 ? 1 : -1;
      if (this.gifts.has('storm') && !this.flight.n && this.want.jump <= BUFFER) { if (this.rage >= FLIT.price) { this.take('jump'); this.flight.goes(this, a, dx); a.vy = 1.6; return; } if (!this.want.jump) this.fails(a); }
      if (this.land && this.want.attack <= BUFFER && !this.skims && this.arm === 'anchor' && this.held.z < .4) { this.take('attack'); this.skims++; this.set(a, this.held.z < -.4 ? HEFTED.up : HEFTED.on); a.vy = Math.max(a.vy, HANGS + .4); return; }
      if (this.arm === 'shard' && this.want.attack <= BUFFER && this.skims < this.given.cuts(this) && !(this.land && this.held.z > .4)) { this.take('attack'); const n = this.skims++; this.set(a, !this.land ? 'skim' : n % 2 ? a.move === TWICE.up ? TWICE.on : TWICE.up : this.held.z < -.4 ? TWICE.up : TWICE.on); a.vy = Math.max(a.vy, 2.9); return; }
      if (this.arm === 'quill' && this.want.attack <= BUFFER && this.skims < 2) { this.take('attack'); this.skims++; this.set(a, 'hail'); a.vy = Math.max(a.vy, 2.2); return; }
      if (this.arm === 'anchor' && this.want.attack <= BUFFER) { this.take('attack'); this.set(a, 'heave'); a.vy = Math.max(a.vy, 3); return; }
      if ((this.arm === 'sword' || this.arm === 'shard' && this.land) && this.take('attack')) { const m = this.land && this.arm === 'sword' && this.held.z < .4 ? slashes(this.skims, this.held.z < -.4) : null; this.skims++; this.set(a, m ?? 'dive'); a.vy = Math.max(a.vy, m ? HANGS : ONCE_MORE); return; }
      if (!AIR.has(a.move) || a.move === 'eddy' && !s.free) return;
      const want = a.vy > 1.7 ? 'rise' : a.vy > -1.4 ? 'float' : 'drop';
      if (want !== a.move) this.set(a, want);
      return;
    }
    if (this.land && /^(guard|hold)$/.test(a.move) && !this.stands() && this.guardAge > this.opens()) { this.sank = this.tick; a.vx = 0; this.set(a, 'lowers'); return; }
    if (this.given.again(this, a)) { if (this.take('attack')) { this.set(a, 'dive2'); a.vy = Math.max(a.vy, ONCE_MORE); } return; }
    if (flies(a) && a.y > 4) { if (this.beat(a) > 3) { this.set(a, 'drop'); a.vx = a.face * 2; } return; }
    const calm = NEUTRAL.has(a.move); if (this.yard?.handle(this, a, p, calm || !!s.free)) return; if (a.y <= 0) this.skims = 0; if (calm) this.flight.n = 0;
    if (this.gifts.has('storm') && (a.move === 'roll' || flies(a) && this.beat(a) > 2 && this.flight.n < FLIT.most) && this.want.jump <= BUFFER) { if (this.rage >= (this.flight.n ? FLIT.again : FLIT.price)) { this.take('jump'); this.flight.goes(this, a, dx); return; } if (!this.want.jump) this.fails(a); }
    // no blow of his is worth dying for: he rolls out of the middle of it
    if (!calm && !s.free && BLOWS.test(a.move) && a.y <= 0 && !this.winded && this.want.guard <= BUFFER && (Math.abs(p.x) > .3 || Math.abs(p.z) > .3)) { this.tumble(a, p, dz); return; }
    if (this.land && !calm && !s.free && BLOWS.test(a.move) && a.y <= 0 && !this.stands() && this.want.guard <= BUFFER && this.raises(a)) return;
    if (!calm && !s.free) {
      if (a.move === 'dash' && a.step <= SLAMS && this.land?.short(a, a.step < SLAMS)) { this.set(a, 'cut5'); a.vx = a.face * 4.5; }
      if (a.move === 'dash' && a.step > 1 && a.step < SLAMS && this.meets(a, 94)) { a.step = SLAMS; a.t = 0; this.enter(a); }
      // small pull down the street toward the body in front, so a good cut is not lost by a few pixels
      if (/^(cut|slam|dash|quick|stab|throw|haul)/.test(a.move)) { const f = this.near(a, 95); if (f && Math.abs(f.z - a.z) < 34) a.z += Math.sign(f.z - a.z) * Math.min(1.3, Math.abs(f.z - a.z)); }
      return;
    }
    const face = () => { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; };
    if (p.guard && this.gifts.has('ember') && this.hot <= 0 && this.rage >= EMBER.price && this.take('rage')) { this.rage -= EMBER.price; this.lit = true; a.vx = 0; this.set(a, 'kindle'); return; }
    if (this.want.rage <= BUFFER && this.lent.may(this) && (this.held.z < -.4 || this.rage < 100 || !this.knows('great'))) { this.take('rage'); const m = this.lent.calling(this); if (m) { face(); a.vx = 0; this.set(a, m); return; } }
    if (this.rage >= 100 && this.knows('great') && !((this.den || this.raft || this.lift) && this.quiet) && !this.raft?.maw.deep && this.take('rage')) { face(); this.begin(); return; }
    if (this.lights.length && this.reach(a)) return;
    if (!this.winded && this.want.guard <= BUFFER && (Math.abs(p.x) > .3 || Math.abs(p.z) > .3)) { this.tumble(a, p, dz); return; }
    if (this.arm === 'quill' && /^throw/.test(a.move) && this.holdA > 15 && (this.quills.ready(this) || this.knows('heavy'))) { face(); this.set(a, this.quills.ready(this) ? 'recall' : 'slam'); return; }
    const kept = this.sworn && this.held.attack ? this.given.holds(this, a, this.holdA) : null; if (kept) { face(); this.set(a, kept); return; }
    if (/^(cut1|quick1|haul1)$/.test(a.move) && this.holdA > 15 && this.knows('heavy') && (a.move !== 'haul1' || this.sworn)) { const m = a.move; face(); this.set(a, m === 'haul1' ? 'haul3' : 'slam'); if (m === 'cut1' || m === 'quick1' && this.sworn) a.step = RAISED; return; }
    if (p.guard && this.gifts.has('bell') && this.rage >= PEAL.price && this.take('attack')) { face(); this.rage -= PEAL.price; this.rung = true; a.vx = 0; this.set(a, 'knell'); return; }
    if (p.guard && this.gifts.has('chain') && this.rage >= CHAIN.price && this.take('jump')) { face(); this.rage -= CHAIN.price; this.roped = true; a.vx = 0; this.set(a, 'toss'); return; }
    if (this.want.attack <= BUFFER) { const b = this.mount.ready(this); if (b) { this.take('attack'); this.mount.begin(this, b); return; } const m = this.last.asks(this, a); if (m && this.take('attack')) { a.vx = 0; this.set(a, m); return; } }
    if (flies(a) && this.want.attack <= BUFFER && Math.abs(p.x) <= .2 && !this.foes().some(f => (f.x - a.x) * a.face > 0 && Math.abs(f.x - a.x) < 120)) { const f = this.near(a, 130, true); if (f) a.face = f.x > a.x ? 1 : -1; } // and so does whoever comes out of the lightning
    const rolls = a.move === 'roll' && this.knows('counter'), own = this.want.attack <= BUFFER && this.sworn ? this.given.asks(this, a, p) : null;
    if (own && this.take('attack')) { if (own !== 'cut7') face(); this.set(a, own); if (own !== 'heave') a.vx *= .5; return; }
    if (this.land && this.held.z < -.4 && UPS[this.arm] && this.take('attack')) { face(); this.set(a, UPS[this.arm]!); a.vx *= .5; return; }
    if (this.arm === 'shard' && this.take('attack')) { face(); this.set(a, rolls ? 'stab' : a.move === 'quick1' ? 'quick2' : a.move === 'quick2' ? 'quick3' : a.move === 'quick3' ? 'quick4' : 'quick1'); a.vx *= .5; return; }
    if (this.arm === 'anchor' && this.take('attack')) { face(); this.set(a, rolls ? 'haul6' : a.move === 'haul1' ? 'haul2' : a.move === 'haul2' ? 'haul3' : 'haul1'); a.vx *= .5; return; }
    if (this.arm === 'quill' && this.take('attack')) { face(); this.set(a, rolls ? 'graze' : a.move === 'throw1' ? 'throw2' : a.move === 'throw2' ? 'throw3' : a.move === 'throw3' && this.quills.ready(this) ? 'recall' : 'throw1'); a.vx *= .5; return; }
    // whoever has rolled through somebody and strikes without saying where to turns round to him
    if (a.move === 'roll' && this.want.attack <= BUFFER && Math.abs(p.x) <= .2 && !this.foes().some(f => (f.x - a.x) * a.face > 0 && Math.abs(f.x - a.x) < 150)) { const f = this.near(a, 110, true); if (f) a.face = f.x > a.x ? 1 : -1; }
    if (this.take('attack')) { face(); this.set(a, a.move === 'cut1' ? 'cut2' : a.move === 'cut2' ? 'cut3' : a.move === 'cut3' ? 'cut4' : rolls ? 'dash' : 'cut1'); a.vx *= .5; return; }
    if (this.take('jump')) { face(); this.set(a, 'crouch'); return; }
    if (this.land && !this.stands()) { if (this.want.guard <= BUFFER && a.move !== 'guard' && a.move !== 'hold' && this.raises(a)) return; if (a.move === 'guard' || a.move === 'hold') { a.vx = 0; return; } }
    else if (p.guard && !(this.winded && Math.abs(p.x) > .3 && this.guardAge < 9)) { if (a.move !== 'guard' && a.move !== 'hold' && a.move !== 'block') { this.take('guard'); this.set(a, 'guard'); } a.vx = 0; return; }
    if (len > .2) {
      if (!calm && this.into(a) < 3) return;
      const slow = this.heavyFeet > 0 || len < .6, v = (slow ? WALK : RUN) * (this.scars?.wing ?? 1);
      face(); this.set(a, slow ? 'walk' : 'run'); a.vx = 0; a.x += dx * v; a.z += dz * v * .62; return;
    }
    if (a.move === 'walk' || a.move === 'run' || a.move === 'hold' || a.move === 'guard') this.set(a, 'idle');
  }
  /** The other blade. Out of a blow that has gone home it strikes, otherwise he only takes it in his hand. */
  private turns(a: Actor, p: Pad, free: boolean): boolean {
    const t = this.two, ready = !t.rest && a.y <= 0 && !/^(hurt|thrown|floor|getup|caught|dying)$/.test(a.move); if (ready && t.hit < TURN.after) { this.take('swap'); if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; t.strikes(this, a); return true; }
    if (ready && !free && BLOWS.test(a.move) && this.want.swap < BUFFER) return false; // it may still go home
    this.take('swap'); t.changes(this, a); if (this.land && NEUTRAL.has(a.move) && a.move !== 'guard' && a.move !== 'hold' && a.y <= 0 && Math.abs(p.x) < .3 && !p.guard) this.set(a, WIELDS[this.arm]); return false;
  }
  private tumble(a: Actor, p: Pad, dz: number) { this.take('guard'); const once = this.given.rolls(this); if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; this.set(a, 'roll'); this.winded = once ? 0 : WINDED; a.aim = this.land ? a.z : Math.max(0, Math.min(STREET.depth, a.z + dz * 40)); a.vx = 0; }
  /** Half of it is gone. From now on it does what he does (keeper.ts). `wakes`: it is over, and he stands there himself. */
  mirrors(learns: boolean, wakes = false) { this.phase = 2; this.mood = 'cold'; this.keeper = new Keeper(this, learns, wakes); }
  /** His full bar, from the player's hand or from the story. */
  begin() { if (this.child && !this.turned) (this.keeper ?? this.waif).drawn(this, this.child); const h = this.hero, f = this.near(h, 999, true); this.rage = 0; if (f) h.face = f.x > h.x ? 1 : -1; this.rings = []; h.vx = 0; h.y = 0; h.vy = 0; this.great = { kind: this.ulti, t: 0, x: h.x }; this.set(h, this.ulti); }
  /** He reaches for the storm, and there isn't enough of it left. */
  private fails(a: Actor) { this.cue('fizz', a.x); this.say({ k: 'fizz', x: a.x, z: a.z, y: a.y + 26 }); }
  /** How far he can go to the one side or the other. */
  edge(dir: number) { return dir > 0 ? this.locked ? this.cam + VIEW - 18 : this.wide - 18 : this.locked ? this.cam + 18 : (this.land?.from ?? 0) + 18; }
  /** Somebody stands before him on the same ground, and no further away than this. */
  private meets(a: Actor, way: number) { return this.foes().some(f => { const d = (f.x - a.x) * a.face; return d > -20 && d < way + BODY[f.who].half && Math.abs(f.z - a.z) < 34; }); }
  private near(a: Actor, reach: number, behind = false) {
    let best: Actor | null = null, d = reach;
    for (const f of this.foes()) { const q = Math.abs(f.x - a.x); if (this.land && Math.abs(f.y - f.z - a.y + a.z) > 70) continue; if (q < d && (behind || (f.x - a.x) * a.face > -20)) { d = q; best = f; } }
    return best;
  }

  private peal(a: Actor) { this.peals.push({ x: a.x + a.face * 74, z: a.z, r: 8, struck: [] }); this.rings = []; this.say({ k: 'peal', x: a.x + a.face * 74, z: a.z }); for (const b of this.bolts) if (b.state === 'out') { b.state = 'down'; b.t = 0; } }
  private toll() {
    for (const p of this.peals) {
      p.r += 6.4;
      for (const f of this.foes()) {
        if (p.struck.includes(f.id) || Math.hypot(f.x - p.x, (f.z - p.z) / .3) > p.r) continue; p.struck.push(f.id);
        this.hurt(f, { dmg: isSmall(f.who) ? 7 : 16, from: 0, to: 0, depth: 0, push: 2.4, stop: 0, breaks: true }, this.hero, f.x < p.x ? -1 : 1);
        if (!isSmall(f.who)) f.poise += 45; else if (f.hp > 0 && !this.now(f).safe) { f.daze = (f.who === 'bearer' ? .7 : 1) * (p.reach ? .55 : 1) * PEAL.daze; this.cue('daze', f.x); }
      }
    }
    this.peals = this.peals.filter(p => p.r < (p.reach ?? PEAL.reach));
  }

  /* ---------- the bell ---------- */
  private turn(a: Actor) { if (Math.abs(this.hero.x - a.x) > 6) a.face = this.hero.x > a.x ? 1 : -1; }
  private think(a: Actor) {
    const h = this.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = h.z - a.z;
    if ((a.move === 'slam' || a.move === 'again') && a.step < this.def(a).steps.findIndex(s => s.hit) - 1) a.z += Math.sign(dz) * Math.min(this.phase === 2 ? 1 : .72, Math.abs(dz)); // once the bell comes down he can't follow any more
    if (a.move !== 'idle' && a.move !== 'walk') return;
    if (h.hp <= 0) { this.set(a, 'idle'); return; }
    if (a.march) { this.marches(a); return; }
    if (this.land && (a.pressed ?? 0) >= FENDS.after && gap < 100 && this.tick > (a.fended ?? 0)) { this.turn(a); a.pressed = 0; a.fended = this.tick + FENDS.rests; a.wait = 0; a.plan = [this.phase === 2 && this.rand() < .5 ? 'sweep' : 'slam']; this.set(a, 'fends'); return; }
    if (a.wait > 0) { a.wait--; if (a.move === 'walk') this.set(a, 'idle'); if (a.wait < 20) this.turn(a); return; }
    this.turn(a);
    if (this.land && this.cornered(a)) return;
    const roll = this.rand();
    if (gap > 150 && roll < (this.phase === 2 ? .02 : .006)) { this.string(a); return; }
    if (gap > 104 || Math.abs(dz) > 26) {
      this.set(a, 'walk'); a.x += Math.sign(dx) * (gap > 96 ? (this.phase === 2 ? 1.15 : .85) : 0); a.z += Math.sign(dz) * Math.min(.7, Math.abs(dz)); return;
    }
    if (gap < 52 || roll < .32) { this.set(a, 'sweep'); if (this.phase === 2 && this.rand() < .5) a.plan = ['slam']; return; }
    if (roll < .62) this.string(a); else { this.set(a, 'slam'); if (this.phase === 2 && roll > .8) a.plan = ['sweep']; }
  }
  /** With a wall at his back he doesn't stay where he has been driven: more often than not he walks past whoever stands there, out into the open. */
  private cornered(a: Actor) {
    const [l, r] = this.land!.reach(a.x, a.at!, 24), near = Math.min(a.x - l, r - a.x); if (near > PAST.near || r - l < PAST.near * 3 || a.hp > a.max * .92 || this.rand() > (this.phase === 2 ? .8 : .6)) return false;
    a.face = a.x - l < r - a.x ? 1 : -1; a.march = PAST.takes + Math.floor(this.rand() * PAST.more); a.side = 0; this.set(a, 'walk'); return true;
  }
  /** Whoever doesn't get out from under his feet is trampled down, once. And there he turns round with the bell. */
  private marches(a: Actor) {
    const [l, r] = this.land!.reach(a.x, a.at!, 24); if (a.move !== 'walk') this.set(a, 'walk'); a.x += a.face * PAST.v; a.march!--; const h = this.hero, d = (h.x - a.x) * a.face; if (++a.side > PAST.warns && a.side < 900 && d > -6 && d < PAST.feet && h.y < 26 && this.hurt(h, TRAMPLES, a, a.face)) a.side = 900;
    if (a.march! > 0 && (a.face > 0 ? r - a.x : a.x - l) > PAST.near) return; a.march = 0; this.turn(a); this.set(a, 'sweep');
  }
  /** He rings his own head first: as many tolls, so many blows. */
  private string(a: Actor) {
    const n = 1 + Math.floor(this.rand() * (this.phase === 2 ? 3 : 2)) + (this.phase === 2 ? 0 : 1);
    a.plan = [...Array(n - 1).fill('toll'), 'slam', ...Array(n - 1).fill('again')]; this.set(a, 'toll');
  }
  private ripple() {
    const h = this.hero;
    for (const r of this.rings) {
      r.r += 2.9;
      const d = Math.hypot(h.x - r.x, (h.z - r.z) / .3);
      if (!r.spent && Math.abs(d - r.r) < 6 && h.y < 7 && !(this.land && Math.abs(h.z - r.z) > 8) && this.hurt(h, { dmg: 9, from: 0, to: 0, depth: 0, push: 3, lift: 2.6, stop: 5, shake: 4 }, this.giant ?? this.sevrin ?? this.child ?? this.twin ?? this.stoker ?? this.market?.hoard.a ?? h, h.x > r.x ? 1 : -1)) r.spent = true;
    }
    this.rings = this.rings.filter(r => r.r < (this.sevrin && this.phase === 1 ? 190 : this.mill ? 250 : this.market ? 230 : 380)); this.toll();
  }

  /* ---------- blows ---------- */
  private strike(a: Actor) {
    const hit = this.now(a).hit; if (!hit) return; if (a.who === 'hero') { this.yard?.struck(this, a, hit); this.land?.strikes(this, a, hit); this.stand?.struck(this, a, hit); this.heel?.struck(this, a, hit); }
    for (const b of this.actors) {
      if ((a.who === 'hero') === (b.who === 'hero') || a.struck.includes(b.id) || b.hp <= 0 || b.who === 'eel') continue;
      const ahead = (b.x - a.x) * a.face, half = BODY[b.who].half;
      if (ahead < hit.from - half || ahead > hit.to + half || !this.land && Math.abs(b.z - a.z) > hit.depth + (b.who === 'angler' ? 22 : b.who === 'giant' || b.who === 'morrow' || b.who === 'sevrin' || b.who === 'child' || b.who === 'stoker' || b.who === 'ram' || b.who === 'collector' ? 8 : b.who === 'mender' || b.who === 'veyra' || b.who === 'yoke' || b.who === 'crowned' ? 5 : 0)) continue;
      const over = this.land ? this.land.apart(a, b) : 0; if (this.land ? over < -40 || over > (hit.up ?? 46) : hit.up ? b.y > hit.up : Math.abs(b.y - a.y) > 46) continue;
      if (this.land && !this.land.meets(this, a, b)) continue; a.struck.push(b.id); if (this.hurt(b, hit, a, a.x < b.x ? 1 : a.x > b.x ? -1 : a.face) && SLASHES.test(a.move)) a.vy = Math.max(a.vy, HANGS); // what he meets up there holds him for a moment
    }
  }
  /** Would a blow from over there be thrown back right now? */
  parries(from: number, heavy = false) { const h = this.hero; return (from - h.x) * h.face >= 0 && (h.move === 'guard' || h.move === 'hold') && this.guardAge <= this.opens(heavy); }
  /** For so many ticks after it came up his blade throws back what it meets. */
  private opens(heavy = false) { return Math.round(LEVELS[this.hard].parry * (this.land && heavy ? MEETS.heavy : 1) * (this.dull ? MEETS.dull : 1)); }
  /** Where he may hold it before him for as long as he likes: where there is something to lean against, or whoever has given his word for it. */
  stands() { return !this.land || this.given.bears(this) || !!this.heel?.calls || !!this.market?.hoard.calls || !!this.keeper || !!this.waif.once || this.waif.known || this.place === 'causeway'; }
  /** The blade comes up, once for every time he asks for it. */
  private raises(a: Actor) { this.take('guard'); this.dull = this.tick - this.sank < MEETS.again; this.guardAge = 0; a.vx = 0; this.set(a, 'guard'); return true; }
  wet(x: number, z: number, y: number) { this.say({ k: 'spark', x, z, y, dir: 1, kind: 'water', big: false, wet: true }); }
  chip(x: number, z: number) { this.say({ k: 'spark', x, z, y: 3, dir: 1, kind: 'iron', big: false }); }
  /** The same with bare fists, or with a shell: there are no sparks in that, only what the ground is made of. */
  pounds(x: number, z: number) { this.say({ k: 'spark', x, z, y: 3, dir: 1, kind: 'stone', big: false, floor: true }); }
  /** Thrown back by a guard at the right moment. */
  private reel(a: Actor, dir: number) {
    if (a.who === 'angler') { (this.raft?.maw ?? this.stretch?.rival)?.stagger(this, a); return; } if (this.turned) { this.turned.winces(this, a); return; } a.plan = []; if (!isSmall(a.who)) a.poise = 0;
    if (a.who === 'hound' || a.who === 'shrike' || a.who === 'listener' || a.who === 'mower') { a.hp -= 8; a.vx = -dir * 3; a.vy = 3.6; a.y = Math.max(a.y, .1); this.set(a, 'thrown'); } else if (!this.last.breaks(this, a, dir)) this.set(a, a.who === 'bearer' || a.who === 'husk' && a.hp > CORE ? 'open' : a.who === 'yoke' && this.phase === 2 ? 'gasp' : 'hurt');
  }
  /** Behind the door nothing reaches him from the front. A heavy blow strikes the door aside. */
  private clang(b: Actor, hit: Hit, by: Actor, dir: number): boolean {
    if (this.hot > 0 && by.who === 'hero' && !hit.breaks) hit = { ...hit, breaks: true }; // burning, it goes through any door
    const stop = hit.breaks ? 9 : 5, wood = b.who === 'bearer'; b.freeze = Math.max(b.freeze, stop); by.freeze = Math.max(by.freeze, stop); if (hit.breaks) this.shake(5); this.kick(dir, hit.breaks ? 4.5 : 1.8);
    this.say({ k: 'spark', x: b.x + b.face * 18, z: b.z, y: 32, dir: -dir, kind: 'iron', big: !!hit.breaks });
    if (hit.breaks) { b.hp -= hit.dmg * .4; b.vx = dir * 2.4; b.move = ''; this.set(b, b.hp > 0 ? 'open' : 'dying'); if (!isSmall(b.who)) this.toughen(b, 0); return true; }
    if (b.move === 'charge' && wood) this.cue('dclang', b.x); else { b.move = ''; this.set(b, 'block'); }
    if (by.y <= 0) by.vx = -dir * 2.4; return true;
  }
  hurt(b: Actor, hit: Hit, by: Actor, dir: number): boolean {
    const s = this.now(b), at = { x: b.x - dir * BODY[b.who].half * .6, z: b.z, y: b.y + BODY[b.who].tall * .55 };
    if (b.who === 'hero' && b.move === 'roll' && s.safe && by !== b) this.given.slips(this, by);
    if (s.safe && !(by.who === 'hero' && this.given.finds(this, b, hit)) && !(this.land && b.who === 'mender' && /^(hang|aim)$/.test(b.move)) || b.move === 'dying' || this.quiet && b.who !== 'hero') return false;
    if (b.who === 'morrow' && this.gaol.plea) { by.freeze = b.freeze = 6; b.flash = 4; this.shake(3); this.say({ k: 'spark', ...at, y: 44, dir, kind: 'blood', big: true }); this.gaol.strike(this, b); return true; }
    if (b.who === 'ram') return this.mill ? this.mill.ram.struck(this, b, hit, by, dir) : this.stretch?.rival?.bangs?.(this, b, hit, by, dir) ?? false;
    if (b.who === 'sevrin' && by.who === 'hero' && this.smith.meet(this, b)) return true;
    if (sunken(b) && !hit.breaks && !this.great) { this.wet(b.x, b.z, 4); this.cue('odrip', b.x); return false; } // under the mirror a light cut finds nothing
    const freeze = (n: number) => { by.freeze = Math.max(by.freeze, n); b.freeze = Math.max(b.freeze, n); };
    if (b.who === 'hero') {
      const facing = (by.x - b.x) * b.face >= 0; if (this.waif.once?.meets(this, b, by, hit)) return true;
      if (facing && this.parries(by.x, !!hit.breaks)) {
        // struck at the very moment the blade came up: the blow comes back
        this.set(b, 'block'); this.sank = -999; this.cue('chainbreak', b.x); this.cue('clasp', b.x); this.flash(.5); this.shake(4); this.kick(-dir, 5.5); freeze(this.land ? 15 : 13); if (this.land) this.slow = Math.max(this.slow, 16); this.rage = Math.min(100, this.rage + 22);
        this.say({ k: 'spark', ...at, x: b.x + b.face * 18, dir, kind: 'iron', big: true, met: true });
        if (by !== b && this.given.has(this, 'turned')) this.hurt(by, { ...hit, dmg: Math.round(hit.dmg * TURNED), pull: undefined, lift: undefined, stop: 0 }, b, -dir); if (by !== b && by.hp > 0) this.reel(by, dir); if (this.given.has(this, 'kindled')) { if (this.hot <= 0) { this.cue('eglow', b.x, 1.2); this.flash(.15); } this.hot = Math.max(this.hot, KINDLED); } this.scars?.on(this, 'parry', by.x, by.z);
        return true;
      }
      if (facing && (!hit.breaks || this.given.bears(this)) && (b.move === 'block' || this.stands() && (b.move === 'guard' || b.move === 'hold'))) {
        this.set(b, 'block'); b.hp = Math.max(1, b.hp - (this.given.bears(this) ? 0 : 1)); this.rage = Math.min(100, this.rage + 4); freeze(6); this.kick(dir, 2);
        this.say({ k: 'spark', ...at, x: b.x + b.face * 18, dir, kind: 'iron', big: false }); return true;
      }
      if (this.bitten.by !== by.id && this.tick - this.bitten.at < SPARED && this.land && !this.scene) return false; this.bitten = { by: by.id, at: this.tick };
      const had = b.hp; b.hp -= (!this.land ? hit.dmg : deep(hit.dmg, by === b ? 'things' : isSmall(by.who) ? 'small' : 'great', this.bright)) * (this.turned ? 1 / LEVELS[this.hard].wound : LEVELS[this.hard].wound) * (this.run ? LEVELS[this.hard].run * (by.grim ? 1.25 : isSmall(by.who) ? 1 : TAME[this.run.layer]) * this.scars!.hide : 1); if (this.waif.known) b.hp = Math.max(SPARE, b.hp); if (this.turned) b.hp = Math.max(this.turned.least, b.hp); if (this.scene) b.hp = Math.max(1, b.hp); /* nobody dies while something is being told */ if (b.hp <= 0 && !this.run) this.given.gets(this, b); this.owed.struck(this, had - Math.max(0, b.hp)); this.rage = Math.min(100, this.rage + hit.dmg * 1.1); this.cue('body', b.x);
      this.say({ k: 'spark', ...at, dir, kind: 'blood', big: hit.dmg > 14 });
      if (this.run) { if (b.hp <= 0 && this.run.more.breath > 0) { this.run.more.breath--; b.hp = MORE.breath; this.flash(.9); this.shake(9); this.cue('eburst', b.x); this.voice('girl_papa', true); this.say({ k: 'mend', x: b.x, z: b.z }); } this.scars!.on(this, 'hurt', by.x, by.z); }
    } else {
      if (this.turned?.blocks(this, b, by, hit, dir)) return true; if (b.who === 'child' && !this.great && this.waif.once?.meets(this, b, by, hit)) return true;
      const met = !(this.land && b.who === 'mender' && b !== this.mender && b.move !== 'doll'); if (!met && b.poise) return false; // she sits in the dark below, where nobody has met her yet: a blow only drives her up
      if (hidden(b)) { b.flash = 6; this.cue('flesh', b.x); this.say({ k: 'spark', ...at, y: 14, dir, kind: 'water', big: true }); freeze(7); if (!met) { b.poise = 1; return true; } if (b.move === 'doll') { this.snare.burst(this, b); return true; } b.hp -= hit.dmg * 1.6; this.home(b, by, hit.dmg); this.snare.found(this, b); this.toughen(b, 0); return true; }
      if (b.who === 'bearer' && !this.great && !(this.hot > 0 && by.who === 'hero' && b.move === 'open') && (by.x - b.x) * b.face > 0 && /^(walk|block|charge|rise)$/.test(b.move) && b.daze <= 0) return this.clang(b, hit, by, dir);
      if ((b.who === 'echo' || b.who === 'twin') && !this.great && (by.x - b.x) * b.face > 0 && /^(ward|block)$/.test(b.move) && b.daze <= 0) return this.clang(b, hit, by, dir);
      const sears = by.who === 'hero' && this.hot > 0 && !this.great, dealt = hit.dmg * (by.who !== 'hero' ? 1 : this.great || this.lent.own ? force(this.grown) : this.keen * this.given.worth(this, b)) * (sears ? EMBER.edge : 1) * (by.who === 'hero' && this.two.sharp && !this.great ? TURN.edge : 1) * (this.scars?.edge ?? 1) * (b.who === 'stoker' ? this.furnace.soft(b, by) : b.who === 'collector' && !this.great ? this.market!.hoard.soft(this, b, by) : 1); if (sears) { b.burn = EMBER.after; this.cue('ehit', b.x); }
      if (b.who === 'husk' && !this.great && b.hp > CORE && b.move !== 'rise') { shell(this, b, hit, by, dir, dealt); this.home(b, by, dealt * .6); this.rage = Math.min(100, this.rage + hit.dmg * .3); return true; }
      const open = !isSmall(b.who) && OPEN.test(b.move) || b.move === 'open' || b.daze > 0, dmg = dealt * (open ? 1.3 : 1);
      b.hp -= dmg; this.home(b, by, dmg); if (!this.great && !this.lent.own) this.rage = Math.min(100, this.rage + dmg / (by.who === 'hero' ? this.keen : 1) * .42 * burns(this.grown));
      if (b.who === 'giant') this.cue('bellhit', b.x); else { this.cue('flesh', b.x, 1.07 - Math.min(.34, hit.dmg * .011), .68 + Math.min(.3, hit.dmg * .009)); this.weighs(b, hit); } // the harder, the deeper and the louder
      if (this.mount.on?.b !== b) this.say({ k: 'spark', ...at, y: b.who === 'giant' || b.who === 'morrow' || b.who === 'sevrin' ? 34 + this.rand() * 40 : at.y, dir, kind: b.who === 'giant' ? 'stone' : 'water', big: hit.dmg > 14, ...(this.lent.own ? { wet: true as const } : {}) });
    }
    b.flash = hit.dmg < 8 ? 4 : 6; freeze(by === this.hero && this.land ? Math.round(hit.stop * HALTS[this.arm]) : hit.stop); if (hit.shake && hit.shake > 3) this.shake(hit.shake * .7); this.kick(hit.pull ? -dir : dir, b.who === 'hero' ? 2.8 + hit.dmg / 7 : 1.8 + hit.dmg / 7.5, hit.lift ? -1 : hit.breaks && by.y > 4 ? 1 : 0);
    if (!isSmall(b.who) && b.who !== 'hero') { this.toughen(b, hit.dmg); if (this.land && by === this.hero && (b.hp <= 0 || b.move === 'dying')) { by.freeze = b.freeze = LAST; this.shake(14); } if (b.who === 'yoke' && !this.scene) this.bond.touched(this, b, by); return true; }
    if (hit.soft && b.hp > 0 && b.who !== 'shrike') return true;
    if (b.grim && !hit.lift && !hit.breaks && b.hp > 0) { if (/^(walk|stand|hurt)$/.test(b.move)) b.vx = dir * 1.4; return true; }
    if (b.who === 'hero' && b.hp > 0 && (this.given.steady(this, b) || !hit.lift && /^haul/.test(b.move))) return true; // nothing small stops the anchor, and nothing at all whoever is steady
    if (sunken(b) && b.hp > 0) { b.move = ''; b.vx = dir * 1.6; this.set(b, 'open'); return true; } // driven up out of the deep
    if (b.who === 'echo' && (b.move === 'smash' || b.move === 'charge') && this.beat(b) > 0 && !hit.lift && b.hp > 0) return true;
    if (this.land && by === this.hero && b.hp > 0 && !hit.lift && !hit.breaks && this.last.defies(this, b)) { b.vx = dir * hit.push; return true; }
    // once the hook is on its way down, a light cut no longer stops it
    if (b.who === 'fisher' && b.move === 'hook' && b.step > 0 && b.step < 4 && !hit.lift && b.hp > 0) return true;
    // a door that hangs open stays open, an axe that is up comes down, and who still hears the bell doesn't even flinch
    if ((b.move === 'open' || b.move === 'chop' || b.daze > 0) && !hit.lift && b.hp > 0) { if (b.move !== 'chop') b.vx = dir * 1.2; return true; }
    b.daze = 0; b.face = dir > 0 ? -1 : 1; b.vx = dir * (hit.pull ? -hit.pull : hit.push);
    if (by === this.hero && this.land && isSmall(b.who) && !/^ends/.test(by.move)) { if (b.hp <= 0 && b.y <= 0 && !hit.lift && !hit.pull) { const f = FALLS[this.arm]; if (/^(plunge|crash|dive)/.test(by.move)) b.vx = 0; else if (hit.dmg >= f.from) hit = { ...hit, lift: f.up, push: f.far }; else b.vx = dir * f.far * .4; } else if (b.hp > 0 && !hit.lift && b.y <= 0 && this.last.wears(this, b, hit.dmg, dir, !!hit.breaks)) return true; }
    if (hit.lift) { b.vy = hit.lift; b.y = Math.max(b.y, .1); this.set(b, 'thrown'); b.t = 0; b.vx = dir * hit.push * .55; }
    else if (b.y > 0) { b.vy = 1.5; this.set(b, 'thrown'); }
    else if (b.hp <= 0) this.set(b, 'dying');
    else { b.move = ''; this.set(b, 'hurt'); }
    if (b.hp <= 0) { if (b.who === 'hero') this.slow = 50; else if (!this.foes().length) this.slow = 26; }
    return true;
  }
  /** The sword in somebody who staggers under him. It never ends anybody, and never what he is at just now: that is for the blow that tears it out (mount.ts). */
  wound(b: Actor, dmg: number) {
    const force = dmg * 1.3 * this.keen * (this.hot > 0 ? EMBER.edge : 1) * (this.two.sharp ? TURN.edge : 1) * (this.scars?.edge ?? 1), least = b.who === 'twin' ? b.max * (3 - this.himself.stage) / 4 : !this.run && this.phase === 1 && (b.who === 'sevrin' || b.who === 'veyra') ? b.max / 2 : 0;
    if (this.hot > 0) { b.burn = EMBER.after; this.cue('ehit', b.x); } b.hp = Math.min(b.hp, Math.max(1, least, b.hp - force)); b.flash = 6; this.rage = Math.min(100, this.rage + force * .42); this.home(b, this.hero, force);
  }
  half(a: Actor) { return BODY[a.who].half; }
  tall(a: Actor) { return BODY[a.who].tall; }
  /** A blow of his has gone home: something comes back to him, and his other blade may follow. */
  private home(b: Actor, by: Actor, dmg: number) { if (by.who !== 'hero' || this.great || this.lent.own) return; b.pressed = (this.tick - (b.touched ?? -999) < FENDS.lets ? b.pressed ?? 0 : 0) + 1; b.touched = this.tick; this.owed.lands(this, b, dmg); this.two.hit = 0; this.given.home(this, b); }
  /** What his sword has left in somebody goes on burning for a while. It never makes them flinch. */
  private sear(a: Actor) {
    if (--a.burn % 22 || a.hp <= 0 || a.move === 'dying' || this.now(a).safe || this.scene) return; a.flash = 3; this.say({ k: 'spark', x: a.x, z: a.z, y: BODY[a.who].tall * .5, dir: 0, kind: 'fire', big: false });
    if (!isSmall(a.who)) { if (this.waif.known) return; a.hp = Math.max(1, a.hp - 3); return; } a.hp -= 3; if (a.who === 'husk') { if (a.hp <= CORE && a.move !== 'bare' && a.poise <= 0) { a.hp = CORE; a.burn = 0; this.set(a, 'burst'); this.say({ k: 'shell', x: a.x, z: a.z }); } else a.hp = Math.max(1, a.hp); } else if (a.hp <= 0 && a.y <= 0) { a.daze = 0; this.set(a, 'dying'); }
  }
  /** The last blow of all (lastblow.ts): nothing makes it any harder or softer. */
  ends(b: Actor, hit: Hit, dir: number) { this.hurt(b, hit, this.hero, dir); }
  /** Pulled off his feet: it costs him no life, only his footing. */
  shakes(b: Actor, n: number) { if (b.hp > 0) this.toughen(b, n); }
  private toughen(b: Actor, dmg: number) {
    b.poise += dmg; if (b.who === 'mender') { this.unravel(b); return; } if (b.who === 'morrow') { this.gaol.wear(this, b); return; } if (b.who === 'sevrin') { this.smith.wear(this, b); return; } if (b.who === 'veyra') { this.mother.wear(this, b); return; } if (b.who === 'child') { if (this.turned) this.turned.wear(this, b); else if (this.keeper) this.keeper.wear(this, b); else this.waif.wear(this, b, dmg); return; } if (b.who === 'twin') { this.himself.wear(this, b); return; } if (b.who === 'yoke') { this.bond.wear(this, b); return; } if (b.who === 'stoker') { this.furnace.wear(this, b, dmg); return; } if (b.who === 'angler') { (this.raft?.maw ?? this.stretch?.rival)?.wear(this, b, dmg); return; } if (b.who === 'collector') { this.market!.hoard.wear(this, b); return; } if (b.who === 'crowned') { this.stretch!.rival!.wear(this, b, dmg); return; }
    if (b.hp <= 0) { b.hp = 0; b.plan = []; this.rings = []; this.slow = 70; this.flash(1); this.set(b, 'dying'); this.actors.forEach(o => { if (isSmall(o.who) && o.move !== 'dying') { o.hp = 0; o.y = 0; o.daze = 0; this.set(o, 'dying'); } }); this.play(this.run ? leavesIt() : this.land ? ringerFalls() : bellFalls()); return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.plan = []; b.poise = 0; this.set(b, 'hurt'); this.phase = 2; this.slow = 30; this.play(this.run ? roused() : this.land ? ringerHears() : hearsTheSea()); return; }
    if (b.poise >= (this.phase === 2 ? 130 : 115) + (this.land ? FIRMER * (b.knelt ?? 0) : 0) && b.move !== 'hurt') { b.poise = 0; b.plan = []; b.knelt = (b.knelt ?? 0) + 1; this.set(b, 'hurt'); }
  }

  /** The same for her: half of it and she puts out the lights, all of it and nothing is left but a net. */
  private unravel(b: Actor) {
    if (b.hp <= 0) { b.hp = 0; if (!this.land) b.y = 0; b.vy = 0; this.slow = 60; this.flash(.8); this.snare.still(this); this.set(b, 'dying'); this.play(this.run ? leavesIt() : this.stretch ? allSailed() : theFortieth()); return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.poise = 0; if (!this.land) b.y = 0; this.phase = 2; this.slow = 24; this.snare.nets = []; b.move = ''; this.set(b, 'hurt'); this.play(lightsOut()); return; }
    if (hangs(b)) { b.poise = 0; b.move = ''; this.set(b, 'hurt'); this.cue('snap', b.x); this.cue('mrip', b.x); this.shake(6); return; } // struck out of her ropes
    if (b.poise >= (this.phase === 2 ? 130 : 110) && b.y <= 0 && b.move !== 'hurt') { b.poise = 0; b.move = ''; this.set(b, 'hurt'); }
  }

  /* ---------- keeping bodies apart, waves, camera ---------- */
  private crowd() {
    if (this.quiet) return; // he may step around whoever is no danger to him any more
    const huge = (a: Actor) => a.who === 'giant' || a.who === 'morrow' || a.who === 'sevrin' || a.who === 'stoker' || a.who === 'collector', through = (a: Actor) => a.who === 'ram' || a.who === 'angler' || hidden(a) || sunken(a) || a.who === 'twin' && /^(sink|rise|pounce|away|charge)$/.test(a.move) || a.who === 'child' && /^(idle|rake|snatch|tremble|stay|offer|leave|swipes|dives|grasps|sinks|clutches|holds|lets)$/.test(a.move) || a.who === 'child' && (!!this.turned && this.turned.below.down >= 0 || !!this.keeper && (this.keeper.free || !/^gh[56]$/.test(this.now(a).pic))) || /^(cling|ride|dragged|seized|sink|gone|under|burst|crumble|fade|glide|flit\w*|kin|felled|crawl|shut|dead|lurk)$/.test(a.move) || a.move === 'roll' || (a.move === 'dash' && !this.now(a).free);
    const h = this.hero, r = h.move === 'roll' ? h.aim : null;
    if (r !== null && !this.land) { h.z += (r - h.z) * .12; this.raft?.holds(this, h); }
    for (let i = 0; i < this.actors.length; i++) for (let j = i + 1; j < this.actors.length; j++) {
      const a = this.actors[i], b = this.actors[j];
      if (a.y > 14 || b.y > 14 || a.move === 'dying' || b.move === 'dying' || through(a) || through(b) || Math.abs(a.z - b.z) > (huge(a) || huge(b) ? 16 : 9)) continue;
      const need = (BODY[a.who].half + BODY[b.who].half) * .85, d = b.x - a.x;
      if (Math.abs(d) >= need) continue;
      const wall = huge(a) || huge(b), push = Math.min(4, (need - Math.abs(d)) * (wall ? .7 : .3)) * (d >= 0 ? 1 : -1), firm = (o: Actor) => huge(o) || o.who === 'mender' || o.who === 'veyra' || o.who === 'child' || o.who === 'yoke' || o.who === 'crowned';
      if (!firm(a)) { a.x -= push; a.x = this.inside(a); } if (!firm(b)) { b.x += push; b.x = this.inside(b); }
      if (isSmall(a.who) && isSmall(b.who) && !this.land) { const lane = b.z >= a.z ? .35 : -.35; a.z -= lane; b.z += lane; for (const o of [a, b]) (this.raft ?? this.lift)?.holds(this, o); } // and nobody is crowded over an edge
    }
  }
  drown(x: number, z: number, hp?: number, who: Small = 'fisher', grim = false) {
    const f = this.spawn(who, Math.max(this.cam + 24, Math.min(this.cam + VIEW - 24, x)), z, x > this.hero.x ? -1 : 1, hp ?? LIFE[who] * (grim ? 2.4 : 1)); if (grim) f.grim = true;
    if (this.den) this.den.enters(this, f, x > this.cam + VIEW / 2); if (this.den && f.move === 'walk' && f.face < 0) return f; if (this.place === 'wreck' && who === 'fisher') { f.y = 210; f.vy = -2; this.set(f, 'tumble'); } else { this.set(f, 'rise'); if (who === 'shrike') f.y = 250; } (this.raft ?? this.lift ?? this.reeds)?.enters(this, f); this.stretch?.enters?.(this, f); return f;
  }
  /** The next ones come now. */
  rush(i: number) { this.wave = i; this.locked = true; this.heavyFeet = 0; this.queue = this.waves[i].foes.map((f, k) => ({ foe: k, in: 8 + f[2] })); }
  private stage() {
    if (this.run) this.shine();
    if (this.empty && !this.scene && !this.over && this.hero.x < GRAVE + 90 && !this.yard!.bag.has('grave')) { this.yard!.bag.add('grave'); this.play(whoLiesThere()); }
    if (this.scene || this.land || this.ruin && !this.gale || this.mill || this.quiet || this.run?.lair || this.over || this.hero.hp <= 0 || this.place === 'wheel' || this.sevrin || this.child || this.veyra) return;
    if (this.place === 'church' && !this.waves.length) {
      const g = this.giant!;
      if (this.phase === 2 && g.hp < g.max * .24 && this.wave < 9) { this.wave = 9; this.drown(this.hero.x - 150, 20, 20); this.drown(this.hero.x + 150, 60, 20); }
      return;
    }
    for (const q of this.queue) if (--q.in === 0) { const f = this.waves[this.wave].foes[q.foe]; this.drown(this.cam + VIEW / 2 + f[0], f[1], undefined, f[3], f[4]); }
    this.queue = this.queue.filter(q => q.in > 0);
    if (this.locked && !this.queue.length && this.foes().every(f => f.meek)) {
      this.locked = false; if (this.lad && !this.lad.away) this.lad.bring(rests(this)); else this.hero.hp = Math.min(this.hero.max, this.hero.hp + (this.run ? 7 : 28) * LEVELS[this.hard].heal); if (this.run) { this.run.fights++; this.lay(offers(this.run, this.wave), this.wave === this.waves.length - 1 && this.run.way!.grim ? 2 : 1); return; }
      if (this.wave === this.waves.length - 1) { if (this.stretch) this.stretch.won?.(this); else if (this.den) this.den.won(this); else if (this.raft) this.raft.won(this); else if (this.reeds) this.reeds.won(this); else if (this.lift) this.quiet = true; else if (this.market) this.mood = 'cold'; else if (this.place === 'wreck') this.nest(); else if (this.place === 'cells' && this.out !== null || this.place === 'foundry') this.waits(); else if (this.gale) { this.lad!.stay(-1); this.play(letsFind()); } else { rest(this); meanwhile(this, this.place === 'village' ? hisHouse() : this.place === 'cells' ? onlyDown() : this.place === 'bridge' ? pastHerWatch() : this.place === 'sea' ? openWater() : seaGoesBack()); } }
    }
    if (this.waves === FLOOD || this.gale) this.rage = Math.min(100, this.rage + .09); // the bell lies right there and lends him its voice, and so does the storm
    const next = this.waves[this.wave + 1];
    if (!this.locked && next && this.hero.x > next.at) this.rush(this.wave + 1);
    if (this.mender && !this.met && !this.stretch && this.hero.x > NEST.near) { this.locked = true; this.wave = HOLD.length; this.heavyFeet = 0; this.play(fortySailed()); }
    if ((this.yoke || this.stoker) && !this.stretch && !this.up && !this.locked && this.hero.x > LONE[this.yoke ? 'cells' : 'foundry'].near) { this.locked = true; this.wave = this.waves.length; this.heavyFeet = 0; this.hero.hp = this.hero.max; this.say({ k: 'mend', x: this.hero.x, z: this.hero.z }); this.play(this.yoke ? hisChain() : tooCold()); }
    if (!this.locked && !next && this.run && this.hero.x > this.wide - 60 && !this.lights.length) { this.over = true; this.say({ k: 'cleared' }); }
  }
  /* ---------- what a run gives him ---------- */
  /** Lights rise in a row in front of him. He can take `picks` of them. */
  private lay(all: readonly Prize[], picks = 1) {
    if (!all.length) return; const h = this.hero, gap = 74, lo = this.cam + 70, hi = Math.min(this.cam + VIEW - 70, this.wide - 100) - gap * (all.length - 1), from = Math.max(lo, Math.min(hi, h.x + (h.x > this.cam + VIEW * .62 ? -70 - gap * (all.length - 1) : 70)));
    this.picks = picks; this.cue('lure', from + gap); this.lights = all.map((prize, i) => ({ x: from + i * gap, z: 34, prize, t: -i * 9, gone: 0 }));
  }
  /** What a keeper leaves behind. */
  spoil() { this.lay(spoils(this.run!)); }
  /** The one he stands at. */
  get atLight() { const h = this.hero; return this.lights.find(l => !l.gone && l.t > 24 && Math.abs(l.x - h.x) < 26 && Math.abs(l.z - h.z) < 22) ?? null; }
  /** His hand closes around it. */
  private reach(a: Actor) {
    const l = this.atLight; if (!l || !this.take('attack')) return false; const run = this.run!, p = l.prize, was = run.most; take(run, p); this.set(a, 'land'); a.vx = 0;
    if (p.k === 'more' && p.of === 'heart') { a.max = run.most; a.hp = Math.min(a.max, a.hp + MORE.heart + run.most - was); this.say({ k: 'mend', x: a.x, z: a.z }); } if (p.k === 'arm') { this.arm = p.arm; this.two.spare = run.spare ?? null; } if (p.k === 'gift') this.gifts = new Set(run.gifts); if (p.k === 'ulti') this.ulti = p.ulti;
    this.cue('pact', l.x, 1.2); this.cue('mpick', l.x); this.flash(.3); this.shake(3); this.say({ k: 'took', prize: p, x: l.x, z: l.z }); l.gone = 1; if (--this.picks <= 0 || !this.lights.some(q => !q.gone)) for (const q of this.lights) q.gone ||= 1; return true;
  }
  /** One tick of them, and the way out of a keeper's place once he has chosen. */
  private shine() {
    for (const l of this.lights) if (l.gone) l.gone++; else l.t++; const had = this.lights.length; this.lights = this.lights.filter(l => l.gone < 30);
    if (this.run!.lair && had && !this.lights.length && !this.over) { this.over = true; this.say({ k: 'cleared' }); }
  }
  /** Where it wants to be. The picture lets him go a few steps without going too, so that it doesn't creep to and fro behind every one of them. */
  private camGoal() {
    const w = this.wide - VIEW, calm = (x: number) => { const at = Math.max(0, Math.min(w, x)), d = at - this.pane; return !this.soft || at <= 0 || at >= w ? at : Math.abs(d) <= GLIDE.rest ? this.pane : at - Math.sign(d) * GLIDE.rest; };
    if (this.turned) return this.turned.eye(this);
    if (this.stretch?.eye) { const at = this.stretch.eye(this); if (at !== null) return at; }
    if (this.past) return this.past.eye(this); if (this.den) return this.den.eye(this); if (this.raft) return this.raft.eye(this); if (this.market) { const at = this.market.eye(this); if (at !== null) return at; }
    if (this.night) return this.night.eye(this); if (this.sunk) return this.sunk.eye(this); if (this.rise) return 0; if (this.mill) return this.mill.eye(this);
    if (this.ruin) return this.gale ? RUIN.firm - 42 : Math.max(0, Math.min(this.wide - VIEW, this.hero.x - 236)); // what comes after him has to be seen as well as what he runs into
    const mid = this.hero.x - VIEW / 2, free = mid + this.way * AHEAD;
    if (this.locked) return this.place === 'church' ? 170 : Math.min(w, Math.max(0, (this.waves[this.wave]?.at ?? this.wide) - VIEW / 2 + 40));
    if (this.child) { const h = this.hero.x, her = this.waif.small?.x ?? this.waif.x, seen = (h + her) / 2 - VIEW / 2; if (this.waif.look !== null) return Math.max(0, Math.min(w, this.waif.look - VIEW / 2)); return Math.max(0, Math.min(w, Math.max(h + 130 - VIEW, Math.min(h - 130, seen)))); }
    const big = this.giant ?? this.morrow ?? this.sevrin ?? (this.mother.dark ? null : this.veyra) ?? this.twin ?? (this.run?.lair ? this.yoke ?? this.stoker : null); // where she is in the dark he has to hear
    if (big) { // all of him, as long as the father stays in the picture too
      const h = this.hero.x, seen = Math.min(Math.max((this.soft ? mid + this.ahead * .3 : free) * .7 + (big.x - VIEW / 2) * .3, big.x + 78 - VIEW), big.x - 78); return calm(Math.min(Math.max(seen, h + 60 - VIEW), h - 60));
    }
    return calm(free);
  }
  weary(ticks: number) { this.heavyFeet = this.lean ? 0 : ticks; }
  /** A cry throws him a few steps back, without a wound. */
  shove() {
    const h = this.hero, g = (this.giant ?? this.morrow ?? this.sevrin ?? this.mender ?? this.veyra ?? this.child ?? this.twin ?? this.yoke ?? this.stoker ?? this.mill?.ram.a ?? this.raft?.maw.a ?? this.market?.hoard.a ?? this.stretch?.rival?.a)!; if (this.great || this.mount.on || h.move === 'dying') return;
    h.y = 0; h.vy = 0; h.face = g.x > h.x ? 1 : -1; this.set(h, 'hurt'); h.vx = -h.face * Math.max(3, 17 - Math.abs(g.x - h.x) * .07);
  }
}
