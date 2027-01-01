// What a place does to the figures in it: every place has its own lights, and they fall on whoever comes near them.
// The wet ground shows everybody a second time, upside down.
import { airy, dress, mood, stand, tone, type Lit, type Mood, type Tone } from './dress';
import { each, NAMES, STRETCHES } from './stretches';
import { FINE, grain, patch } from './ink';
import { bleed, type Wound } from './wound';
import type { Frame } from './view';
import type { Place } from './world';
import { isSmall, type Who } from './moves';

/** Where a light hangs in the painting of the place (in units from its left edge), what colour it is, how far it reaches, and whether it is a fire. */
interface Lamp { x: number; color: string; reach: number; power: number; fire?: boolean }
/** What light and air go by: the place, or the village in the night, hours after he has left it. The street in front of his house when the sun has gone down, and when all its colour has gone. */
export type Sky = Place | 'late' | 'dusk' | 'lost';
const LAMPS: Record<Sky, readonly Lamp[]> = {
  home: [{ x: 118, color: '#ffb45e', reach: 2000, power: .55 }, { x: 850, color: '#ffc070', reach: 130, power: .3, fire: true }, { x: 908, color: '#ffb050', reach: 110, power: .3 }],
  dusk: [{ x: 118, color: '#9487ad', reach: 2000, power: .4 }, { x: 851, color: '#ffb050', reach: 96, power: .7, fire: true }, { x: 922, color: '#ffa844', reach: 120, power: 1, fire: true }, { x: 1010, color: '#ffb45e', reach: 80, power: .5, fire: true }], lost: [{ x: 118, color: '#aab4b6', reach: 2000, power: .34 }, { x: 922, color: '#c4cecf', reach: 90, power: .5 }],
  village: [{ x: 842, color: '#ff9a4e', reach: 2000, power: .82 }], late: [{ x: 842, color: '#cdeee6', reach: 2000, power: .74 }],
  wreck: [{ x: 600, color: '#bcd6ff', reach: 420, power: .7 }, { x: 60, color: '#aae2de', reach: 170, power: .66 }, { x: 510, color: '#aae2de', reach: 150, power: .6 }, { x: 1010, color: '#aae2de', reach: 170, power: .66 }],
  church: [{ x: 616, color: '#d2e8d6', reach: 2000, power: .72 }],
  cells: [{ x: 168, color: '#ffae5a', reach: 250, power: .9, fire: true }, { x: 679, color: '#ffae5a', reach: 250, power: .9, fire: true }, { x: 303, color: '#b5c8e8', reach: 170, power: .62 }, { x: 770, color: '#b5c8e8', reach: 170, power: .62 }, { x: 1000, color: '#ffae5a', reach: 170, power: .5, fire: true }],
  sunk: [], rise: [],
  raft: [{ x: 166, color: '#bcd6ff', reach: 1200, power: .6 }, { x: 981, color: '#ff8a4a', reach: 700, power: .5, fire: true }],
  shells: [{ x: 229, color: '#ffdcc0', reach: 230, power: .7 }, { x: 320, color: '#ffdcc0', reach: 170, power: .5 }, { x: 471, color: '#ffdcc0', reach: 190, power: .6 }, { x: 765, color: '#ffdcc0', reach: 230, power: .7 }, { x: 951, color: '#ffdcc0', reach: 210, power: .65 }],
  reeds: [{ x: 500, color: '#e6e07a', reach: 2000, power: .62 }], hide: [{ x: 440, color: '#ffc46a', reach: 2000, power: .6 }], cove: [{ x: 540, color: '#ffb45e', reach: 2000, power: .72 }],
  lift: [],
  den: [{ x: 112, color: '#b5c8e8', reach: 190, power: .6 }, { x: 531, color: '#b5c8e8', reach: 230, power: .75 }, { x: 790, color: '#ffae5a', reach: 260, power: .95, fire: true }],
  wheel: [{ x: 540, color: '#ff8f40', reach: 900, power: .92, fire: true }, { x: 152, color: '#b5c8e8', reach: 210, power: .55 }, { x: 930, color: '#b5c8e8', reach: 210, power: .55 }],
  foundry: [{ x: 196, color: '#ff9a3c', reach: 330, power: .9, fire: true }, { x: 686, color: '#ff9a3c', reach: 330, power: .9, fire: true }, { x: 1010, color: '#ff9a3c', reach: 260, power: .8, fire: true }, { x: 432, color: '#e0503a', reach: 220, power: .5 }],
  mill: [{ x: 192, color: '#ff8a34', reach: 300, power: .92, fire: true }, { x: 520, color: '#ff8a34', reach: 260, power: .8, fire: true }, { x: 668, color: '#ff8a34', reach: 260, power: .92, fire: true }, { x: 877, color: '#ff8a34', reach: 300, power: .92, fire: true }],
  crucible: [{ x: 540, color: '#ffa63c', reach: 900, power: 1, fire: true }, { x: 66, color: '#9fc0e8', reach: 190, power: .6 }, { x: 1020, color: '#9fc0e8', reach: 190, power: .6 }],
  night: [{ x: 150, color: '#ff9440', reach: 420, power: 1, fire: true }, { x: 420, color: '#ff9440', reach: 300, power: .9, fire: true }, { x: 560, color: '#ff8436', reach: 260, power: .85, fire: true }, { x: 975, color: '#ff8436', reach: 420, power: .85, fire: true }],
  flooded: [{ x: 60, color: '#b4d8ff', reach: 520, power: .85 }, { x: 1024, color: '#b4d8ff', reach: 520, power: .85 }],
  bridge: [{ x: 724, color: '#c6b6e4', reach: 2000, power: .85 }],
  pier: [{ x: 534, color: '#c1afe2', reach: 1200, power: .92 }],
  sea: [{ x: 540, color: '#ffd08a', reach: 1100, power: .8 }], deep: [{ x: 540, color: '#ff9f7a', reach: 1300, power: .92 }], ...each(p => p.lamps ?? []), };
/** The colour of the air in a place, and how much of it lies on everybody in it. */
export const AIR: Record<Sky, readonly [color: string, thick: number]> = { late: ['#12283a', .14], reeds: ['#26382e', .13], home: ['#7a3a1e', .1], dusk: ['#1e2036', .3], lost: ['#33393b', .56], hide: ['#7a4a1e', .08], cove: ['#7a3420', .12], village: ['#5c1a2a', .2], wreck: ['#15263c', .1], church: ['#0f3340', .14], cells: ['#142436', .12], sunk: ['#0b2a2e', .26], rise: ['#04161c', .1], den: ['#142436', .12], raft: ['#101c34', .14], shells: ['#2a1c2c', .13], lift: ['#241410', .15], wheel: ['#2a1614', .14], foundry: ['#34140c', .16], mill: ['#32120c', .16], crucible: ['#30160c', .15], night: ['#3a120c', .14], flooded: ['#10222e', .16], bridge: ['#1a1434', .15], pier: ['#1a132a', .14], sea: ['#14284c', .2], deep: ['#241a3c', .17], ...each(p => p.air) };
/** How much light there is for everybody who stands in a place; where nothing is said, this much. */
const BRIGHT: Partial<Record<Sky, number>> = { church: .95, cells: 1.06, den: 1, late: .95, village: 1.2, vein: 1.5, shells: 1.2, deep: .86, hide: 1, cove: 1, home: 1, belfry: 1.12, roofs: 1.16, marsh: 1.12, hulk: 1.12, mole: 1.12, ward: 1.12, pit: 1.12, cistern: 1.12, tread: 1.12, tideway: 1.1, works: 1.04, delve: 1.1 }, PLAIN = 1.04;
/** What its painting is made of: the colour of everything bright in it, and the colour of its shadows (measured). Whoever stands before it has no others. */
const HUES: Readonly<Record<string, readonly [light: string, dark: string]>> = { belfry: ['#5c6b84', '#1d2636'], roofs: ['#8e4a42', '#181016'], marsh: ['#5b6038', '#10150f'], hulk: ['#4c5868', '#0e131b'], mole: ['#5c5469', '#0f0d15'], ward: ['#415450', '#0d1211'], pit: ['#4a4690', '#0b0920'], cistern: ['#2f5a58', '#07181a'], tread: ['#415450', '#0d1211'], tideway: ['#535d68', '#14161c'], works: ['#5a5550', '#141210'], delve: ['#4e5c6b', '#12161d'], bridge: ['#4e4973', '#282741'], causeway: ['#39455a', '#101929'], cells: ['#2e3438', '#181d21'], church: ['#3e586d', '#18212c'], cove: ['#d0a97c', '#7c604e'], crucible: ['#61483c', '#231e1d'], deep: ['#3c3a50', '#131f34'], den: ['#34383c', '#1a1d20'], dusk: ['#423b5b', '#0f1123'], ebb: ['#7e5e6c', '#2d2b4c'], flooded: ['#4e5b66', '#1b1e21'], foundry: ['#5b3e34', '#352927'], frost: ['#bac8d6', '#7e91a3'], gate: ['#4f2d2a', '#1a0e14'], hide: ['#d1b88d', '#614933'], home: ['#ab8155', '#32251a'], late: ['#1d2f42', '#09121e'], lift: ['#38211d', '#1d0f0f'], lost: ['#5a6266', '#181c20'], mill: ['#3b201c', '#1a1114'], night: ['#581e10', '#1a0708'], pier: ['#4f496f', '#25243a'], raft: ['#272e43', '#131a2b'], rails: ['#4c2a20', '#140a0d'], reeds: ['#637562', '#2d3430'], rise: ['#2b4351', '#142632'], sea: ['#556076', '#162a48'], shells: ['#816d6e', '#393336'], sluice: ['#2a1d1d', '#0d070c'], sunk: ['#193934', '#000d0e'], vein: ['#1a232d', '#121b24'], village: ['#8e4a42', '#181016'], wheel: ['#37353a', '#1b1e24'], wreck: ['#414954', '#1b1d21'] };
/** How far the light of a place takes the colours out of whoever stands in it; where nothing is said, this far. */
const WASH: Partial<Record<Sky, number>> = { belfry: .52, roofs: .4, shells: .54, wreck: .42, church: .34, cells: .34, den: .34, wheel: .2, crucible: .16, foundry: .16, mill: .16, home: 0, hide: 0, cove: 0, lost: .5, late: .4, deep: .3, raft: .34 }, SOME = .26;
const moods = new Map<Sky, Mood>(), moodOf = (s: Sky): Mood => { let m = moods.get(s); if (!m) { const [air, thick] = AIR[s], [light, dark] = HUES[s] ?? [air, air]; moods.set(s, m = { ...mood(light, dark, air, thick > .25 ? thick : thick * .4, BRIGHT[s] ?? PLAIN, WASH[s] ?? SOME), front: whiteIn(s).front }); } return m; };
/** A door, a boat, the way out of a ship: whatever is large and stands there for good belongs to the place, and wood has hardly a brown of its own left in the light that lies there. Only so little do the few small things take on that somebody has to find. */
const BELONGS = .74, large = (w: number, h: number) => h > 100 || w > 140, settled = new Map<Sky, Mood>(), settledIn = (s: Sky): Mood => { let m = settled.get(s); if (!m) { const own = moodOf(s); settled.set(s, m = { ...own, wash: Math.max(BELONGS, own.wash) }); } return m; };
/** One colour of whatever grows or stands there for good. */
const rooted = new Map<string, readonly number[]>();
/** A whole sheet of such things, colour by colour. */
export function settle(from: CanvasImageSource, w: number, h: number, s: Sky): HTMLCanvasElement {
  const g = sheet(w, h); g.drawImage(from, 0, 0); const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 128) continue; const own = hex([p[i], p[i + 1], p[i + 2]]), key = s + own; let c = rooted.get(key); if (!c) rooted.set(key, c = tone(airy(own, settledIn(s)))); p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; } g.putImageData(d, 0, 0); return g.canvas;
}
/** Things with a fire in them. */
const FIRES = new Set(['conch', 'lamp', 'mast', 'iron', 'iron1', 'sword']);
/** Where water and wet stone catch the light: x, y, width and height in the painting, in units, and how many glints come and go there. */
interface Glint { on: 'far' | 'floor'; at: readonly [x: number, y: number, w: number, h: number]; n: number; color: string }
const GLINTS: Record<Sky, readonly Glint[]> = {
  home: [{ on: 'far', at: [88, 140, 64, 78], n: 34, color: '#ffe2a0' }, { on: 'far', at: [0, 160, 300, 58], n: 26, color: '#ffb870' }, { on: 'floor', at: [88, 230, 60, 126], n: 14, color: '#ffc47a' }, { on: 'floor', at: [872, 230, 60, 126], n: 14, color: '#ffc47a' }],
  dusk: [{ on: 'far', at: [88, 146, 64, 72], n: 14, color: '#d8b0c0' }, { on: 'far', at: [0, 160, 300, 58], n: 18, color: '#8a85a2' }, { on: 'floor', at: [872, 230, 60, 90], n: 10, color: '#ffc47a' }], lost: [],
  village: [{ on: 'far', at: [812, 150, 62, 68], n: 26, color: '#ffc27a' }, { on: 'far', at: [560, 176, 250, 44], n: 16, color: '#d8603c' }, { on: 'floor', at: [92, 226, 46, 130], n: 12, color: '#ffa65c' }, { on: 'floor', at: [508, 226, 48, 130], n: 14, color: '#ffa65c' }, { on: 'floor', at: [872, 226, 52, 130], n: 14, color: '#ffa65c' }],
  late: [{ on: 'far', at: [812, 150, 62, 68], n: 26, color: '#dff4ea' }, { on: 'far', at: [560, 176, 250, 44], n: 16, color: '#7fa9bc' }, { on: 'floor', at: [92, 226, 46, 130], n: 12, color: '#a9d2d6' }, { on: 'floor', at: [508, 226, 48, 130], n: 14, color: '#a9d2d6' }, { on: 'floor', at: [872, 226, 52, 130], n: 14, color: '#a9d2d6' }],
  wreck: [{ on: 'far', at: [560, 118, 110, 26], n: 12, color: '#cfe2ff' }, { on: 'floor', at: [0, 230, 1080, 120], n: 18, color: '#8fb8d6' }],
  church: [{ on: 'far', at: [0, 176, 1080, 58], n: 60, color: '#bfeee6' }, { on: 'floor', at: [0, 246, 1080, 110], n: 26, color: '#9fe6da' }],
  cells: [{ on: 'far', at: [281, 68, 46, 21], n: 8, color: '#b5c8e8' }, { on: 'far', at: [746, 68, 46, 21], n: 8, color: '#b5c8e8' }, { on: 'floor', at: [148, 246, 40, 108], n: 14, color: '#ffbe6e' }, { on: 'floor', at: [660, 246, 40, 108], n: 14, color: '#ffbe6e' }, { on: 'floor', at: [290, 246, 32, 108], n: 12, color: '#bfe0ff' }, { on: 'floor', at: [816, 246, 30, 108], n: 12, color: '#bfe0ff' }, { on: 'floor', at: [985, 246, 30, 108], n: 8, color: '#ffbe6e' }],
  sunk: [], rise: [],
  raft: [{ on: 'floor', at: [126, 221, 80, 36], n: 30, color: '#dbe8ff' }, { on: 'floor', at: [948, 221, 66, 36], n: 26, color: '#ff9a4e' }, { on: 'floor', at: [0, 222, 1080, 34], n: 30, color: '#7fa3c4' }],
  shells: [{ on: 'far', at: [440, 168, 210, 66], n: 26, color: '#8fb0b6' }, { on: 'floor', at: [30, 244, 270, 110], n: 26, color: '#ffd9ba' }, { on: 'floor', at: [340, 244, 230, 60], n: 18, color: '#ffd9ba' }, { on: 'floor', at: [560, 256, 180, 44], n: 14, color: '#9fc0c4' }, { on: 'floor', at: [700, 246, 330, 108], n: 30, color: '#ffd9ba' }],
  reeds: [{ on: 'far', at: [160, 186, 100, 48], n: 26, color: '#f0ec9a' }, { on: 'far', at: [512, 186, 80, 48], n: 24, color: '#f4efa4' }, { on: 'far', at: [842, 186, 90, 48], n: 20, color: '#d0dab8' }, { on: 'floor', at: [66, 284, 170, 40], n: 22, color: '#e6e59a' }, { on: 'floor', at: [350, 262, 140, 28], n: 16, color: '#e6e59a' }, { on: 'floor', at: [590, 290, 140, 34], n: 16, color: '#d2e0c1' }, { on: 'floor', at: [842, 292, 150, 34], n: 18, color: '#e6e59a' }],
  hide: [{ on: 'far', at: [160, 186, 100, 48], n: 30, color: '#fff0b4' }, { on: 'far', at: [512, 186, 80, 48], n: 26, color: '#fff4c4' }, { on: 'far', at: [842, 186, 90, 48], n: 24, color: '#ffe09a' }, { on: 'floor', at: [66, 284, 170, 40], n: 20, color: '#ffe6a0' }, { on: 'floor', at: [350, 262, 140, 28], n: 14, color: '#ffe6a0' }, { on: 'floor', at: [590, 290, 140, 34], n: 14, color: '#ffe6a0' }],
  cove: [{ on: 'far', at: [516, 160, 48, 92], n: 46, color: '#fff2c0' }, { on: 'far', at: [120, 162, 840, 84], n: 60, color: '#ffc890' }, { on: 'floor', at: [496, 257, 90, 14], n: 12, color: '#ffd89a' }],
  lift: [],
  den: [{ on: 'far', at: [88, 52, 52, 28], n: 8, color: '#b5c8e8' }, { on: 'far', at: [488, 74, 84, 40], n: 22, color: '#bfe0ff' }, { on: 'floor', at: [92, 246, 26, 108], n: 12, color: '#bfe0ff' }, { on: 'floor', at: [506, 246, 40, 108], n: 16, color: '#bfe0ff' }, { on: 'floor', at: [156, 246, 26, 108], n: 8, color: '#ffbe6e' }, { on: 'floor', at: [776, 246, 40, 108], n: 14, color: '#ffbe6e' }],
  wheel: [{ on: 'far', at: [494, 196, 92, 38], n: 18, color: '#ffd07a' }, { on: 'floor', at: [498, 240, 88, 112], n: 40, color: '#ffae5a' }, { on: 'floor', at: [138, 240, 28, 112], n: 12, color: '#bfe0ff' }, { on: 'floor', at: [914, 240, 28, 112], n: 12, color: '#bfe0ff' }],
  foundry: [{ on: 'far', at: [40, 226, 1000, 10], n: 60, color: '#ffd07a' }, { on: 'floor', at: [70, 240, 90, 60], n: 14, color: '#ff9a3c' }, { on: 'floor', at: [380, 240, 90, 90], n: 16, color: '#ff9a3c' }, { on: 'floor', at: [640, 240, 90, 90], n: 16, color: '#ff9a3c' }, { on: 'floor', at: [930, 240, 90, 60], n: 14, color: '#ff9a3c' }],
  mill: [{ on: 'far', at: [0, 236, 1080, 10], n: 70, color: '#ffd07a' }, { on: 'far', at: [184, 214, 16, 26], n: 8, color: '#fff0b4' }, { on: 'far', at: [660, 214, 16, 26], n: 8, color: '#fff0b4' }, { on: 'far', at: [870, 214, 16, 26], n: 8, color: '#fff0b4' }, { on: 'floor', at: [40, 254, 60, 90], n: 12, color: '#ff8a3c' }, { on: 'floor', at: [240, 254, 60, 70], n: 10, color: '#ff8a3c' }, { on: 'floor', at: [410, 254, 50, 90], n: 12, color: '#ff8a3c' }, { on: 'floor', at: [640, 254, 60, 90], n: 14, color: '#ff8a3c' }, { on: 'floor', at: [980, 254, 50, 80], n: 12, color: '#ff8a3c' }],
  crucible: [{ on: 'far', at: [476, 78, 130, 26], n: 26, color: '#fff0b4' }, { on: 'far', at: [534, 112, 14, 116], n: 20, color: '#fff6d2' }, { on: 'floor', at: [470, 240, 150, 116], n: 54, color: '#ffc25a' }, { on: 'floor', at: [20, 240, 90, 90], n: 10, color: '#9fc0e8' }, { on: 'floor', at: [960, 240, 90, 90], n: 10, color: '#9fc0e8' }],
  night: [{ on: 'far', at: [540, 156, 380, 60], n: 30, color: '#d8602a' }, { on: 'far', at: [828, 158, 18, 60], n: 12, color: '#ffb35a' }, { on: 'floor', at: [46, 226, 104, 130], n: 26, color: '#ffa04a' }, { on: 'floor', at: [326, 226, 40, 130], n: 12, color: '#ffa04a' }, { on: 'floor', at: [516, 226, 56, 130], n: 24, color: '#ffa04a' }, { on: 'floor', at: [880, 226, 100, 130], n: 24, color: '#ffa04a' }],
  flooded: [{ on: 'far', at: [14, 116, 92, 118], n: 40, color: '#dcecff' }, { on: 'far', at: [978, 116, 92, 118], n: 40, color: '#dcecff' }, { on: 'floor', at: [0, 240, 260, 116], n: 34, color: '#cfe4f6' }, { on: 'floor', at: [820, 240, 260, 116], n: 34, color: '#cfe4f6' }, { on: 'floor', at: [260, 240, 560, 116], n: 34, color: '#7fa4bc' }],
  bridge: [{ on: 'far', at: [120, 156, 900, 54], n: 46, color: '#bfb4d9' }, { on: 'floor', at: [640, 240, 130, 116], n: 34, color: '#d9ccec' }, { on: 'floor', at: [0, 244, 1080, 110], n: 30, color: '#968db1' }],
  pier: [{ on: 'far', at: [490, 158, 86, 66], n: 26, color: '#e6d8ff' }, { on: 'far', at: [0, 176, 1080, 50], n: 34, color: '#a499c0' }, { on: 'floor', at: [478, 240, 120, 116], n: 44, color: '#d1c1e8' }, { on: 'floor', at: [0, 244, 1080, 110], n: 26, color: '#8b81a8' }],
  sea: [{ on: 'floor', at: [440, 228, 210, 100], n: 46, color: '#ffd690' }, { on: 'floor', at: [0, 230, 1080, 120], n: 40, color: '#8fb0d8' }],
  deep: [{ on: 'floor', at: [476, 239, 130, 118], n: 60, color: '#ffc0a0' }, { on: 'floor', at: [0, 242, 1080, 112], n: 36, color: '#8d8fb1' }], ...Object.fromEntries(NAMES.flatMap(n => STRETCHES[n].back ? [[n, STRETCHES[n].back]] : [])), ...each(p => p.glints ?? []), };
/** How something white looks in a place: on the side it turns to us, and where the light from above and from behind lies on it; and the colour of the line which that light draws along its outline, where it is strong enough to draw one. Where nothing is said, it follows from the colours of the painting. */
const WHITE: Partial<Record<Sky, readonly [front: string, over: string, edge?: string]>> = {
  belfry: ['#76849e', '#d2deec', '#dbe8f6'], roofs: ['#885454', '#ec8c60', '#ffa268'], marsh: ['#6f7448', '#c9c47a', '#efe6a0'], hulk: ['#687787', '#b9cede', '#daf1f9'], mole: ['#73697e', '#cabfc4', '#ece2dc'], ward: ['#66827b', '#c3d3c5', '#e6eddc'], pit: ['#6a68b0', '#b8bbe4', '#dfe6f4'], cistern: ['#4f8a86', '#a9dcd0', '#e2f6e6'], tread: ['#66827b', '#c3d3c5', '#e6eddc'], tideway: ['#869199', '#d3d7d6', '#f4f2ea'], works: ['#8a8078', '#cbbba8', '#ffd9a0'], delve: ['#627180', '#bac5ca', '#e2e9e8'], ebb: ['#80728f', '#deb0ba', '#ffc07c'], causeway: ['#68768e', '#96a8c6', '#a9bfe0'], village: ['#885454', '#ec8c60', '#ffa268'], shells: ['#aa93a1', '#d6bcc4'],
};
/** The shade beside a fire is brown, never pink. */
const earthen = ([r, g, b]: readonly number[]) => r > g * 1.2 && r > b * 1.2 && b > g * .9 ? [r, (g + b) / 2, g * .9] : [r, g, b];
const pale = (c: readonly number[], by: number, most: number) => { const g = grey(c), t = c.map(v => v + (g - v) * by), k = most / Math.max(...t); return t.map(v => v * k); };
const whites = new Map<Sky, { front: Tone; over: readonly Lit[] }>(), whiteIn = (s: Sky) => { let q = whites.get(s); if (!q) { const own = WHITE[s], [l, d] = HUES[s] ?? [AIR[s][0], AIR[s][0]], a = tone(l), b = tone(d), both = a.map((v, i) => v / Math.max(...a) + b[i] / Math.max(...b)), front = own ? tone(own[0]) : pale(earthen(both), both[0] > both[2] * 1.3 ? .46 : Math.max(0, Math.min(.35, Math.max(...both) / Math.min(...both) / 2 - .65)), 142 * (BRIGHT[s] ?? PLAIN)); whites.set(s, q = { front: front.map(v => v / 255) as unknown as Tone, over: [{ color: own?.[1] ?? hex(pale(a, .3, 214)), side: 0, a: 1, ...(own?.[2] ? { edge: own[2] } : {}) }] }); } return q; };
const aired = new Map<string, string>(), grey = (c: readonly number[]) => c[0] * .3 + c[1] * .59 + c[2] * .11, hex = (c: readonly number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** A colour in the light of a place, for whatever flies through its air. */
export function inLight(color: string, s: Sky): string { const key = s + color; let c = aired.get(key); if (!c) aired.set(key, c = airy(color, moodOf(s))); return c; }
/** What the ground looks like: the middle of all its dots (measured); where nothing is said, plain wet stone. */
const SOIL: Partial<Record<Sky, string>> = { belfry: '#39455a', roofs: '#2a1a20', marsh: '#1c2116', hulk: '#1b2027', mole: '#201c2a', ward: '#1c2625', pit: '#1a1740', cistern: '#12282a', tread: '#1c2625', tideway: '#1f232b', works: '#221d1a', delve: '#1a2029', bridge: '#282a4b', causeway: '#16263f', cells: '#1e2530', church: '#1c2532', cove: '#644e42', crucible: '#3a2c2c', deep: '#192442', den: '#1f252d', dusk: '#111426', ebb: '#302d4d', flooded: '#2b2f37', foundry: '#3e3235', frost: '#b4c2d1', gate: '#1d0f16', hide: '#4a3522', home: '#3b2a1f', late: '#0b131f', lift: '#2e2628', lost: '#20252a', mill: '#2c2023', night: '#1d0c0c', pier: '#2d2b4c', raft: '#403a3c', rails: '#4a291e', reeds: '#2a2d2a', sea: '#21344f', shells: '#635354', sluice: '#2c2024', vein: '#111a29', village: '#160f15', wheel: '#20242e', wreck: '#22242a' };
const soil = (s: Sky) => tone(SOIL[s] ?? '#23242a');
/** The shade under somebody's feet. On dark ground it is only darker; on snow it has the blue of the sky that still reaches it. */
export const shadeOn = (s: Sky, much = .42, dark = '0,0,0') => `rgba(${grey(soil(s)) > 150 ? '28,58,108' : dark},${much})`;
/** What is thrown up from the ground has the colours of the ground, and where that lies in the dark, of the light: a cloud is only a little lighter than what it lies over, soot hardly at all. */
const dusty = (s: Sky, over: number, first: number): string[] => { const own = soil(s), sky = tone((HUES[s] ?? AIR[s])[0]), g = grey(own), k = grey(sky), a = Math.min(1, Math.max(0, (g - 15) / 45)), l = g + over; return [l + first, l, l * .77, l * .57, l * .4].map(v => hex(own.map((q, i) => (.35 + (q / g * a + sky[i] / k * (1 - a)) * .65) * v))); };
/** Foam by hand, where the sky is so strong a colour that it would look like sweets. */
const FOAM: Partial<Record<Sky, readonly string[]>> = { ebb: ['#d9cbdf', '#a08cab', '#766583', '#51445e', '#302a3c'] };
/** Five tones in the light of a place. Water has the brightest there is on its crests: what glints on the ground there. */
export function tonesIn(colors: readonly string[], s: Sky, of: 'sea' | 'tide' | 'smoke' | 'soot' | 'wood' | 'cold'): string[] {
  if (of === 'wood') return colors.map(c => inLight(c, s)); if (of === 'cold') return colors.map((c, n) => { const own = tone(c), here = tone(inLight(c, s)); return n ? hex(here) : hex(own.map((v, i) => (v + here[i]) / 2)); }); // a flash of steel is white at its heart, and all around it is already the light it flashes in
  if (of === 'smoke') return dusty(s, 62, 40); if (of === 'soot') return dusty(s, 30, 22); if (of === 'tide' && FOAM[s]) return [...FOAM[s]!];
  const sky = tone((HUES[s] ?? AIR[s])[0]), glint = GLINTS[s]?.find(g => g.on === 'floor')?.color, crest = glint ? tone(glint) : null, body = grey(soil(s)) < 61 ? .84 : 1; // where it is dark, only the crests are bright
  return colors.map((c, n) => { const own = tone(inLight(c, s)), k = grey(own) / grey(sky); return hex(own.map((v, i) => { v += (sky[i] * k - v) * .5; return n === 1 ? v * body : n || !crest ? v : (v + crest[i]) / 2; })); });
}
/** How much of a figure the wet ground gives back. */
const WET: Record<Sky, number> = { late: .22, dusk: .16, lost: .1, reeds: .2, home: .13, hide: .16, cove: .08, village: .2, wreck: .15, church: .34, cells: .25, sunk: 0, rise: 0, den: .25, raft: .1, shells: .24, lift: .16, wheel: .28, foundry: .16, mill: .18, crucible: .2, night: .3, flooded: .42, bridge: .36, pier: .38, sea: .52, deep: .5, ...each(p => p.wet ?? .1) };
/** So much of the light of a place he takes on, because he has to be seen everywhere, and so much whatever lies there. */
const HIS = .62, THINGS = .8;
/** So much brighter than the shade of the place is what somebody turns to us. Whoever moves has to stand out from what only stands there: about twice as bright as what is behind them, and with more of their own colour left than the place has (measured side by side: it was half of that). */
const FRONT = { his: [1.2, 1.5], small: [1, 2], large: [1, 1.45], things: [1, 1] } as const, DAY = 132, NIGHT = 107;
/** Only where it is dark: before snow or a bright sky he is seen because he is darker than it. */
const front = (s: Sky, of: keyof typeof FRONT) => { const k = Math.max(0, Math.min(1, (DAY - grey(tone(HUES[s]?.[0] ?? AIR[s][0]))) / (DAY - NIGHT))), [by, most] = FRONT[of]; return by + (most - by) * k; };
const STRIP = 3;
/** So many pixels of dressed figures are kept, the ones not seen for longest go first. */
const KEEP = 30e6;
const num = (c: string) => parseInt(c.slice(1), 16);
/** She who comes for him, as long as she has no drawings of her own: his, under her mother's white shawl. It is over her head and her shoulders, and what it doesn't cover lies in its shade. Who she is, only the water tells. */
const HERS = new Map(([
  ['#171719', '#2b2736'], ['#272528', '#847d88'], ['#39373a', '#b7afb1'], ['#524f50', '#e4dcd2'], ['#270f12', '#5a5463'], ['#370e13', '#8b8590'], ['#4c1215', '#b5adb2'], ['#691b19', '#d9d0cb'], ['#8a1e1f', '#f2eae0'],
  ['#ddd0c2', '#e4dcd2'], ['#ab9d93', '#b7afb1'], ['#867970', '#8f8792'], ['#6b5c52', '#6a6373'], ['#4e3d36', '#453f55'], ['#3b302c', '#353047'], ['#3c2728', '#383148'], ['#2c201b', '#282438'], ['#1d1412', '#1d1a2b'], ['#cfa998', '#a79fae'], ['#9d7668', '#7f7789'], ['#724d43', '#5b5467'],
] as const).map(([a, b]) => [num(a), num(b)])), HAIR = num('#171719'), INK = num('#0a0708'), HOOD = [num('#5a5463'), num('#847d88'), num('#b7afb1')] as const;
/** His hair is all of one dark, and that is where the shawl goes over her head: lighter where there is hair all around, darker towards the edge. The lines between his strands are its folds, and the line around her stays dark. */
const wears = (d: Uint8ClampedArray, wide: number, high: number) => {
  const w = wide >> 1, h = high >> 1, was = new Int32Array(w * h).fill(-1), at = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h ? -1 : was[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * 2 * wide + x * 2) * 4; if (d[i + 3] > 127) was[y * w + x] = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y); let to = HERS.get(c); if (c < 0 || to === undefined && c !== INK) continue;
    if (c === HAIR || c === INK) { const r = c === INK ? 2 : 1; let hair = 0, ink = 0, all = true; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i || j) { const n = at(x + i, y + j); if (n < 0 && i * i + j * j < 3) all = false; if (n === HAIR) hair++; else if (n === INK) ink++; } if (all && c === INK && hair > 6) to = HOOD[0]; else if (all && c === HAIR && hair + ink > 2) to = HOOD[hair + ink > 5 ? 2 : 1]; }
    if (to === undefined) continue;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const o = ((y * 2 + j) * wide + x * 2 + i) * 4; d[o] = to >> 16; d[o + 1] = to >> 8 & 255; d[o + 2] = to & 255; }
  }
};
/** In so many steps the sea runs off somebody whom it gives back: at the last one he has the colours it gives everything that lies in it, at 0 his own. */
export const SOAKED = 6; const DROWNED = [[9, 18, 27], [24, 47, 58], [58, 92, 108], [126, 160, 178]] as const;
const soaks = (d: Uint8ClampedArray, k: number) => { for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const v = Math.min(2.999, (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) / 66), n = Math.floor(v), u = v - n; for (let j = 0; j < 3; j++) d[i + j] += (DROWNED[n][j] + (DROWNED[n + 1][j] - DROWNED[n][j]) * u - d[i + j]) * k * .92; } };
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d')!; };

export class Shine {
  private made = new Map<string, HTMLCanvasElement>(); private area = 0;
  constructor(private sheet: (who: string, f: Frame) => CanvasImageSource, private frame: (who: string, pic: string) => Frame | undefined) {}

  private keep(key: string, c: HTMLCanvasElement) {
    this.area += c.width * c.height; for (const [k, old] of this.made) { if (this.area <= KEEP) break; this.area -= old.width * old.height; this.made.delete(k); }
    this.made.set(key, c); return c;
  }
  private seen(key: string) { const c = this.made.get(key); if (c) { this.made.delete(key); this.made.set(key, c); } return c; }
  private put(g: CanvasRenderingContext2D, who: string, f: Frame, x: number, y: number) { g.drawImage(this.sheet(who, f), f[0], f[1], f[2], f[3], x, y, f[2], f[3]); }
  /** A picture painted over in one colour. */
  over(who: string, pic: string, color: string): HTMLCanvasElement | null {
    const key = who + pic + color, old = this.seen(key); if (old) return old; const f = this.frame(who, pic); if (!f) return null;
    const g = sheet(f[2], f[3]); this.put(g, who, f, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, f[2], f[3]); return this.keep(key, g.canvas);
  }
  /** A picture the way it looks in a place: its light on him, dot by dot (dress.ts). `as`: who it is, with `!` behind him who is grim, or `~` and how badly he is hurt, or `*` behind something large that belongs to whoever plays: it has to be seen as well as he. It is one pixel larger on every side. */
  dressed(as: string, pic: string, place: Sky, lit: readonly Lit[]): HTMLCanvasElement | null {
    const grim = as.endsWith('!'), mine = as.endsWith('*'), [who, hurt] = (grim || mine ? as.slice(0, -1) : as).split('~'), key = as + pic + place + lit.map(l => l.color + l.side + l.a + (l.fills ?? '')).join(), old = this.seen(key); if (old) return old; const f = this.frame(who, pic); if (!f) return null;
    const [, , fw, fh, ax, ay] = f, water = who === 'echo' || who === 'twin', his = who === 'hero' || who === 'blaze' || who === 'heir' || who === 'man', thing = who === 'props', big = thing && large(fw, fh), ox = his || water || thing ? 0 : ax & 1, oy = his || water || thing ? 0 : ay & 1, own = document.createElement('canvas'); own.width = fw; own.height = fh; const g = own.getContext('2d', { willReadFrequently: true })!; this.put(g, who, f, 0, 0);
    const d = g.getImageData(0, 0, fw, fh); if (who === 'man') soaks(d.data, +(hurt ?? 0) / SOAKED); else if (hurt) bleed(d.data, fw, fh, ox, oy, +hurt as Wound); if (who === 'heir' && f.length < 7) wears(d.data, fw, fh); if (!water && !grim && !(place === 'lost' && who === 'pair')) (thing ? dress : stand)(d.data, fw, fh, ox, oy, thing ? fh : ay, big ? settledIn(place) : moodOf(place), lit, { all: thing && !big ? THINGS : 1, rim: thing ? fh > 100 : !his && who !== 'shrike', keen: who === 'shrike', steel: his || who === 'crowned', edge: who === 'crowned', lamps: who === 'child' || thing && FIRES.has(pic), front: front(place, his || mine || who === 'diver' ? 'his' : thing ? 'things' : isSmall(who as Who) ? 'small' : 'large'), wash: his ? .06 : mine ? 0 : thing ? .22 : .08 }); g.putImageData(d, 0, 0);
    const out = sheet(fw + 2, fh + 2); if (grim) { for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) this.put(out, who, f, x, y); out.globalCompositeOperation = 'source-in'; out.fillStyle = '#e23a2c'; out.fillRect(0, 0, fw + 2, fh + 2); out.globalCompositeOperation = 'source-over'; } out.drawImage(own, 1, 1);
    if (grim || water) { out.globalCompositeOperation = 'source-atop'; out.globalAlpha = water ? .84 : .34; out.fillStyle = water ? '#06141f' : '#3a0408'; out.fillRect(0, 0, fw + 2, fh + 2); } // he is made of what he stands on
    return this.keep(key, out.canvas);
  }
  /** Something long that was cut into slices, the way it looks in a place: laid side by side they are one body, and none of them has an edge of its own. Each is found at its number times `wide`, with the line through all of them `up` pixels from the top. */
  long(who: string, pics: readonly string[], place: Sky, lit: readonly Lit[]): { im: HTMLCanvasElement; wide: number; up: number } | null {
    const fs = pics.map(p => this.frame(who, p)); if (!fs.every((f): f is Frame => !!f)) return null; const wide = fs[0][2], up = Math.max(...fs.map(f => f[5])), key = who + pics.length + place + '=', old = this.seen(key); if (old) return { im: old, wide, up };
    const w = wide * fs.length, h = up + Math.max(...fs.map(f => f[3] - f[5])), g = sheet(w, h); fs.forEach((f, n) => this.put(g, who, f, n * wide, up - f[5])); this.lights1(g, w, h, fs[0][4] & 1, up & 1, up, place, lit); return { im: this.keep(key, g.canvas), wide, up };
  }
  /** The head of it, on the slices that follow, each so many pixels behind the one before: it has no edge where the neck goes on. */
  neck(who: string, pic: string, pics: readonly string[], step: number, place: Sky, lit: readonly Lit[]): HTMLCanvasElement | null {
    const key = who + pic + place + '=', old = this.seen(key); if (old) return old; const f = this.frame(who, pic), fs = pics.map(p => this.frame(who, p)); if (!f || !fs.every((q): q is Frame => !!q)) return null;
    const w = f[2] + fs[0][2] * 2, own = sheet(w, f[3]); for (let n = fs.length; n; n--) this.put(own, who, fs[n - 1], f[4] + n * step - fs[n - 1][4], f[5] - fs[n - 1][5]); this.put(own, who, f, 0, 0); this.lights1(own, w, f[3], f[4] & 1, f[5] & 1, f[5], place, lit);
    const g = sheet(f[2], f[3]); this.put(g, who, f, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(own.canvas, 0, 0); return this.keep(key, g.canvas);
  }
  private lights1(g: CanvasRenderingContext2D, w: number, h: number, ox: number, oy: number, foot: number, place: Sky, lit: readonly Lit[]) { const d = g.getImageData(0, 0, w, h); stand(d.data, w, h, ox, oy, foot, moodOf(place), lit, { all: 1, rim: true, front: 1, wash: .22 }); g.putImageData(d, 0, 0); }
  /** What stands right before the eye: no light falls on it, so it is made of the dark of the place, in as many shades as it is drawn in. */
  shade(pic: string, place: Sky): HTMLCanvasElement | null {
    const key = 'front' + pic + place, old = this.seen(key); if (old) return old; const f = this.frame('front', pic); if (!f) return null; const g = sheet(f[2], f[3]), t = tone((HUES[place] ?? AIR[place])[HUES[place] ? 1 : 0] as string), k = grey(t); this.put(g, 'front', f, 0, 0);
    const d = g.getImageData(0, 0, f[2], f[3]), p = d.data; for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 128) { p[i + 3] = 0; continue; } const l = grey([p[i], p[i + 1], p[i + 2]]) / k; for (let j = 0; j < 3; j++) p[i + j] = t[j] * l; p[i + 3] = 255; } g.putImageData(d, 0, 0); return this.keep(key, g.canvas);
  }
  /** How much of each lamp of the place is lit, where they are not all lit. */
  lit: readonly number[] | null = null;
  /** The place knows itself what falls on the one who is painted now. */
  own: readonly Lit[] | null = null;
  /** Lights that hang on something that moves. */
  hung: readonly Lamp[] = [];
  /** The lights on a figure at `x`, given in units on the screen, in quarter steps. `pan` is where the painting starts. */
  lights(place: Sky, x: number, pan: number, time: number, seen: number): Lit[] {
    if (this.own) return this.own as Lit[];
    const all: Lit[] = [...whiteIn(place).over], add = (color: string, side: -1 | 1, a: number) => { a = Math.round(a * seen * 4) / 4; if (a > 0) all.push({ color, side, a }); };
    for (const [i, l] of [...LAMPS[place], ...this.hung].entries()) {
      const d = l.x + pan - x, near = 1 - Math.abs(d) / l.reach; if (near <= 0) continue; const a = (this.lit?.[i] ?? 1) * l.power * Math.min(1, near * 1.6) * (l.fire ? .84 + Math.sin(time / 5 + i * 2) * .12 + Math.sin(time / 2.3 + i) * .08 : 1), right = Math.max(0, Math.min(1, (d + 46) / 92)); // while he passes under it, it moves from one shoulder to the other
      add(l.color, 1, a * right); add(l.color, -1, a * (1 - right));
    }
    return all;
  }
  /** Short glints on water and wet stone. Each one comes, burns and goes in its own time, then shows up somewhere else. */
  glitter(c: CanvasRenderingContext2D, place: Sky, on: Glint['on'], to: (x: number) => number, time: number) {
    const was = c.globalAlpha; c.globalCompositeOperation = 'lighter';
    for (const [z, l] of GLINTS[place].entries()) if (l.on === on) { c.fillStyle = l.color; for (let i = 0; i < l.n; i++) {
      const long = 34 + i * 7 % 40, at = time / long + i * .618, turn = Math.floor(at), k = at - turn, u = grain(turn * 7.31 + i * 3.7, z * 5.1 + i), v = grain(i * 9.13 + z, turn * 5.77 + i * 1.9), x = to(l.at[0] + l.at[2] * Math.max(0, Math.min(1, u * 1.7 - .35)));
      if (x < -8 || x > 648) continue; const wide = (3 + (i * 5 + turn) % 7) / FINE; c.globalAlpha = was * Math.sin(k * Math.PI) * .8; patch(c, x - wide / 2, l.at[1] + l.at[3] * v, wide, 1);
    } }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = was;
  }
  /** Only the line around somebody, nothing of himself. */
  ring(who: string, pic: string, color: string): HTMLCanvasElement | null {
    const key = who + pic + color + 'o', old = this.seen(key); if (old) return old; const f = this.frame(who, pic), over = this.over(who, pic, color); if (!f || !over) return null; const g = sheet(f[2] + 2, f[3] + 2);
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(over, x, y); g.globalCompositeOperation = 'destination-out'; this.put(g, who, f, 1, 1); return this.keep(key, g.canvas);
  }
  /** A picture with a bright line around it: something that has a light of its own. */
  private lined(who: string, pic: string, color: string): HTMLCanvasElement | null {
    const key = who + pic + color + '|', old = this.seen(key); if (old) return old; const f = this.frame(who, pic), over = this.over(who, pic, color); if (!f || !over) return null; const g = sheet(f[2] + 2, f[3] + 2);
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(over, x, y); this.put(g, who, f, 1, 1); return this.keep(key, g.canvas);
  }
  /** The figure in the wet ground under its feet: strips that waver a little more the further down they lie, and fade. `clear`: how much of it one sees, `fades`: how much of that is lost at the far end, `rim`: the light it stands in. It has the colours of the place, as he has them. */
  mirror(c: CanvasRenderingContext2D, place: Sky, who: string, pic: string, x: number, ground: number, up: number, flip: boolean, time: number, most = 15, clear: number = WET[place], fades = 1, rim = '') {
    const o = this.frame(who, pic); if (!o) return; const own = rim ? this.lined(who, pic, rim) : this.dressed(who, pic, place, []), f: Frame = own ? [0, 0, o[2] + 2, o[3] + 2, o[4] + 1, o[5] + 1] : o, im = own ?? this.sheet(who, o), high = Math.min(f[3], f[5]), n = Math.min(most, Math.ceil(high / FINE / STRIP)), h = STRIP * FINE, was = c.globalAlpha, wet = clear * Math.max(0, 1 - up / 70);
    if (wet <= .01) return; c.save(); c.translate(x, ground + up + 1); if (flip) c.scale(-1, 1);
    for (let i = 0; i < n; i++) {
      const sy = f[1] + (who === 'child' ? high : f[5]) - (i + 1) * h, cut = Math.max(0, f[1] - sy); if (cut >= h) break;
      c.globalAlpha = was * wet * (1 - fades * i / n); c.save(); c.translate(Math.round(Math.sin(time / 13 + i * 1.7) * (.3 + i * .09) * FINE) / FINE, i * STRIP); c.scale(1, -1); c.drawImage(im, f[0], sy + cut, f[2], h - cut, -f[4] / FINE, -STRIP, f[2] / FINE, STRIP - cut / FINE); c.restore();
    }
    c.restore(); c.globalAlpha = was;
  }
}
