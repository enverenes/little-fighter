// What the light of a place makes of somebody, dot by dot: where he is turned to the lamp he is bright, on the other side he has the colour of the air, and down at the ground it is darker.
// Flat tones with hard borders, as in the paintings behind him, and never a bright line where he ends: his outline stays dark.

export type Tone = readonly [r: number, g: number, b: number];
/** One light on a figure: its colour, the side of the screen it comes from (1 right, -1 left) and how strong it is, 0 to 1. */
export interface Lit { color: string; side: -1 | 1; a: number }
/** What is left of every colour in a place, what is left of it in the shadow, and the air itself, with how much of it lies on everybody. `wash`: so far every colour goes over into that of the light, the way moonlight takes the colours out of things. */
export interface Mood { readonly light: Tone; readonly dark: Tone; readonly air: Tone; readonly thick: number; readonly wash: number }
/** `all`: how much of the light of the place he takes on. `rim`: whether his outline is made dark as well, because nobody has drawn it dark. `steel`: whatever shines in his hand shines down to its point. `edge`: and it never lies in his own shade, because somebody has to look out for it. `lamps`: he carries lights, and everything yellow on him is one. */
export interface How { readonly all: number; readonly rim: boolean; readonly steel?: boolean; readonly edge?: boolean; readonly lamps?: boolean }

export const tone = (hex: string): Tone => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as unknown as Tone;
/** Fire, and whatever else gives light of its own: no lamp makes anything of it. */
const burns = (most: number, least: number) => most > 219 && most - least > 117 || most > 240 && least < most * .82 || most > 190 && least < most * .2;
/** A colour as something that light passes through: at least this much of everything comes out again. */
const hue = (hex: string, least: number, by: number): Tone => { const t = tone(hex), most = Math.max(...t), low = Math.min(...t) / most, k = low < least ? (1 - least) / (1 - low) : 1; return t.map(v => (1 - (1 - v / most) * k) * by) as unknown as Tone; };
/** Out of the colours of the painting he stands in front of: what is bright in it, what lies in the shadow, and the air, with how much of it lies on everybody. */
export const mood = (light: string, dark: string, air: string, thick: number, bright: number, wash = 0): Mood => ({ light: hue(light, .64, bright), dark: hue(dark, .5, bright * .6), air: tone(air), thick, wash });
/** Blood, and the red of his cloak: the one colour that no moon takes away. */
const red = (r: number, g: number, b: number) => r > 70 && r > 2.1 * Math.max(g, b);

/** The same for one colour in the air, a drop, a grain of dust, a splinter: it takes on the light of the place, and what burns stays what it is. */
export function airy(hex: string, m: Mood): string {
  const c = [...tone(hex)], most = Math.max(...c); if (burns(most, Math.min(...c))) return hex; const grey = c[0] * .3 + c[1] * .59 + c[2] * .11, by = Math.max(.5, m.wash);
  return '#' + c.map((v, j) => { v = (v + (grey - v) * by) * m.light[j] * 1.14; v += (m.air[j] - v) * m.thick; return Math.min(255, Math.round(v)).toString(16).padStart(2, '0'); }).join('');
}
/** So much of a dot has nothing beside it on the side of the lamp: from here on it is lit, from here on fully. */
const LIT = .44, FULL = .74, SHADE = .5;
/** The lowest parts of him, from the ground up: so far, and what is left there. */
const LOW = [[.09, .7], [.22, .86]] as const;

/** What one side of him gets: how much, and in what colour. */
const from = (lit: readonly Lit[], side: -1 | 1) => { const l = lit.filter(q => q.side === side), a = l.reduce((s, q) => s + q.a, 0), c = [0, 0, 0]; for (const q of l) tone(q.color).forEach((v, i) => c[i] += v / 255 * q.a / a); return { a: Math.min(1, a), c }; };
/** `p`: a drawing, four bytes to a pixel, `wide` by `high`. A dot is two pixels wide, `ox` and `oy` are 1 where only half of the first one is there. `foot`: so many pixels from the top the ground is. */
export function dress(p: Uint8ClampedArray, wide: number, high: number, ox: number, oy: number, foot: number, m: Mood, lit: readonly Lit[], how: How) {
  const w = wide + ox + 1 >> 1, h = high + oy + 1 >> 1, n = w + 1, sum = new Int32Array(n * (h + 1)), at = new Int32Array(w), is = new Uint8Array((w + 2) * (h + 2)), v2 = w + 2;
  for (let x = 0; x < w; x++) at[x] = Math.min(wide - 1, Math.max(0, x * 2 - ox + 1)) * 4;
  for (let y = 0; y < h; y++) { const line = Math.min(high - 1, Math.max(0, y * 2 - oy + 1)) * wide * 4; for (let x = 0, row = 0; x < w; x++) { if (p[line + at[x] + 3] > 127) { row++; is[(y + 1) * v2 + x + 1] = 1; } sum[(y + 1) * n + x + 1] = sum[y * n + x + 1] + row; } }
  const r = Math.max(3, Math.min(10, Math.round(h / 12))), up = Math.ceil(r * .8), down = Math.ceil(r * .4), half = r >> 1, side = r * (up + down), below = (half * 2 + 1) * r, left = from(lit, -1), right = from(lit, 1), away = right.a >= left.a ? -1 : 1, ground = (foot + oy) / 2, out = [0, 0, 0], c = [0, 0, 0];
  /** What each lamp adds, for the three colours: where he is fully lit so much of his own and so much more, and the same where it only grazes him. */
  const of = (l: { a: number; c: number[] }) => l.c.map((v, j) => [m.light[j] * .5 + v * 1.02 * l.a, v * 30 * l.a, m.light[j] * .8 + v * .42 * l.a, v * 10 * l.a]), lamps = [of(left), of(right)];
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - up) * n, y1 = Math.min(h, y + down) * n, u0 = (y + 1) * n, u1 = Math.min(h, y + 1 + r) * n, above = (ground - y) / h, line = Math.min(high - 1, Math.max(0, y * 2 - oy + 1)) * wide * 4;
    let low = 1, soft = 1; for (const [to, k] of LOW) { if (above < to) { low = k; break; } if (soft === 1 && above < to + 1.5 / h) soft = k; }
    for (let x = 0, o = (y + 1) * v2 + 1; x < w; x++, o++) {
      if (!is[o]) continue; const i = line + at[x], a = p[i], b = p[i + 1], d = p[i + 2], most = Math.max(a, b, d), least = Math.min(a, b, d); if (burns(most, least) || how.lamps && a > 160 && a > d * 1.8) continue;
      c[0] = a; c[1] = b; c[2] = d; if (m.wash && !red(a, b, d)) { const grey = a * .3 + b * .59 + d * .11; for (let j = 0; j < 3; j++) c[j] += (grey - c[j]) * m.wash; }
      const l0 = Math.max(0, x - r), r1 = Math.min(w, x + r + 1), b0 = Math.max(0, x - half), b1 = Math.min(w, x + half + 1);
      const freeL = 1 - (sum[y1 + x] - sum[y0 + x] - sum[y1 + l0] + sum[y0 + l0]) / side, freeR = 1 - (sum[y1 + r1] - sum[y0 + r1] - sum[y1 + x + 1] + sum[y0 + x + 1]) / side, under = u1 <= u0 ? 1 : 1 - (sum[u1 + b1] - sum[u0 + b1] - sum[u1 + b0] + sum[u0 + b0]) / below;
      const shines = how.steel && most >= 80 && a <= d * 1.45, base = !(shines && how.edge) && ((away < 0 ? freeL : freeR) > SHADE || under > .62 && above > .3) ? m.dark : m.light, outer = how.rim && !(is[o - 1] && is[o + 1] && is[o - v2] && is[o + v2]), k = shines ? 1 : soft < 1 && (x + y & 1) ? Math.min(low, soft) : low;
      const lf = left.a > 0 ? freeL > FULL ? 0 : freeL > LIT ? 2 : -1 : -1, rf = right.a > 0 ? freeR > FULL ? 0 : freeR > LIT ? 2 : -1 : -1;
      for (let j = 0; j < 3; j++) {
        let v = c[j] * base[j]; if (lf >= 0) { const q = lamps[0][j]; v = Math.max(v, c[j] * q[lf] + q[lf + 1]); } if (rf >= 0) { const q = lamps[1][j]; v = Math.max(v, c[j] * q[rf] + q[rf + 1]); }
        v *= k; v += (m.air[j] - v) * m.thick; if (outer) v = Math.min(v, c[j] * .42 * m.light[j] + 4); out[j] = p[i + j] + (v - p[i + j]) * how.all;
      }
      for (let q = 0; q < 2; q++) { const yy = y * 2 - oy + q; if (yy < 0 || yy >= high) continue; for (let e = 0; e < 2; e++) { const xx = x * 2 - ox + e; if (xx < 0 || xx >= wide) continue; const z = (yy * wide + xx) * 4; if (p[z + 3] > 127) { p[z] = out[0]; p[z + 1] = out[1]; p[z + 2] = out[2]; } } }
    }
  }
}
