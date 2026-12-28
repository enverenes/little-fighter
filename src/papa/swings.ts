// The light of what the great ones strike with: the way the weapon has just gone, read off their drawings, from where it was drawn before the blow to where it is drawn now.
// White where the weapon is, torn and dark where it was. It crumbles from behind, a new picture every second tick, and stands still as long as the blow stands still.
// Everything is said in units from the feet, ahead of them and above them.
import { grain, type Ink, type Tone } from './ink';
import type { Actor, World } from './world';

type At = readonly [ahead: number, up: number];
/** One stroke around something: the shoulder, or he himself. */
export interface Sweep {
  at: At;
  /** How far out its edge runs, ahead and up. What goes level with the ground is seen flat. */
  r: At;
  /** From where to where, in degrees: 0 ahead of him, 180 behind him, 90 above him or, in a level stroke, away from the eye, and -90 towards the eye. */
  from: number; to: number;
  /** How thick it is where it is thickest: as thick as what they strike with. */
  wide: number; tone?: Tone;
  /** Where the drawing before already shows a light of its own: so many pictures old it is taken over. */
  late?: number;
}
/** A thrust: from the hand to a little beyond the point. */
export interface Lance { hand: At; point: At; wide: number; tone?: Tone; late?: number }
type Way = Sweep | Lance;
/** Two nails of one hand, side by side. `on`: how far ahead of his feet the shoulder is. */
const nails = (on: number, up: number, r: At, from: number, to: number, apart = 10, wide = 4.6): Sweep[] => [0, 1].map(n => ({ at: [on, up - n * apart], r: [r[0] - n * apart * .7, r[1]], from: from + n * 12, to: to - n * 4, wide }));

/** Whose, and in which drawing it lands. The small ones have only a little of it. */
export const SWINGS: Readonly<Record<string, Readonly<Record<string, readonly Way[]>>>> = {
  giant: { bu4b: [{ at: [8, 70], r: [106, 128], from: 112, to: -30, wide: 26 }], b39: [{ at: [2, 44], r: [104, 40], from: 64, to: -4, wide: 30 }], bs1: [{ hand: [48, 48], point: [104, 46], wide: 11 }] },
  mender: { na7: [{ hand: [22, 47], point: [88, 50], wide: 2 }], na11: [{ at: [14, 42], r: [54, 58], from: 124, to: -46, wide: 14 }] },
  yoke: { qa7: [{ at: [5, 45], r: [67, 38], from: -152, to: 2, wide: 19 }], qc5: [{ at: [10, 56], r: [66, 35], from: 142, to: 6, wide: 17 }], qc11: [{ at: [0, 46], r: [58, 15], from: -4, to: -176, wide: 14 }], qc10: [{ at: [0, 46], r: [58, 15], from: -176, to: -4, wide: 14 }], qa10: [{ at: [-5, 50], r: [70, 68], from: 54, to: -36, wide: 18 }], qc9: [{ at: [-2, 44], r: [56, 54], from: 102, to: -38, wide: 17 }] },
  morrow: { ob2: [{ at: [2, 25], r: [78, 15], from: -170, to: -6, wide: 7 }, { at: [2, 14], r: [70, 13], from: -168, to: -10, wide: 7 }], ob3: [{ at: [0, 40], r: [70, 18], from: -4, to: -168, wide: 7 }, { at: [0, 27], r: [66, 16], from: -10, to: -172, wide: 7 }], ob8: [{ at: [-2, 42], r: [54, 64], from: 142, to: -38, wide: 8 }] },
  stoker: { fa7: [{ at: [12, 20], r: [68, 15], from: -166, to: -26, wide: 11 }] },
  sevrin: { sb2: [{ at: [8, 38], r: [66, 19], from: -166, to: 6, wide: 13, tone: 'iron' }], sa9: [{ at: [8, 25], r: [58, 60], from: 74, to: -22, wide: 12, tone: 'iron', late: 2 }] },
  collector: { xe7: [...nails(14, 47, [103, 27], -104, -8), ...nails(14, 23, [100, 17], -108, -8)], xe9: [{ at: [10, 20], r: [92, 104], from: 66, to: -10, wide: 12 }, { at: [2, 20], r: [84, 112], from: 74, to: -10, wide: 9 }] },
  crowned: { Bu1: [{ hand: [14, 34], point: [58, 28], wide: 1, tone: 'blood' }] },
  veyra: { yb7: [{ at: [2, 52], r: [58, 31], from: -148, to: 2, wide: 14, tone: 'storm' }], yb8: [{ at: [0, 40], r: [44, 46], from: 158, to: 44, wide: 13, tone: 'storm' }] },
  fisher: { fish8: [{ at: [4, 34], r: [56, 26], from: 128, to: 10, wide: 6 }] },
  whaler: { wb4: [{ hand: [18, 31], point: [60, 30], wide: 1 }] },
  bearer: { ba11: [{ at: [4, 34], r: [46, 42], from: 88, to: -48, wide: 8 }] },
  ladler: { la10: [{ hand: [18, 31], point: [56, 30], wide: 1 }] },
  husk: { ua7: [{ at: [4, 46], r: [48, 17], from: -112, to: 0, wide: 12 }] },
  warden: { za10: [{ hand: [20, 31], point: [58, 29], wide: 1 }] },
  listener: { xc0: nails(0, 40, [40, 30], 96, 2, 9, 3.4) },
  shrike: { ka8: nails(-4, 36, [34, 30], 78, -34, 8, 3.4) },
};
/** His own under water, where a stroke pushes the sea before it. */
const SEA: Sweep = { at: [2, 4], r: [50, 44], from: 112, to: 0, wide: 9, tone: 'sea' };
const DEG = Math.PI / 180, LASTS = 10;
/** `dots`: its picture of just now, ahead, up and how dark, one after the other; `k`: which one. */
interface Seen { way: Way; a: Actor; floats: boolean; move: string; step: number; x: number; y: number; face: 1 | -1; t: number; seed: number; k: number; dots: number[] }

export class Swings {
  private seen: Seen[] = []; private last = new Map<number, string>();
  constructor(private ink: () => Ink) {}
  fresh() { this.seen = []; this.last.clear(); }
  /** He strikes where there is no ground. */
  cuts(a: Actor) { this.seen.push({ way: SEA, a, floats: true, move: a.move, step: a.step, x: a.x, y: -a.y, face: a.face, t: 0, seed: Math.random() * 60, k: -1, dots: [] }); }
  tick(w: World) {
    for (const s of this.seen) if (!s.a.freeze) s.t++; this.seen = this.seen.filter(s => s.t < LASTS * 2);
    for (const a of w.actors) {
      const own = SWINGS[a.who]; if (!own) continue; const s = w.now(a), now = a.move + s.pic + !!s.hit, was = this.last.get(a.id); this.last.set(a.id, now); if (was === now || !s.hit) continue;
      for (const way of own[s.pic] ?? []) this.seen.push({ way, a, floats: false, move: a.move, step: a.step, x: a.x, y: a.z - a.y, face: a.face, t: (way.late ?? 0) * 2, seed: Math.random() * 60, k: -1, dots: [] });
    }
  }
  /** `top`: where the street begins in the picture, or the line from which he floats up. As long as he is still in the same blow it goes along with him. */
  paint(c: CanvasRenderingContext2D, cam: number, top: number) {
    if (!this.seen.length) return; const i = this.ink();
    for (const s of this.seen) {
      if (s.a.move === s.move && s.a.step === s.step) { s.x = s.a.x; s.y = (s.floats ? 0 : s.a.z) - s.a.y; } const k = s.t >> 1; if (k !== s.k) { s.k = k; s.dots = 'hand' in s.way ? lance(s.way, k, s.seed) : sweep(s.way, k, s.seed); }
      const c = i.tones[s.way.tone ?? 'cold'], x = Math.round(s.x - cam), y = Math.round(top + s.y), l = s.dots; for (let n = 0; n < l.length; n += 3) i.dot(x + s.face * l[n], y - l[n + 1], c[Math.min(4, l[n + 2])]);
    }
    i.flush(c);
  }
}
/** Long threads that run the way the weapon ran, and short crumbs between them. */
const threads = (far: number, v: number, seed: number) => grain(far / 21 + seed, v * 6.5 + seed) * .66 + grain(far / 6, v * 11 + seed * 2) * .34;
/** Dot by dot: how far back on its way, and how deep under its edge. */
function sweep(s: Sweep, k: number, seed: number) {
  const dots: number[] = [], [cx, cy] = s.at, [rx, ry] = s.r, long = Math.abs(s.to - s.from), way = Math.sign(s.to - s.from), gone = k * .055 + (k / LASTS) ** 2 * .62, thin = 1 - k / LASTS * .5, near = Math.max(.4, 1 - s.wide * 1.36 / Math.min(rx, ry)) ** 2;
  for (let up = Math.max(-3, Math.floor(cy - ry * 1.1)); up <= cy + ry * 1.1; up++) for (let on = Math.floor(cx - rx * 1.1); on <= cx + rx * 1.1; on++) {
    const u = (on - cx) / rx, w = (up - cy) / ry, rr = u * u + w * w; if (rr < near || rr > 1.17) continue; const r = Math.sqrt(rr);
    let far = (s.to - Math.atan2(w, u) / DEG) * way; far -= Math.floor(far / 360) * 360; if (far > long) continue;
    const q = far / long, out = Math.hypot(rx * u, ry * w) / r, thick = s.wide * Math.min(1, .2 + (far / 18) ** .7) * (1 - q) ** .7 * (.66 + .68 * grain(far / 13, seed)) * thin, d = (1 + (grain(far / 6, seed + 3) - .5) * .04 - r) * out; if (d < 0 || d > Math.max(1, thick)) continue;
    // each hair of the brush for itself: how dark it is, how far back it reaches, and where it had no more on it
    const v = d / Math.max(1, thick), hair = Math.floor(d / 1.7 + grain(far / 34, seed + 5) * 1.6), own = grain(hair * 1.73 + 11, seed * 3 + 1), dry = threads(far * out / 42, hair * .31, seed), reach = (.34 + .82 * own) * (1 - v * .3) - gone * .9; if (q > reach) continue;
    const left = dry - .13 - (q / Math.max(.1, reach)) ** 2 * .34 - gone * .55 - v * .20 - (own < .34 ? .16 : 0); if (left < 0) continue;
    const white = .34 - 1.3 * q - k * .1 + (own - .5) * .2, pale = Math.max(white, .1 - .12 * q) + .16 - .12 * q - k * .03;
    dots.push(on, up, Math.max(0, (v < white ? 0 : v < pale ? 1 : v < pale + .3 ? 2 : 3) + (left < .06 ? 1 : 0) + (q + k * .07 > .55 ? 1 : 0) + (own < .42 && v > .08 ? 1 : 0)));
  }
  for (let b = 0; b < Math.min(16, s.wide); b++) { // what flies off its edge stays where it was
    const r = grain(b * 7.3, seed), q = .06 + grain(b * 3.1 + 5, seed + 9) * .7, old = q * .6 + k * .1; if (r < .35 || old > .85 || k > 6) continue; const out = 1.05 + grain(b * 5.7, seed + 4) * .1 + k * .012, one = 50 / Math.max(rx, ry), l = (3 + r * 9) * (1 - k / 9) * one;
    for (let e = -l; e <= l; e += .8 * one) { const a = (s.to - way * (q * long + e)) * DEG; dots.push(Math.round(cx + rx * out * Math.cos(a)), Math.round(Math.max(-3, cy + ry * out * Math.sin(a))), 1 + Math.floor(old * 4)); }
  }
  return dots;
}
function lance(s: Lance, k: number, seed: number) {
  const dots: number[] = [], [x0, y0] = s.hand, [x1, y1] = s.point, long = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(long);
  for (let t = 0; t < (s.wide > 1 ? 4 : 2); t++) { // the thrust itself, and the air it has torn along above and below
    const own = t ? .55 + grain(t * 3.7, seed) * .35 : 1, late = t ? .12 + grain(t * 5.1, seed + 2) * .3 : 0, off = t ? (t % 2 ? 1 : -1) * (s.wide + 1.5 + t) : 0, wide = t ? .4 : s.wide;
    for (let p = 0; p <= n * own; p++) {
      const q = p / n, up = y1 + (y0 - y1) * (q + late), x = x1 + (x0 - x1) * (q + late) + k * (t ? 2.4 : 1), w = wide * Math.min(1, q * 5 + .1) * (1 - q / own * .8) * (1 - k / LASTS * .7), m = Math.round(w), old = q * .7 + k * .09 + (t ? .2 : 0);
      for (let j = -m; j <= m; j++) if (threads(p * 1.6, .5 + j / 9 + t, seed) > (q / own - .45) * .8 + k * .07 + (k / LASTS) ** 2 * .4) dots.push(Math.round(x), Math.round(up - j - off), (old < .22 ? 0 : old < .5 ? 1 : old < .8 ? 2 : 3) + (m && Math.abs(j) === m ? 1 : 0));
    }
  }
  return dots;
}
