// Its lantern: where it burns in every drawing there is of the beast, and how it fills with blood before the beast strikes. Up to the brim there is just time enough to get away.
// Once taken out of boards.ts, because the thing now hunts in two places (awash.ts).
import { PEAK } from './gleam';
import { cast } from './glow';
import { TONES } from './ink';
import type { Skin } from './skins';
import type { View } from './view';
import { AHEAD, threat } from './warn';
import type { Actor, World } from './world';

/** So many bright dots are a lantern that burns; with fewer it is just going out. They are no farther from its middle than this. */
const BURNS = 90, PANE = 13, bright = (p: number) => p >>> 24 > 127 && (p & 255) > 180 && (p & 255) - (p >> 16 & 255) > 100;

export class Lantern {
  constructor(private readonly v: View) {}
  private readonly burns = new Map<string, readonly [number, number] | null>();
  /** Where its lantern burns in the drawing that is to be seen: so far in front of it and so high. Nothing where it is under water, or has gone out. */
  at(a: Actor, w: World): readonly [number, number] | null {
    const pic = this.v.shows(a, w), old = this.burns.get(pic); if (old !== undefined) return old; const s = this.v.skins.get(a.who, pic); if (!s) return null; let n = 0, x = 0, y = 0;
    for (let i = 0; i < s.px.length; i++) if (bright(s.px[i])) { n++; x += i % s.w; y += Math.floor(i / s.w); }
    const g = n < BURNS ? null : [Math.round(x / n) - s.ax, s.ay - Math.round(y / n)] as const; this.burns.set(pic, g); return g;
  }
  /** How full of blood its lantern is, from 0 to 1: it rises in there before the fish strikes, and it is up to the brim when there is just time enough to get away. */
  private brims(a: Actor, w: World) { const n = w.turned || w.scene || w.great || w.hero.hp <= 0 ? null : threat(a, w); return n ? Math.min(1, (AHEAD - n.wait) / (AHEAD - PEAK)) : 0; }
  private readonly panes = new Map<string, readonly (readonly [number, number])[]>();
  /** The dots of its glass in the drawing that is to be seen, from the middle of the light: whatever is not the dark iron between two bright dots of a row. */
  private pane(pic: string, s: Skin, g: readonly [number, number]) {
    const old = this.panes.get(pic); if (old) return old; const all: [number, number][] = [], c = s.ax + g[0], r = s.ay - g[1], at = (x: number, y: number) => x < 0 || x >= s.w || y < 0 || y >= s.h ? 0 : s.px[y * s.w + x], lit = (x: number, y: number) => bright(at(x, y));
    for (let y = -PANE; y <= PANE; y++) for (let x = -PANE; x <= PANE; x++) { const p = at(c + x, r + y); if (lit(c + x, r + y) || p >>> 24 > 127 && (p & 255) > 100 && [1, 2, 3, 4, 5].some(n => lit(c + x - n, r + y)) && [1, 2, 3, 4, 5].some(n => lit(c + x + n, r + y))) all.push([x, y]); }
    this.panes.set(pic, all); return all;
  }
  /** Fills it so far: a lighter brim that washes to and fro, and the flame still glows through. */
  private fills(a: Actor, w: World, g: readonly [number, number], full: number, x: number, y: number) {
    const v = this.v, pic = v.shows(a, w), s = v.skins.get(a.who, pic); if (!s) return; const i = v.ink, all = this.pane(pic, s, g), flip = v.flipped(a.who, a.face) ? -1 : 1, low = Math.max(...all.map(d => d[1])) + 1, line = low - full * (low - Math.min(...all.map(d => d[1])) + 1), [, brim, red, deep, dark] = TONES.blood;
    for (const [dx, dy] of all) { const d = dy - line - Math.sin(v.time / 5 + dx * .5) * .9, far = Math.hypot(dx, dy * .8); if (d >= 0) i.dot(Math.round(x) + flip * (g[0] + dx) - (flip < 0 ? 1 : 0), Math.round(y) - g[1] + dy, i.color(d < 1.2 || far < 2.6 ? brim : far < 6 ? red : far < 11 ? deep : dark)); } i.flush(v.g);
  }
  /** The flame behind its glass, for places whose own light would leave it dull. */
  private glows(a: Actor, w: World, g: readonly [number, number], x: number, y: number) {
    const v = this.v, pic = v.shows(a, w), s = v.skins.get(a.who, pic); if (!s) return; const i = v.ink, flip = v.flipped(a.who, a.face) ? -1 : 1, t = v.time;
    for (const [dx, dy] of this.pane(pic, s, g)) { const d = Math.hypot(dx * 1.25, (dy + 1) * .8) + Math.sin(t / 5 + dy * .7) * .8; i.dot(Math.round(x) + flip * (g[0] + dx) - (flip < 0 ? 1 : 0), Math.round(y) - g[1] + dy, i.color(d < 3 ? '#fff4d0' : d < 6 ? '#ffd07a' : d < 9.5 ? '#e8943a' : '#9a5420')); } i.flush(v.g);
  }
  /** Its light, and the blood in it, for a beast that is drawn at this point of the picture. `dark`: how dark it is around. `weak`: his chain has had it. `mist`: what its light does to the fog, where there is any. */
  shines(w: World, a: Actor, x: number, y: number, dark: number, weak = 1, mist?: (x: number, y: number, k: number) => void) {
    const v = this.v, g = this.at(a, w); if (!g || a.hp <= 0) return; const full = this.brims(a, w), lit = (.8 + Math.sin(v.time / 8) * .06) * (1 - full * .6) * weak; if (dark > .3) v.warmth(x + a.face * g[0], y - g[1] + 12, 118, lit * .5); if (mist) { mist(x + a.face * g[0], y - g[1], lit); v.warmth(x + a.face * g[0], y - g[1], 15, lit); } else { v.warmth(x + a.face * g[0], y - g[1], a.move === 'lure' ? 62 : 46, lit); v.warmth(x + a.face * g[0], y - g[1], 20, lit); } if (mist && weak > .9) this.glows(a, w, g, x, y); if (full > 0) { cast(v.g, 'blood', x + a.face * g[0], y - g[1], 62, 62, full * .85); this.fills(a, w, g, full, x, y); }
  }
}
