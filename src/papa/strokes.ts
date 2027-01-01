// The light of his blows, and the dust under his feet. It is drawn apart from him, on a sheet of its own: while he strikes it belongs to his blade,
// and from the moment he does something else it hangs in the air where it was and falls to pieces by itself, drawing by drawing.
import { cels } from './cels';
import type { Wet } from './flare';
import { flies } from './flash';
import type { Land } from './land';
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
  light('C12-20 E1-28'), light('C32-45 L1-9'), light('C51-58 C66-82'), light('Xp1-15 Xu1-9'), light('Yb1-9 Xv1-26', 'Yb8'), light('H19-47 G7-60', 'G9', { own: [44, 15] }), light('D31-34 D54-65 D71-90', 'D71'),
  light('A4-25 P11-13 Pl1-12', 'P11'), light('P17-20 P38-49', 'P49'), light('Xk2-6 Yl1-24'), light('A35-37 A41-82'), light('Yd1-5 Yt1-14'), light('U42-51'), // down in front of him in one arc, which hangs there while he is already falling; then the wake at his point
  light('Sa16-26'), light('Sa27-36'), light('Sa47-50'), light('Sa66-96', 'Sa67'), light('Sb22-33'), light('Sb55-86', 'Sb56'), // the short blade
  light('Xa5-9 Xl1-16'), light('Xi1-16 Xt1-14', 'Xi13'), light('Xj1-16'), light('Xw7-14 Xm1-14'), light('Xc5-13 Xn1-20'), light('Xd2-10 Xo1-18'), // in the air (slash.ts), and up out of the ground
  light('Za3-12 Zg1-14', 'Za7'), light('Zb2-14 Zh1-14', 'Zb6'), light('Zc2-14 Zi1-12', 'Zc6'), light('Va2-16 Wa1-14', 'Va7'), light('Vb3-19 Wb1-12', 'Vb12'), light('Vc3-15 Wc1-12', 'Vc11'), light('Vd5-14 Wd1-12', 'Vd9'), light('Ve3-14 We1-8', 'Ve12'), light('Vf3-14 Wf1-10', 'Vf12'), // in the air, with the anchor and the two short ones
  light('Aa23-29 Af1-16'), light('Aa30-46 Ag1-18'), light('Aa47-60'), light('Aa61-90'), light('Ah1-2 Ai1-14'), light('Ab53-82'), // and the anchor
  light('Zp11-13'), // along the blade, under water
  light('Rc11-22 Rl23-25 Rl27-54/3 Rl57-72/3', 'Rc22'), // the great arc at the end of his run
  light('B13-33/2', '', { rises: 'B13' }), light('B13-33/2', '', { rises: 'Bu13' }), light('K34-97/3', '', { rises: 'K33' }), light('K34-97/3', '', { rises: 'Ku35' }),
];
/** Some films begin with the end of the blow before: there every blow has a light of its own that falls to pieces by itself (Af, Ag, Ai). */
/** The four colours in which dust and stone are drawn, light to dark. They are seen in those of the ground he stands on. */
export const EARTH = ['#ddd0c2', '#ab9d93', '#867970', '#6b5c52'];
export type Ground = 'stone' | 'soot' | 'sea';
/** The six tones of his light while his blade burns, those it has without the fire, those the light of his doubles has, who are made of water, what is left of it where he comes out of a flash, and those of her light, when she has his sword. */
export const FLAME = ['#fff0e6', '#f8b0a0', '#ec6252', '#c6262a', '#76101a', '#540b15'], ASH = ['#ffffff', '#e6e3e0', '#bdb8b6', '#8b8689', '#57535c', '#38353f'] as const, WATER = ['#eafcf6', '#9fe3dc', '#4fb0b6', '#24798c', '#134a60', '#0b3040'] as const, COLD = ['#ffffff', '#c4f7ff', '#6be6f7', '#3fa6ea', '#4a62d8', '#26356f'] as const, SILK = ['#ffffff', '#f6ede2', '#e2d2cd', '#b7a4b0', '#776f8c', '#474263'] as const;
/** Every drawing of light there is. */
export const LIT: readonly string[] = [...new Set([...LIGHTS.flatMap(s => s.l), ...cels('Gb1-35 Gg1-7 Kl34-97/3')])];
/** Only the blade that stands in the ground burns, on and on: the first thirty-two go round, and then come those in which he pulls it out again. */
const BURNS = light('Gb1-35'), OUT = ['C45', 'L2', 'L3'];
/** And the red heat in it while he leans on it after his great blow: four, and three in which it goes out. */
const GLOWS = light('Gg1-7'), COOLS = ['G56', 'G58', 'G60'];
/** What comes up on both sides when he lands. */
const LANDS = light('Kl34-97/3', '', { rises: '-' }), PUFF = LIGHTS[LIGHTS.length - 1], AT = new Map(LIGHTS.filter(s => !s.rises).flatMap(s => s.l.map((pic, i) => [pic, [s, i]] as const))), DUST = new Map(LIGHTS.flatMap(s => s.rises ? [[s.rises, s] as const] : []));

/** Whether there is light around him in this drawing. */
export const shines = (pic: string): boolean => AT.has(pic);
/** A light in the world: which one, which drawing of it, and where he stood. */
export interface Glow { of: Light; i: number; x: number; y: number; z: number; face: 1 | -1; t: number; flash?: boolean }

/** So far from where he struck he is somewhere else, and nothing of it hangs in the air for long. */
const LEFT = 26, TOP = 262;
/** And so far behind him rolls the dust. */
const FAR = 88;
/** With two short blades nothing shines but the way they came down: no long steel stands in his hand before it, or lies there after it. */
const SHORT = /^G(9|1\d|2[0-4])$/;
export class Strokes {
  /** What has been let go. */
  loose: Glow[] = [];
  /** What still belongs to his blade. */
  own: Glow | null = null;
  private seen = '';
  /** Where the ground is wet. No dust rises there (flare.ts); from wet stone his boots push the water to the side: `splash`. */
  wet: ((x: number, y: number) => Wet | null) | null = null; splash: ((x: number, z: number, face: 1 | -1) => void) | null = null;
  /** Dust that flies up beside him, as from under a boot, to the one side or the other. */
  puff(x: number, z: number, face: 1 | -1, late = 0, land?: Land | null, lands = false) { const wet = this.wet?.(x, TOP + z); if (wet === 'film') this.splash?.(x, z, face); else if (!wet) this.rolls({ of: lands ? LANDS : PUFF, i: 0, x, y: 0, z, face, t: -late }, land); }
  /** It rolls away behind him, as far as there is ground. */
  private rolls(g: Glow, land?: Land | null) { const x = land ? land.rolls(g.x, -g.z, -g.face as 1 | -1, FAR) : g.x; if (x !== null) this.loose.push({ ...g, x }); }
  fresh() { this.loose = []; this.own = null; this.seen = ''; }
  /** What has been let go falls apart by itself, and three times as fast once he is no longer near it. */
  falls(h?: Actor) { for (const g of this.loose) if (!g.of.rises) g.i += h && Math.abs(h.x - g.x) > LEFT ? 3 : 1; else if (++g.t > 0 && g.t % 2 === 0) g.i++; this.loose = this.loose.filter(g => g.i < g.of.l.length); }
  /** Whoever struck it isn't there any more. */
  outlives(): boolean { if (this.own) this.loose.push(this.own); this.own = null; this.falls(); return this.loose.length > 0; }
  /** One tick. `shown`: the drawing in which he is to be seen just now. While a blow holds him the light stands still as well. Drawn back again, the way it came, the blade gives none. */
  tick(w: World, h: Actor, shown: string, move: Move) {
    const s = w.now(h), short = w.arm === 'shard' && h.move === 'slam', own = this.own, here = { x: h.x, y: h.y, z: h.z, face: h.face, t: 0, flash: flies(h) }; if (s.gone) shown = '';
    if (h.move === 'quake') for (const g of this.loose) if (g.of.l[0] === 'Ah1') g.i += 2; // what the anchor has drawn over his head is gone as soon as it is down
    if (short && !SHORT.test(shown)) this.loose = this.loose.filter(g => { const at = +(/^G(\d+)$/.exec(g.of.l[g.i])?.[1] ?? 0); if (at) g.i++; return at < 38; });
    if (!h.freeze || w.mount?.on) this.falls(h); // up on somebody nothing of the way there hangs in the air
    const old = AT.get(shown), lit = old && (move.steps.some(q => q.pic === shown) || own?.of === old[0] && old[1] >= own.i) ? old : undefined, hot = /^G\d/.test(shown), only = s.light === 'blade' || (own?.of === BURNS || own?.of === GLOWS) && !!lit?.[0].own, late = (hot ? COOLS : OUT).indexOf(shown), at = s.light === 'none' || short && !SHORT.test(shown) ? undefined : !only ? lit : hot ? [GLOWS, late < 0 ? (w.tick >> 2) % 4 : late + 4] as const : [BURNS, late < 0 ? Math.floor(w.tick / 3) % 32 : late + 32] as const;
    if (own && (!at || at[0] !== own.of || !only && at[1] < own.i && !move.steps.some(q => q.pic === own.of.l[own.i]))) { this.own = null; if (own.of !== BURNS && own.of !== GLOWS && own.i + 1 < own.of.l.length && own.i >= own.of.alone) this.loose.push({ ...own, i: own.i + 1 }); }
    if (at) this.own = { of: at[0], i: at[1], ...here };
    const dust = shown !== this.seen && DUST.get(shown), wet = dust && this.wet?.(h.x, TOP + h.z); if (dust && !wet) this.rolls({ of: dust, i: 0, ...here }, w.land); else if (wet === 'film') this.splash?.(h.x, h.z, -h.face as 1 | -1); this.seen = shown;
  }
}
