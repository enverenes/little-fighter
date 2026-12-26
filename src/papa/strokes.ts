// The light of his blows, and the dust under his feet. It is drawn apart from him, on a sheet of its own: while he strikes it belongs to his blade,
// and from the moment he does something else it hangs in the air where it was and falls to pieces by itself, drawing by drawing.
import { cels } from './cels';
import type { Move } from './moves';
import type { Actor, World } from './world';

/** One light after the other, as the film shows it. */
interface Light {
  readonly l: readonly string[];
  /** From this drawing on it lives without him. Before that it is only the glow of the blade in his hand, and goes out with it. */
  readonly alone: number;
  /** What lies closer to him than the first and lower than the second, in units, is his burning blade: it goes with him. */
  readonly own?: readonly [front: number, up: number];
  /** It is dust. It rises when he is seen like this, stays there, and he stands in front of it. */
  readonly rises?: string;
}
const light = (list: string, alone = '', more: Partial<Light> = {}): Light => { const l = cels(list); return { l, alone: alone ? l.indexOf(alone) : 0, ...more }; };
export const LIGHTS: readonly Light[] = [
  light('C12-20 E1-28'), light('C32-45 L1-9'), light('C51-88'), light('H19-47 G7-60', 'G9', { own: [44, 15] }), light('D31-34 D54-65 D71-90', 'D71'),
  light('A4-25', 'A22'), light('P13-20 P38-49', 'P49'), light('A35-37 A41-82'), light('U42-51'), light('B13-33/2', '', { rises: 'B13' }), light('K34-97/3', '', { rises: 'K33' }),
];
/** The four colours in which dust and stone are drawn, light to dark, and what becomes of them: they have the colour of the ground he stands on. */
export const EARTH = ['#ddd0c2', '#ab9d93', '#867970', '#6b5c52'], GROUND = { stone: ['#a0959a', '#746a72', '#50494f', '#352f3a'], soot: ['#77706e', '#575053', '#3d373c', '#2a252b'], sea: ['#cfeee2', '#8cc4b6', '#4a8688', '#23505c'] } as const;
export type Ground = keyof typeof GROUND;
/** Every drawing of light there is. */
export const LIT: readonly string[] = [...new Set(LIGHTS.flatMap(s => s.l))];
const PUFF = LIGHTS[LIGHTS.length - 1], AT = new Map(LIGHTS.filter(s => !s.rises).flatMap(s => s.l.map((pic, i) => [pic, [s, i]] as const))), DUST = new Map(LIGHTS.flatMap(s => s.rises ? [[s.rises, s] as const] : []));

/** Whether there is light around him in this drawing. */
export const shines = (pic: string): boolean => AT.has(pic);
/** A light in the world: which one, which drawing of it, and where he stood. */
export interface Glow { of: Light; i: number; x: number; y: number; z: number; face: 1 | -1; t: number }

export class Strokes {
  /** What has been let go. */
  loose: Glow[] = [];
  /** What still belongs to his blade. */
  own: Glow | null = null;
  private seen = '';
  /** Dust that flies up beside him, as from under a boot, to the one side or the other. */
  puff(x: number, z: number, face: 1 | -1, late = 0) { this.loose.push({ of: PUFF, i: 0, x, y: 0, z, face, t: -late }); }
  fresh() { this.loose = []; this.own = null; this.seen = ''; }
  /** One tick. `shown`: the drawing in which he is to be seen just now. While a blow holds him the light stands still as well. */
  tick(w: World, h: Actor, shown: string, move: Move) {
    if (w.now(h).gone) shown = ''; const here = { x: h.x, y: h.y, z: h.z, face: h.face, t: 0 };
    if (!h.freeze) { for (const g of this.loose) if (!g.of.rises || ++g.t > 0 && g.t % 2 === 0) g.i++; this.loose = this.loose.filter(g => g.i < g.of.l.length); }
    const at = AT.get(shown), own = this.own;
    if (own && (!at || at[0] !== own.of || at[1] < own.i && !move.steps.some(s => s.pic === own.of.l[own.i]))) { this.own = null; if (own.i + 1 < own.of.l.length && own.i >= own.of.alone) this.loose.push({ ...own, i: own.i + 1 }); }
    if (at) this.own = { of: at[0], i: at[1], ...here };
    const dust = shown !== this.seen && DUST.get(shown); if (dust) this.loose.push({ of: dust, i: 0, ...here }); this.seen = shown;
  }
}
