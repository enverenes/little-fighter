// His blade answers somebody's iron: a light runs up it from its point to his hand, and the wet ground trembles under it. Everything in whole dots, and what gets weaker loses dots.
import type { Ink } from './ink';

/** The blade as he holds it while he stands there with it lowered (`lower`), in units from his feet. */
const POINT = { x: 25, y: 1 }, HAND = { x: -8, y: 21 };
/** How long the light needs for it, how far the rings go, and in how many ticks. */
const RUNS = 26, LONG = 7, WIDE = 34, TREMBLES = 58, APART = 11;
const half = (v: number) => Math.round(v * 2) / 2, torn = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

export class Hum {
  private all: { x: number; foot: number; face: number; n: number; age: number }[] = [];
  /** `n`: how many rings it sends out. */
  answers(x: number, foot: number, face: number, n: number) { this.all.push({ x, foot, face, n, age: 0 }); }
  fresh() { this.all = []; }
  tick() { this.all = this.all.filter(a => ++a.age < TREMBLES + a.n * APART); }
  over(i: Ink, cam: number) {
    const tones = ['#c8f0ff', '#86c4de', '#4f86a4', '#33586f'].map(c => i.color(c)), white = i.color('#ffffff'), [pale, blue] = tones;
    for (const a of this.all) {
      const at = (k: number): [number, number] => [half(a.x - cam + a.face * (POINT.x + (HAND.x - POINT.x) * k)), half(a.foot - POINT.y - (HAND.y - POINT.y) * k)], lit = a.age / RUNS * (1 + LONG / 34);
      for (let d = 0; d < LONG; d++) { const k = lit - d / 34; if (k < 0 || k > 1) continue; const [x, y] = at(k); i.dot(x, y, d < 2 ? white : d < 5 ? pale : blue); if (d < 3) i.dot(x, y - 1, d ? blue : pale); }
      const [px, py] = at(0);
      for (let q = 0; q < a.n; q++) {
        const t = a.age - 3 - q * APART; if (t < 0 || t >= TREMBLES) continue; const u = t / TREMBLES, r = 4 + (WIDE - 4) * (1 - (1 - u) * (1 - u)), n = Math.round(r * 5.2);
        for (let s = 0; s < n; s++) { if (torn(Math.floor(s / n * (9 + r)) + q * 97) < .14 + u * .84) continue; const g = s / n * Math.PI * 2, far = Math.sin(g) < -.25 ? 1 : 0; i.dot(half(px + Math.cos(g) * r), half(py + 1 + Math.sin(g) * r * .24), tones[Math.min(3, Math.floor(u * 3.2) + far)]); }
      }
    }
  }
}
