// The shadow that gets up behind him: a man of smoke and sea water, four times his size (rules in ulti.ts, TIMES.shade).
// Nine painted poses. Between them nothing is faded: the body tears into smoke and pulls itself together again, and as long as it stands,
// its hair, coat and smoke never stop moving. So every picture is bent and torn pixel by pixel here instead of being shown as it is.
import { FINE, grain, TONES, TRAIL, type Ink, type Slice } from './ink';

/** x, y, w, h in the sheet, the point between the feet, and from there: guard, tip of the blade, face, hip. All in pixels. */
export type Giant = number[];
interface Pose { w: number; h: number; ax: number; ay: number; px: Uint32Array; loose: Float32Array; torn: Float32Array }
interface Key { at: number; pose: string; /** Ticks it takes to pull itself together out of smoke; 0 cuts straight in. */ form: number; /** Pixels it is still behind or ahead when it appears, and how far it creeps every tick after that. */ from: number; creep: number }

/** In ticks of the feat. The blows of ulti.ts fall on 40, 63 and 114. */
const PLAY: Key[] = [
  { at: 3, pose: 'p0', form: 17, from: -16, creep: .3 }, { at: 23, pose: 'p1', form: 9, from: 6, creep: -.7 },
  { at: 38, pose: 'p2', form: 0, from: -26, creep: 9 }, { at: 40, pose: 'p3', form: 0, from: 16, creep: .25 },
  { at: 49, pose: 'p4', form: 9, from: 8, creep: -1.1 }, { at: 62, pose: 'p5', form: 0, from: 34, creep: .3 },
  { at: 80, pose: 'p6', form: 11, from: 10, creep: -.35 }, { at: 113, pose: 'p7', form: 0, from: 22, creep: .1 },
  { at: 148, pose: 'p8', form: 11, from: 0, creep: -.4 },
];
const GONE = [156, 178] as const, PAD = 6 * FINE;
/** The three ways of the blade: when, between which poses, and around which point. A flat one runs in front of the body. */
const SWINGS = [{ at: 38, over: 1, a: 'p1', b: 'p2', way: -1, flat: false }, { at: 39, over: 2, a: 'p2', b: 'p3', way: -1, flat: false }, { at: 61, over: 2, a: 'p4', b: 'p5', way: -1, flat: true }, { at: 112, over: 2, a: 'p6', b: 'p7', way: 1, flat: false }] as const;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (k: number) => k * k * (3 - 2 * k);

export class Colossus {
  private poses = new Map<string, Pose>(); trail: Slice[] = []; private far = 0;
  constructor(private sheet: HTMLImageElement, private frames: Record<string, Giant>) {}
  fresh() { this.trail = []; }

  /** The pixels of a pose, how far each of them is from everything stiff (face, arms, spine, sword), and the order in which it tears. */
  private pose(name: string): Pose {
    let p = this.poses.get(name); if (p) return p;
    const f = this.frames[name], w = f[2] + PAD * 2, h = f[3] + PAD * 2, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(this.sheet, f[0], f[1], f[2], f[3], PAD, PAD, f[2], f[3]);
    const ax = f[4] + PAD, ay = f[5] + PAD, px = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), loose = new Float32Array(w * h), torn = new Float32Array(w * h);
    const at = (i: number): [number, number] => [f[i] + ax, f[i + 1] + ay], guard = at(6), tip = at(8), face = at(10), hip = at(12), bones = [[face, hip], [face, guard], [hip, guard], [guard, tip]] as const;
    const off = (x: number, y: number) => Math.min(...bones.map(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u); }));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, l = clamp((off(x, y) / FINE - 20) / 74); loose[i] = l; torn[i] = grain(x * .03, y * .03) * .5 + grain(x * .13 + 9, y * .13) * .24 + (1 - l) * .34;
    }
    this.poses.set(name, p = { w, h, ax, ay, px, loose, torn }); return p;
  }
  /** Getting the poses ready takes a moment, so it happens while the pictures load. */
  prepare() { for (const n of Object.keys(this.frames)) this.pose(n); }

  /** One pose as a picture of its own. Hair and coat are drawn anew every sixth tick, like frames, and only while it forms or tears does it change every second one. */
  private body(c: CanvasRenderingContext2D, ink: Ink, name: string, x: number, y: number, face: number, gone: number, t: number, flat = 0) {
    const p = this.pose(name), { w, h, px, loose, torn } = p, step = Math.floor(t / 6) * 6, tear = gone > 0 ? Math.round(gone * 24) / 24 : 0, key = [step, tear, flat].join(); let s = this.shown.get(name);
    if (!s) { const o = document.createElement('canvas'); o.width = w; o.height = h; this.shown.set(name, s = { g: o.getContext('2d')!, key: '' }); }
    if (s.key !== key) {
      s.key = key; const d = s.g.createImageData(w, h), out = new Uint32Array(d.data.buffer), edge = tear * 1.16 - .06, wisp = [ink.color(TONES.cold[3]), ink.color(TONES.cold[2])], a = step * .11, b = step * .083, sway = new Float32Array(w), lift = new Float32Array(w);
      for (let i = 0; i < w; i++) { const at = i / FINE; sway[i] = (Math.sin(at * .035 + b) * 1.2 + tear * 16) * FINE; lift[i] = (Math.sin(at * .06 + b * 1.6) * 1.6 + tear * 9) * FINE; }
      for (let dy = 0; dy < h; dy++) {
        const wind = (Math.sin(dy / FINE * .055 - a) * 2.2 + Math.sin(dy / FINE * .13 - a * 1.7) * .9) * FINE;
        for (let dx = 0, i = dy * w; dx < w; dx++, i++) {
          const l = loose[i]; let k = i;
          if (l > .05) { // the further from the bones, the more the wind has its way; what tears off is carried back
            const u = dx + l * (wind + sway[dx]) + .5 | 0, v = dy + l * lift[dx] + .5 | 0; if (u < 0 || v < 0 || u >= w || v >= h) continue; k = v * w + u;
          }
          const q = px[k]; if (q >>> 24 < 128 || tear > 0 && torn[k] < edge) continue; out[i] = flat || (tear > 0 && torn[k] < edge + .035 ? wisp[(dx + dy) & 1] : q);
        }
      }
      s.g.putImageData(d, 0, 0);
    }
    c.save(); c.translate(x, y); if (face < 0) c.scale(-1, 1); c.drawImage(s.g.canvas, -p.ax / FINE, -p.ay / FINE, w / FINE, h / FINE); c.restore();
  }
  private shown = new Map<string, { g: CanvasRenderingContext2D; key: string }>();
  /** One tick: the light behind its blade. */
  tick(t: number, x: number, y: number, face: number) {
    this.trail = this.trail.filter(s => ++s.age < TRAIL);
    for (const s of SWINGS) if (t >= s.at && t < s.at + s.over) this.swing(s, (t - s.at) / s.over, (t - s.at + 1) / s.over, x, y, face);
  }
  private swing(s: typeof SWINGS[number], from: number, to: number, x: number, y: number, face: number) {
    const A = this.frames[s.a].map(v => v / FINE), B = this.frames[s.b].map(v => v / FINE), cx = 30, cy = -145, polar = (px: number, py: number) => [Math.hypot(px - cx, py - cy), Math.atan2(py - cy, px - cx)] as const;
    const root = (f: Giant): [number, number] => [f[8] + (f[6] - f[8]) * .8, f[9] + (f[7] - f[9]) * .8], [r0, a0] = polar(A[8], A[9]), [r1, a1] = polar(B[8], B[9]), [q0] = polar(...root(A)), [q1] = polar(...root(B));
    let way = a1 - a0; while (way * s.way < 0) way += s.way * Math.PI * 2; while (way * s.way > Math.PI * 2) way -= s.way * Math.PI * 2;
    const n = Math.ceil(Math.abs(way) * (to - from) / .075), low = (v: number) => v < 6 ? v : 6 + (v - 6) * .14; // near the ground the arc runs flat over the street
    for (let i = from ? 1 : 0; i <= n; i++) {
      const u = from + (to - from) * i / n, an = a0 + way * u, r = r0 + (r1 - r0) * u, q = q0 + (q1 - q0) * u, c = Math.cos(an), d = Math.sin(an), v = s.flat ? .2 : 1, cut = !from && !i && s.a !== 'p2';
      const m: Slice = { tx: x + face * (cx + c * r), ty: y + low(cy + (s.flat ? -12 + 34 * d : 0) + d * r * v), rx: x + face * (cx + c * q), ry: y + low(cy + (s.flat ? -12 + 34 * d : 0) + d * q * v), age: 0, cut, s: 0 }, l = this.trail[this.trail.length - 1];
      this.far += l && !cut ? Math.hypot(m.tx - l.tx, m.ty - l.ty) / 2.4 : 60; m.s = this.far; this.trail.push(m);
    }
  }
  /** `flat` paints it as one dark shape. Returns the pose it stands in. */
  draw(c: CanvasRenderingContext2D, ink: Ink, t: number, x: number, y: number, face: number, flat = 0): string {
    let i = 0; while (i + 1 < PLAY.length && PLAY[i + 1].at <= t) i++;
    const put = (k: Key, gone: number) => { const age = t - k.at, on = k.from * Math.pow(.72, age) + k.creep * Math.min(age, 40); this.body(c, ink, k.pose, Math.round(x + face * on), y, face, gone, t, flat); };
    const k = PLAY[i], made = k.form ? ease(clamp((t - k.at) / k.form)) : 1, last = PLAY[i - 1]; if (t < k.at) return k.pose;
    if (last && made < 1) put(last, made);
    put(k, Math.max(1 - made, clamp((t - GONE[0]) / (GONE[1] - GONE[0])))); return k.pose;
  }
  /** Where a point of the pose it stands in is now: 6 guard, 8 tip, 10 face, 12 hip. */
  point(pose: string, i: number, x: number, y: number, face: number): [number, number] { const f = this.frames[pose]; return [x + face * f[i] / FINE, y + f[i + 1] / FINE]; }
}
