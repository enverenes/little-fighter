// What the net-mender leaves behind. Forty sailed with her net. When it falls, the lights in it go up through the broken deck, one behind the other: thirty-nine she had found again. The last one is her own, and it takes its time.
import type { Ink } from './ink';
const half = (v: number) => Math.round(v), HUES = [['#fff6d8', '#e8c87a', '#8a6a3c', '#3f3527'], ['#e6fffb', '#86d6d2', '#3f7f86', '#20424c']] as const;
interface Lit { x: number; y: number; foot: number; age: number; n: number; hue: number; sway: number }
export const CREW = 40;

export class Forty {
  private lit: Lit[] = [];
  /** `n`: the first of them, the second, and so on up to the fortieth. */
  leaves(x: number, foot: number, n: number) { const own = n === CREW; this.lit.push({ x: x + (own ? 0 : ((n * 37) % 23 - 11) * 1.7), y: foot - (own ? 16 : 5 + (n * 13) % 11), foot, age: 0, n, hue: own || n % 3 ? 0 : 1, sway: n * 1.9 }); }
  fresh() { this.lit = []; }
  /** How far it goes to the side on its way up. No two of them are equally light. */
  private at(l: Lit, age: number): [x: number, y: number] {
    if (l.n === CREW) { const up = Math.max(0, age - 150); return [l.x + Math.sin(age / 41) * Math.min(7, age / 16), l.y - Math.min(30, age * .3) - up * up * .0021 - up * .12]; } // it hangs there for a while, as if it had to count them once more
    const v = .52 + (l.n * 29 % 17) / 34; return [l.x + Math.sin(l.sway + age / (17 + l.n % 7 * 2)) * Math.min(15, age / 8), l.y - age * v - age * age * .0042 * v];
  }
  /** `up`: how far the picture has been moved up. */
  tick(up = 0) { this.lit = this.lit.filter(l => { l.age++; return this.at(l, l.age)[1] > -12 - up; }); }
  /** In whole dots: small and round, as they hung in the net, and what they leave in the air. */
  over(i: Ink, cam: number) {
    for (const l of this.lit) {
      const [a, b, c, d] = HUES[l.hue], own = l.n === CREW, long = own ? 6 : 4, p = (color: string, x: number, y: number) => i.dot(half(x), half(y), i.color(color));
      for (let k = long; k > 0; k--) { const far = k * (own ? 9 : 5) + 3; if (l.age <= far) continue; const [x, y] = this.at(l, l.age - far); p(k > long / 2 ? d : c, x - cam, y); }
      const [x, y] = this.at(l, l.age), X = half(x - cam), Y = half(y), low = !own && (l.age + l.n * 5) % 23 < 3, round = own || l.n % 4 !== 1;
      for (const [q, r] of round ? [[0, -1], [1, -1], [-1, 0], [2, 0], [-1, 1], [2, 1], [0, 2], [1, 2]] : [[1, 0], [0, 1]]) p(low ? c : b, X + q, Y + r); for (const [q, r] of round ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0], [1, 1]]) p(low ? b : a, X + q, Y + r);
    }
  }
}
