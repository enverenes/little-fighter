// What a place does to the figures in it: every place has its own lights, and they catch the edge of whoever comes near them.
// The wet ground shows everybody a second time, upside down.
import { each, NAMES, STRETCHES } from './stretches';
import { FINE, grain } from './ink';
import { bleed, type Wound } from './wound';
import type { Frame } from './view';
import type { Place } from './world';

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
  reeds: [{ x: 500, color: '#e6e07a', reach: 2000, power: .62 }], hide: [{ x: 440, color: '#ffc46a', reach: 2000, power: .6 }], hers: [], cove: [{ x: 540, color: '#ffb45e', reach: 2000, power: .72 }],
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
export const AIR: Record<Sky, readonly [color: string, thick: number]> = { late: ['#12283a', .14], reeds: ['#26382e', .13], home: ['#7a3a1e', .1], dusk: ['#1e2036', .3], lost: ['#33393b', .56], hide: ['#7a4a1e', .08], cove: ['#7a3420', .12], hers: ['#101a2c', .1], village: ['#5c1a2a', .2], wreck: ['#15263c', .1], church: ['#0f3340', .14], cells: ['#142436', .12], sunk: ['#0b2a2e', .26], rise: ['#04161c', .1], den: ['#142436', .12], raft: ['#101c34', .14], shells: ['#2a1c2c', .13], lift: ['#241410', .15], wheel: ['#2a1614', .14], foundry: ['#34140c', .16], mill: ['#32120c', .16], crucible: ['#30160c', .15], night: ['#3a120c', .14], flooded: ['#10222e', .16], bridge: ['#1a1434', .15], pier: ['#1a132a', .14], sea: ['#14284c', .2], deep: ['#241a3c', .17], ...each(p => p.air) };
/** What comes from behind everybody who fights in a place: a thin line around him, and a little of it in his darkest parts. Its colour and how strong it is, on him; on everybody else there is less of it. Where fires burn it only lies on top of him, because his sides belong to the fires, and where the ground glows it comes from below as well. */
const BACK: Partial<Record<Sky, readonly [color: string, a: number, from?: 'top' | 'ground']>> = { late: ['#b9dcd6', .4], reeds: ['#b4d6c4', .5], village: ['#ffa27c', .5], wreck: ['#b4c4e7', .6], church: ['#bbe3da', .5], cells: ['#a0b4d0', .7], den: ['#a0b4d0', .6], raft: ['#b0bddd', .7], shells: ['#ffe2d2', .5], lift: ['#d2b49c', .6], wheel: ['#ffb27c', .5, 'top'], foundry: ['#ffb27c', .7, 'top'], mill: ['#ffa468', .7, 'top'], crucible: ['#ffb45c', .85, 'ground'], flooded: ['#b4d8ff', .5], bridge: ['#c7bde6', .75], pier: ['#cdc2e8', .7], sea: ['#ffdca8', .5], deep: ['#ffc0a4', .5] }, LIFT = .11;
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
  hers: [],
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
/** How much of a figure the wet ground gives back. */
const WET: Record<Sky, number> = { late: .22, dusk: .16, lost: .1, reeds: .2, home: .13, hide: .16, cove: .08, hers: .16, village: .2, wreck: .15, church: .34, cells: .25, sunk: 0, rise: 0, den: .25, raft: .1, shells: .24, lift: .16, wheel: .28, foundry: .16, mill: .18, crucible: .2, night: .3, flooded: .42, bridge: .36, pier: .38, sea: .52, deep: .5, ...each(p => p.wet ?? .1) };
/** The lit edge in layers: how many pixels wide and how strong. */
const EDGE: readonly (readonly [number, number])[] = [[4, .2], [2, .62]];
const STRIP = 3;
/** So many pixels of dressed figures are kept, the ones not seen for longest go first. */
const KEEP = 30e6;
/** One light on a figure: its colour, the side of the screen it comes from (1 right, -1 left) and how strong it is, 0 to 1. */
export interface Lit { color: string; side: -1 | 1; a: number }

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
  private hurt(who: string, f: Frame, how: Wound) {
    const c = document.createElement('canvas'), [, , w, h, x, y] = f; c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; this.put(g, who, f, 0, 0); const d = g.getImageData(0, 0, w, h); bleed(d.data, w, h, x & 1, y & 1, how); g.putImageData(d, 0, 0); return c;
  }
  /** A picture the way it looks in a place: a dark line around it, the colour of the air on it and the lights on its edges. `as`: who it is, with `!` behind him who is grim, or `~` and how badly he is hurt. It is one pixel larger on every side. */
  dressed(as: string, pic: string, place: Sky, lit: readonly Lit[], back = 0): HTMLCanvasElement | null {
    const grim = as.endsWith('!'), [who, hurt] = (grim ? as.slice(0, -1) : as).split('~'), key = as + pic + place + lit.map(l => l.color + l.side + l.a).join() + back, old = this.seen(key); if (old) return old; const f = this.frame(who, pic); if (!f) return null;
    const [w, h] = [f[2] + 2, f[3] + 2], line = sheet(w, h), out = sheet(w, h), [air, thick] = AIR[place]; for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) this.put(line, who, f, x, y);
    const water = who === 'echo' || who === 'twin'; line.globalCompositeOperation = 'source-in'; line.fillStyle = grim ? '#e23a2c' : water ? '#2f7f96' : '#05060b'; line.fillRect(0, 0, w, h); out.globalAlpha = grim ? 1 : 0; out.drawImage(line.canvas, 0, 0); out.globalAlpha = 1; if (hurt) out.drawImage(this.hurt(who, f, +hurt as Wound), 1, 1); else this.put(out, who, f, 1, 1);
    out.globalCompositeOperation = 'source-atop'; out.globalAlpha = water ? .84 : grim ? .34 : thick * (who === 'hero' || who === 'blaze' || who === 'diver' ? .5 : place === 'lost' && who === 'pair' ? 0 : 1); out.fillStyle = water ? '#06141f' : grim ? '#3a0408' : air; // he is made of what he stands on
    out.fillRect(0, 0, w, h); out.globalCompositeOperation = 'source-over'; const [glow, k, from] = BACK[place] ?? ['', 0], behind = 0 * k * back;
    if (behind > 0) {
      const all = sheet(w, h); this.put(all, who, f, 1, 1); all.globalCompositeOperation = 'source-in'; all.fillStyle = glow; all.fillRect(0, 0, w, h); out.globalCompositeOperation = 'lighter'; out.globalAlpha = LIFT * behind; out.drawImage(all.canvas, 0, 0); out.globalCompositeOperation = 'source-over'; out.globalAlpha = behind;
      for (const [x, y] of from ? from === 'top' ? [[1, 2]] : [[1, 2], [1, 0]] : [[0, 1], [2, 1], [1, 2]]) { const g = sheet(w, h); g.drawImage(all.canvas, 0, 0); g.globalCompositeOperation = 'destination-out'; this.put(g, who, f, x, y); out.drawImage(g.canvas, 0, 0); } // whatever has nothing beside it or above it
    }
    for (const l of lit) for (const [wide, a] of EDGE) { // bright on the very edge, weaker further in
      const g = sheet(w, h); this.put(g, who, f, 1, 1); g.globalCompositeOperation = 'destination-out'; this.put(g, who, f, 1 - l.side * wide, 1 + (wide > 2 ? 2 : 2)); g.globalCompositeOperation = 'source-in'; g.fillStyle = l.color; g.fillRect(0, 0, w, h); out.globalAlpha = l.a * a; out.drawImage(g.canvas, 0, 0);
    }
    return this.keep(key, out.canvas);
  }
  /** How much of each lamp of the place is lit, where they are not all lit. */
  lit: readonly number[] | null = null;
  /** Lights that hang on something that moves. */
  hung: readonly Lamp[] = [];
  /** The lights on a figure at `x`, given in units on the screen, in quarter steps. `pan` is where the painting starts. */
  lights(place: Sky, x: number, pan: number, time: number, seen: number): Lit[] {
    const all: Lit[] = [], add = (color: string, side: -1 | 1, a: number) => { a = Math.round(a * seen * 4) / 4; if (a > 0) all.push({ color, side, a }); };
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
      if (x < -8 || x > 648) continue; const wide = (3 + (i * 5 + turn) % 7) / FINE; c.globalAlpha = was * Math.sin(k * Math.PI) * .8; c.fillRect(Math.round((x - wide / 2) * FINE) / FINE, Math.round((l.at[1] + l.at[3] * v) * FINE) / FINE, wide, 1 / FINE);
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
  /** The figure in the wet ground under its feet: strips that waver a little more the further down they lie, and fade. `clear`: how much of it one sees, `fades`: how much of that is lost at the far end, `rim`: the light it stands in. */
  mirror(c: CanvasRenderingContext2D, place: Sky, who: string, pic: string, x: number, ground: number, up: number, flip: boolean, time: number, most = 15, clear: number = WET[place], fades = 1, rim = '') {
    const o = this.frame(who, pic); if (!o) return; const own = rim ? this.lined(who, pic, rim) : null, f: Frame = own ? [0, 0, o[2] + 2, o[3] + 2, o[4] + 1, o[5] + 1] : o, im = own ?? this.sheet(who, o), high = Math.min(f[3], f[5]), n = Math.min(most, Math.ceil(high / FINE / STRIP)), h = STRIP * FINE, was = c.globalAlpha, wet = clear * Math.max(0, 1 - up / 70);
    if (wet <= .01) return; c.save(); c.translate(x, ground + up + 1); if (flip) c.scale(-1, 1);
    for (let i = 0; i < n; i++) {
      const sy = f[1] + (who === 'child' ? high : f[5]) - (i + 1) * h, cut = Math.max(0, f[1] - sy); if (cut >= h) break;
      c.globalAlpha = was * wet * (1 - fades * i / n); c.save(); c.translate(Math.round(Math.sin(time / 13 + i * 1.7) * (.3 + i * .09) * FINE) / FINE, i * STRIP); c.scale(1, -1); c.drawImage(im, f[0], sy + cut, f[2], h - cut, -f[4] / FINE, -STRIP, f[2] / FINE, STRIP - cut / FINE); c.restore();
    }
    c.restore(); c.globalAlpha = was;
  }
}
