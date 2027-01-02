// What is left of somebody he has given away: nothing at all, in the shape she had, with a cold edge, and something that sinks in it.
// It stands by the water (stones.ts) and in his own door (doorway.ts), and there not even that stays.
import { FINE, grain } from './ink';
import type { Who } from './moves';
import type { View } from './view';

/** Nothing, its edge, and what sinks in it. */
export const VOID = ['#090b12', '#34505c', '#1b2a36', '#2c4452'] as const;
/** It crumbles in dots of two by two, those further up first, in so many steps. */
const STEPS = 22;

export class Hole {
  private sheet: HTMLCanvasElement | null = null; private drawn = '';
  constructor(private v: View, private who: Who, private pic: string) {}
  /** With her feet at x, y on the screen, and how much of it has crumbled, 0 to 1. */
  draw(x: number, y: number, face: 1 | -1, gone = 0) {
    const v = this.v, f = v.frames[this.who][this.pic], k = Math.floor(v.time / 5), e = Math.round(gone * STEPS); if (!f || e >= STEPS) return; if (this.drawn !== k + '.' + e) { this.drawn = k + '.' + e; this.make(f, k, e / STEPS); }
    const c = v.g, half = (n: number) => Math.round(n * FINE) / FINE; c.save(); c.translate(half(x), half(y)); if (face > 0) c.scale(-1, 1); c.drawImage(this.sheet!, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, this.sheet!.width / FINE, this.sheet!.height / FINE); c.restore();
  }
  private make(f: readonly number[], k: number, gone: number) {
    const v = this.v, c = this.sheet ??= document.createElement('canvas'); c.width = f[2] + 2; c.height = f[3] + 2; const g = c.getContext('2d')!, rim = v.shine.over(this.who, this.pic, VOID[1]), dark = v.shine.over(this.who, this.pic, VOID[0]); if (!rim || !dark) return;
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(rim, x, y); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) g.fillRect(Math.floor(grain(i, 3) * c.width), Math.floor(grain(i, 8 + Math.floor(k / 3)) * c.height), 2, 1); g.globalCompositeOperation = 'source-over'; g.drawImage(dark, 1, 1);
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 26; i++) { const y = (grain(i, 5) * c.height + k * (.35 + grain(i, 9) * .5)) % c.height; g.fillStyle = VOID[i % 3 ? 2 : 3]; g.fillRect(Math.floor(grain(i, 2) * c.width), Math.floor(y), i % 4 ? 1 : 2, 1); } g.globalCompositeOperation = 'source-over';
    if (gone > 0) for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (grain(x * 1.7 + 3, y * 1.3 + 9) * .6 + y / c.height * .4 < gone) g.clearRect(x, y, 2, 2);
  }
}
