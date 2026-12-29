// What the mountain that hears looks like (delve.ts): the hollow with its trestles in the mist, the tunnel where one waits, the shaft, the rock with the silver in it, and the hall of the one who counts.
// It is all slate, blue and black, and old grey wood. Warm are only a few small lamps, the great face, and what he pours. In the vein there is no light but sound: it runs through the ore, step by step, and is gone.
import { BOWL } from './bowl';
import { CELL } from './land';
import { HALL, HEARTHS, STARS, type Delve } from './delve';
import { ROOF, SOUND } from './echoes';
import { cast } from './glow';
import { FINE, grain } from './ink';
import { LIFT, MOULD } from './plumb';
import { FEET, H, Scape, W, sheet, type Part, type Tint } from './scape';
import { CAR, FACE, type Tram } from './tram';
import { Turned } from './turn';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The colours in there. */
const TINT: Tint = {
  name: 'delve', dark: '#06070a', shade: 'rgba(6,7,10,.5)', chip: ['#1a2029', '#98a6b0'], grit: ['#627180', '#3e4a58', '#1a2029'], dirt: ['#98a6b0', '#4e5c6b', '#242c37'], wood: ['#7b8a97', '#3e4a58', '#1a2029'], drops: ['#e2e9e8', '#627180'],
  air: [152, 172, 188], dust: ['#e2e9e8', '#98a6b0'], hue: ['#a9bccb', '#b9b3a4', '#a9bccb', '#9fb2c2', '#d5e2e8', '#ffb070'], sky: '#8ea4b6', rim: '#dfe9ee', fire: '#ffb45a',
  sea: ['#06070a', 'rgba(6,7,10,.84)', '#bac5ca', '#4e5c6b', '#303a47', '#1a2029'], skin: ['rgba(6,7,10,.5)', '#e2e9e8', '#7b8a97', '#242c37', '#98a6b0', '#4e5c6b'],
};
const HOT = ['#fffbe6', '#ffc860', '#f79a2e', '#dd6a18', '#a83c10'], STEEL = ['#ffffff', '#ffe2a8', '#ffb45a', '#cfeaff'];
/** The rooms, in fields, and the painting behind each. */
const ROOMS: readonly (readonly [x0: number, x1: number, low: number, top: number, name: string])[] = [[-10, 134, 118, 206, 'delve-far'], [134, 158, 118, 206, 'delve-tunnel'], [158, 288, 118, 206, 'delve-far'], [288, 320, 4, 206, 'delve-shaft'], [178, 288, -20, 46, 'delve-vein'], [130, 178, -4, 46, 'delve-forge']];
/** In the cave: how fast its painting goes by, and what goes by between it and the rails: faster, and darker. */
const GOES = .16, MIDST = [{ by: .34, every: 470, n: 3 }, { by: .58, every: 610, n: 3 }] as const;
/** What stands about: which, where, on which floor. In fields. */
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['lamp', 13.6, 186], ['rubble', 20, 186], ['lamp', 138.8, 174], ['rubble', 156, 174, true], ['lamp', 151.2, 182], ['lamp', 285.4, 150], ['rubble', 277, 12], ['rubble', 192, 12, true], ['rubble', 228, 8]];
/** Where one room goes over into the next there is a frame of timber: where, from which floor to which roof. */
const FRAMES: readonly (readonly [x: number, y0: number, y1: number])[] = [[134, 150, 190], [158, 132, 190], [288, 120, 172], [288, 12, 17]];
/** What hangs on chains: from where to where, how high, and what it hangs from. */
const HUNG: readonly (readonly [x0: number, x1: number, y: number, roof: number])[] = [[67.5, 72.5, 187, 198], [125, 129, 181, 192], [140, 145, 178, 190], [147, 151, 182, 190], [217.5, 222.5, 170, 178], [245, 249, 165, 178], [240, 252, 15, 26], [213, 230, 18, 27]];
/** So far apart the legs under the rails are. */
const LEGS = 8;
/** How dark it is where nothing is heard, and in how many steps it gets light. How wide the light of a small sound is. */
const HUSH = .82, STEPS = 6, WAKE = 64;
/** The great blow runs ahead in the ore, by so much at most, and through the rock with a torn edge. */
const AHEAD = 128;
/** What is nearest to the eye: it goes by faster than anything else. */
const NEAR: readonly (readonly [x: number, name: string, hangs: boolean])[] = [[900, 'near1', true], [1700, 'near2', false], [2500, 'near0', false], [3900, 'near1', true], [4500, 'near2', false], [5700, 'near1', true], [6500, 'near0', false]];

export class Lode extends Scape<Delve> {
  private readonly heights = new Map<string, { x0: number; y: Int16Array }>(); private readonly turns = new Map<string, Turned>(); private dusk: ImageData | null = null; private readonly night = sheet(W, H); private readonly torn = noise(); private legs: Leg[] | null = null; private readonly wide = noise2(); private readonly blast = new Float32Array(W + AHEAD * 2); private ore: { w: number; d: Uint8Array } | null = null;
  /** How far the wheels have turned. What has flown apart: which piece, which quarter of it, and how it goes. */ private wheels = 0; private bits: Bit[] = []; private readonly sways = new Map<number, number>();
  constructor(v: View) { super(v, { rooms: [], sea: -9999, gaps: [], pools: [], rings: [{ x: 292 * CELL, y: 156.6 * CELL }], rotten: [], whole: () => true, fills: true, stars: STARS, hearths: HEARTHS, planks: (x, y) => y === 14 && (x === 148 || x === 171) ? ['', 0] as const : undefined }, TINT); }
  /** A piece that turns, one for every name it is asked for by. */
  private turned(key: string, piece: string, fx: number, fy: number) { let t = this.turns.get(key); if (!t) this.turns.set(key, t = new Turned(() => this.sheet, this.box(piece), [fx, fy])); return t; }
  private turn(c: CanvasRenderingContext2D, key: string, piece: string, fx: number, fy: number, x: number, y: number, a: number) { const q = this.turned(key, piece, fx, fy).at(a); c.drawImage(q.im, Math.round(x) - q.x, Math.round(y) - q.y); }

  /* ---------- what happens ---------- */
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, x = b.x, y = FEET + b.z, r = Math.random, d = this.rules(w);
    const dust = (x: number, y: number, n: 2 | 3 | 4) => { for (const s of [-1, 1] as const) { v.flares.add('wash', x + s * 14, y + 1, n, 'smoke', s); for (let k = 0; k < n; k++) v.puff(x + s * (8 + k * 7), y - 4 - k * 2, 26 + k * 7, 4 + (k & 1), 'smoke', k * 1.7, s * (.9 + k * .3), -.3 - r() * .3); } v.flares.add('land', x, y + 1, n > 3 ? 3 : 2, 'smoke', 1, 3); }, chips = (x: number, y: number, n: number, colors: readonly string[], wide = 20, up = 3) => { for (let k = 0; k < n; k++) v.bit(x + (r() - .5) * wide, y - r() * 6, (r() - .5) * up * 1.3, -r() * up, 30 + r() * 34, colors[k % colors.length], .16); };
    if (b.what === 'lands') { if (b.n) { v.spray(x, y, 26, STEEL, d.first.v * .3, y); chips(x, y, 16, TINT.grit, 60, 3); } else dust(x, y, 2); }
    if (b.what === 'buffers') { v.spray(x, y - 12, 34, STEEL, 0, y); chips(x, y - 10, 30, TINT.wood, 40, 5); dust(x + 10, y, 4); }
    if (b.what === 'brake') { v.flares.add('clash', x, y - b.y, 2, 'iron', w.hero.face); v.spray(x, y - b.y, 12 + b.n * 6, STEEL, -1, y); }
    if (b.what === 'lever') { v.flares.add('clash', x, y, 2, 'iron', w.hero.face); v.spray(x, y, 14, STEEL, -1, y + 60); }
    if (b.what === 'tub') { if (b.n === 0) { chips(x, y - 20, 14, TINT.grit, 30, 3); v.flares.add('clash', x, y - 16, 2, 'cold', -1); } if (b.n === 1) { v.flares.add('clash', x, y - 10, 3, 'cold', w.hero.face); v.spray(x, y - 14, 20, STEEL, 1, y + 40); chips(x, y - 20, 26, TINT.grit, 30, 4); } if (b.n >= 2) { dust(x, y, 2); chips(x, y, 22, TINT.grit, 40, 3.4); if (b.n > 2) { v.spray(x, y - 10, 24, STEEL, 2, y); this.flies('tub', x, y - 26, 3); } } }
    if (b.what === 'block') { this.flies('block', x, y - 26, b.n > 1 ? 4.4 : 3.2); chips(x, y - 20, 60, TINT.wood, 60, 6); chips(x, y - 10, 30, TINT.grit, 60, 4); v.flares.add('wash', x + 6, y + 1, 4, 'smoke', 1); v.flares.add('wash', x + 26, y + 1, 3, 'smoke', 1, 3); for (let k = 0; k < 7; k++) v.puff(x + k * 9, y - 6 - k * 3, 28 + k * 6, 4 + (k & 1), 'smoke', k * 1.7, 1.2 + k * .35, -.5 - r() * .5); if (b.n > 1) v.spray(x, y - 8, 20, STEEL, 2, y); }
    if (b.what === 'cracks') { for (let k = 0; k < 30; k++) v.bit(x + (r() - .5) * 170, y - 300 + r() * 30, (r() - .5) * .6, r() * 1.5, 70 + r() * 40, TINT.grit[k % 3], .14); for (let k = 0; k < 5; k++) v.puff(x + (r() - .5) * 150, y - 290 + r() * 60, 50 + r() * 30, 14, 'smoke', 0, 0, .7); }
    if (b.what === 'bursts') { dust(x - 30, y, 4); dust(x + 34, y, 4); chips(x, y - 10, 60, TINT.grit, 150, 6); v.spray(x, y - 6, 40, HOT, 1, y); }
    if (b.what === 'struck') { v.flares.add('clash', x, y - b.y, 3, 'iron', -1); v.spray(x, y - b.y, 26, HOT, -2, y); this.reels = 0; }
    if (b.what === 'bites') { v.spray(x, y - 10, 34, STEEL, 1, y); chips(x, y - 16, 44, TINT.wood, 50, 5); this.flies('car', x, y - 16, 3.6); this.snaps = 0; }
    if (b.what === 'snap') { v.spray(x, y - b.y, 20, STEEL, 0, y); v.flares.add('clash', x, y - b.y, 3, 'cold', 1); chips(x, y - 6, 18, TINT.wood, 30, 3); }
    if (b.what === 'down') { dust(x - 90, y, b.n > 6 ? 4 : 3); dust(x + 90, y, b.n > 6 ? 4 : 3); chips(x, y, 30 + b.n * 6, TINT.wood, 300, 2 + b.n * .4); if (b.n > 4) v.spray(x, y, 40, STEEL, 0, y); }
    if (b.what === 'mould') { if (b.n) { chips(x, y - 30, 22, HOT, 30, 4); v.flares.add('melt', x, y - 26, 2, 'iron'); for (let k = 0; k < 4; k++) v.puff(x + (k - 1.5) * 9, y - 40, 40 + k * 6, 11, 'amber', 0, (k - 1.5) * .3, -.6); } else { dust(x, y, 3); v.spray(x, y - 2, 24, STEEL, 0, y); chips(x, y, 20, TINT.wood, 50, 4); } }
    if (b.what === 'breath') for (let k = 0; k < 3; k++) v.puff(x + b.n * k * 5, y - b.y - k * 2, 34 + k * 8, 5 + k * 1.5, 'smoke', 0, b.n * (.3 + k * .08), -.1);
    if (b.what === 'dust') for (let k = 0; k < b.n * 2; k++) v.bit(x + (r() - .5) * ROOF.wide * 1.8, y - 84 + r() * 8, (r() - .5) * .3, .2 + r(), 60 + r() * 30, TINT.grit[k % 3], .12);
    if (b.what === 'gong') { v.flares.add('clash', x, y - 40, 2, 'cold', w.hero.face); v.spray(x, y - 40, 12, STEEL, w.hero.face, y); }
    if (b.what === 'roof') { dust(x - 34, y, 4); dust(x + 34, y, 4); chips(x, y - 10, 60, TINT.grit, 120, 5); v.spray(x, y - 6, 16, STEEL, 0, y); }
    if (b.what === 'bowl') { const s = b.n === 1 ? w.hero.face : (w.sevrin?.face ?? 1); v.flares.add('clash', x, y - b.y, 3, 'iron', s); v.spray(x, y - b.y, 26, HOT, s, y + 40); for (let k = 0; k < 12; k++) v.bit(x + s * (r() * 70), y - BOWL.high - 4, s * r() * 2, -1 - r() * 2.4, 40 + r() * 20, HOT[k % 5], .15); }
    if (b.what === 'spills') { const foot = FEET - HALL.at; for (let k = 0; k < 34; k++) v.bit(x + (r() - .5) * 12, y - b.y - 8 + r() * 14, b.n * (.4 + r() * 1.8), -r() * 1.2, 50 + r() * 20, HOT[k % 5], .17); v.flares.add('crown', x + b.n * 14, foot, 3, 'iron', b.n > 0 ? 1 : -1, 14); v.flares.add('melt', x + b.n * 14, foot, 3, 'iron', 1, 16); }
  }
  /** Something flies apart: its four quarters, each on its own way. */
  private flies(n: string, x: number, y: number, v: number) { const b = this.box(n); for (let k = 0; k < 6; k++) { const cx = k % 3, cy = k < 3 ? 0 : 1, w = Math.floor(b[2] / 3), h = b[3] >> 1; this.bits.push({ n, part: [cx * w, cy * h, w, h], x: x + (cx - 1) * w, y: y + (cy - .5) * h, vx: (cx - 1) * v * .5 + (Math.random() - .2) * v * .6, vy: -v * (.5 + Math.random() * .7) - (cy ? 0 : 1), a: 0, va: (Math.random() - .5) * .24, t: 0, key: `bit${this.serial++}` }); } }
  private serial = 0; private reels = 99; private snaps = 99;
  fresh() { super.fresh(); this.bits = []; this.wheels = 0; this.sways.clear(); this.reels = this.snaps = 99; for (const k of [...this.turns.keys()]) if (k.startsWith('bit')) this.turns.delete(k); }
  tick(w: World) {
    super.tick(w); const r = this.rules(w), v = this.v, t = this.time, R = Math.random, seen = (x: number, more = 60) => x > w.cam - more && x < w.cam + W + more; this.reels++; this.snaps++;
    this.bits = this.bits.filter(q => { q.t++; q.x += q.vx; q.vy += .24; q.y += q.vy; q.a += q.va; if (q.t < 110) return true; this.turns.delete(q.key); return false; });
    for (const q of [r.first, r.second]) {
      if (q.s === 'rolls') { this.wheels += q.v / 8.4; const bent = Math.abs(q.rail(q.front) - q.rail(q.front - 40)) > 9; for (let i = 0; i < q.cars; i++) for (const s of [-22, 23]) { const x = q.mid(i) + s, y = q.way(x); if (!seen(x) || y > q.rail(x) + 3) continue; if (R() < (bent ? .3 : .06) * q.v / 4) for (let k = 0; k < 3; k++) v.bit(x - 4, FEET - y - 1, -q.v * (.1 + R() * .5), -R() * 1.8, 16 + R() * 16, STEEL[k % 3], .16); } }
      const e = q.face; if (e.s === 'comes' && seen(e.x, 160)) { const y = FEET - q.way(e.x); for (let k = 0; k < 2; k++) v.bit(e.x + (R() - .3) * 90, y - 2, -1.5 - R() * 3, -.4 - R() * 2.6, 24 + R() * 22, HOT[1 + (t + k) % 4], .15); if (t % 9 === 0) v.puff(e.x - 40 + R() * 30, y - 12 - R() * 20, 40 + R() * 20, 12 + R() * 6, 'smoke', 0, -.8, -.4); if (t % 13 === 0) v.flares.add('wash', e.x - 34, y + 1, 3, 'smoke', -1); }
    }
    const f = r.lift; if (f.s === 'falls' && seen(LIFT.x, 400)) { const fast = f.v / 11; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) if (R() < fast) v.bit(LIFT.x + s * (LIFT.w / 2 + 2), FEET - f.top - 4 + R() * 22, -s * R() * 1.6, -2 - R() * 5, 16 + R() * 18, STEEL[k], .1); if (f.bites < 16) for (let k = 0; k < 6; k++) for (const s of [-1, 1]) v.bit(LIFT.x + s * (LIFT.w / 2 - 2), FEET - f.top + R() * 10, -s * R() * 3, -3 - R() * 5, 20 + R() * 20, STEEL[k % 3], .12); }
    if (f.s === 'sinks' && t % 23 === 0) { const s = t % 46 ? 1 : -1; for (let k = 0; k < 4; k++) v.bit(LIFT.x + s * (LIFT.w / 2 + 3), FEET - f.top + 4 + R() * 12, -s * R(), -R() * 1.4, 20 + R() * 12, STEEL[k % 3], .14); }
    if (r.part === 'counts' || r.part === 'dark' && w.hero.x < 200 * CELL) { const b = r.bowl; if (t % 5 === 0) v.bit(b.mid + (R() - .5) * 64, FEET - b.foot - BOWL.high, (R() - .5) * .5, -.4 - R() * .9, 50 + R() * 50, HOT[1 + t % 4], -.004); if (t % 11 === 0 && Math.abs(b.v) > 2) v.bit(b.mid + (R() < .5 ? -1 : 1) * BOWL.half, FEET - b.foot - BOWL.high + 12, (R() - .5), .5, 60, HOT[t % 3], .15); }
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = y / CELL; if (v < 46) return u < 181 ? 5 : u < 286 ? 4 : 3; return u < 134 ? 0 : u < 158 ? 1 : u < 288 ? 2 : 3; }
  protected moon(n: number) { return n === 0 || n === 2 ? undefined : { x: n === 1 ? 236 : n === 4 ? 40 : 320, a: n === 1 ? .62 : n === 5 ? .7 : .56 }; }
  protected falls(n: number) { return n === 0 || n === 2 ? ['delve-far', .06, .99] as const : undefined; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y * CELL))), l: Part[] = [];
    ROOMS.forEach(([x0, x1, low, top], n) => { const x = X(x0), y = Y(top), q = { n, x, y, w: X(x1) - x, h: Y(low) - y }; if (q.w > 0 && q.h > 0) l.push(q); }); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const [x0, x1, , , name] = ROOMS[n], im = this.v.img[name], k = im.width / FINE, tall = im.height / FINE, held = (y: number) => Math.round(Math.max(H - tall, Math.min(0, y)));
    if (n === 0 || n === 2) { const y = held(H - tall + (high - 3000) * .15), at = -Math.round((cam * GOES + (n ? 900 : 0)) % k); return at + k < W ? [[name, at, y], [name, at + k, y]] : [[name, at, y]]; }
    const mid = (x0 + x1) / 2 * CELL - W / 2, x = Math.max(W - k, Math.min(0, Math.round((W - k) / 2 - (cam - mid) * (n === 4 ? .14 : .1)))); return [[name, x, n === 1 ? Math.round(FEET + high - 174 * CELL - 446) : n === 3 ? held(H - tall + (high - 286) * .375) : n === 5 ? Math.round(FEET + high - HALL.at - 440) : held(-150 + (high - 270) * .2)]];
  }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { super.back(c, n, cam, high); if (n === 0 || n === 2) this.midst(c, cam, high); }
  /** Needles of stone and old trestles between the rails and the far side. They go by the faster the nearer they are. */
  private midst(c: CanvasRenderingContext2D, cam: number, high: number) {
    for (const [i, m] of MIDST.entries()) { const from = Math.floor(cam * m.by / m.every) - 1; for (let q = from; q <= from + 3; q++) { const k = Math.floor(grain(q * 7.3, i * 3.1) * 97), name = (i ? 'post' : 'far') + k % m.n; if (!this.has(name)) continue; const b = this.box(name), x = Math.round(q * m.every + grain(q * 3.7, i) * 160 - cam * m.by), y = H - b[3] + Math.round((high - 3000) * (i ? .2 : .1)) + 16 + k % 40; if (x > W || x < -b[2]) continue; if (k % 2) { c.save(); c.translate(x + b[2], y); c.scale(-1, 1); this.put(c, name, 0, 0); c.restore(); } else this.put(c, name, x, y); if (y + b[3] < H) { c.fillStyle = i ? '#0b0e13' : '#242c37'; } } }
  }
  private has(n: string) { return n in (this.v.frames as unknown as Record<string, Record<string, unknown>>).delve; }

  /* ---------- the light ---------- */
  /** How much of a sound gets there, from 0 to 1. The great blow lights up the whole rock from his side on, everything else only a ring around itself. */
  private heard(r: Delve, x: number, y: number) { let most = r.echoes.loud(x); for (const q of r.echoes.rings) { if (q.k === 'forge') continue; const d = Math.hypot(x - q.x, (y - q.y) * 1.2), since = q.t * SOUND - d; if (d > q.far || since < 0 || since > WAKE) continue; most = Math.max(most, (1 - since / WAKE) * (1 - d / q.far * .55) * Math.min(1, q.n * .95)); } return most; }
  protected lights(w: World) { super.lights(w); const r = this.rules(w); for (const a of w.everybody) { const s = this.lit.get(a.id); if (!s || s.n !== 4) continue; const k = this.heard(r, a.x, a.at! + a.y + 26); s.l = Math.max(k * .95, a === w.hero ? .34 : 0); s.r = k * .3; s.dark = (1 - k) * (a === w.hero ? .56 : 1); } }
  dim(w: World, a: Actor) { const s = this.lit.get(a.id); return s?.n === 4 && a !== w.hero ? Math.round(Math.min(1, s.dark * 1.6) * 6) / 6 * 1.6 : super.dim(w, a); }
  /** The dark over the rock. It is drawn before anybody stands there: whoever is in it is dark by himself. */
  private hush(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x0 = Math.max(0, Math.round(180 * CELL - w.cam)), x1 = Math.min(W, Math.round(288 * CELL - w.cam)); if (x1 <= x0 || this.up > 40 * CELL) return; const g = this.night, d = this.dusk ??= g.createImageData(W, H), p = d.data, N = 8, cols = W / N + 1, rows = H / N + 1, lit = new Float32Array(cols * rows), cam = Math.round(w.cam), high = FEET + this.up, e = r.echoes;
    const all = this.blast; for (let i = 0; i < all.length; i++) all[i] = e.loud(i + cam - AHEAD);
    for (const [i, f] of r.hearths.all.entries()) if (r.hearths.lit[i] >= 0) for (let j = 0; j < rows; j++) for (let n = 0; n < cols; n++) lit[j * cols + n] = Math.max(lit[j * cols + n], Math.min(1, r.hearths.lit[i] / 20) * (1.1 - Math.hypot(n * N + cam - f.x * CELL, (high - j * N - f.y * CELL - 20) * 1.2) / 190));
    for (const q of e.rings) { if (q.k === 'forge') continue; const far = Math.min(q.far, q.t * SOUND), near = q.t * SOUND - WAKE; for (let j = Math.max(0, Math.floor((high - q.y - far) / N)); j < rows; j++) { const dy = (high - j * N - q.y) * 1.2; if (Math.abs(dy) > far) continue; for (let i = Math.max(0, Math.floor((q.x - far - cam) / N)); i < cols; i++) { const dx = i * N + cam - q.x; if (dx > far) break; const l = Math.hypot(dx, dy); if (l > far || l < near) continue; const k = (1 - (q.t * SOUND - l) / WAKE) * (1 - l / q.far * .55) * Math.min(1, q.n * .95); if (k > lit[j * cols + i]) lit[j * cols + i] = k; } } }
    const torn = this.torn, wide = this.wide, ore = this.ore ??= veins(this.v.img['delve-vein']), [[, ax, ay]] = this.lies(4, w.cam, this.up), left = 180 * CELL - cam, right = 288 * CELL - cam;
    for (let y = 0, o = 3; y < H; y++) { const j = y / N | 0, v = (y % N) / N, ty = ((y - this.up) & 255) * 256, oy = (y - ay) * ore.w; for (let x = 0; x < W; x++, o += 4) {
      if (x < x0 || x >= x1) { p[o] = 0; continue; } const i = x / N | 0, u = (x % N) / N, a = j * cols + i, at = ty + (x + cam & 255), leads = x >= ax && x < ax + ore.w ? ore.d[oy + x - ax] : 0, blob = wide[at], big = all[x + AHEAD - leads * 24 - (blob * 70 | 0) + 34];
      let k = Math.max(big, (lit[a] * (1 - u) + lit[a + 1] * u) * (1 - v) + ((lit[a + cols] ?? 0) * (1 - u) + (lit[a + cols + 1] ?? 0) * u) * v); if (leads && k > 0) k = Math.sqrt(k); const near = Math.max(1.12 - (x - left + blob * 60) / 170, .9 - (right - x + blob * 60) / 130); if (near > k) k = near;
      p[o] = DARKS[k < .02 ? 0 : Math.max(0, Math.min(STEPS, (k * (STEPS + .6) + torn[at] * 1.5 - .5) | 0))]; } }
    g.putImageData(d, 0, 0); c.drawImage(g.canvas, 0, -this.up);
  }

  /* ---------- the rails ---------- */
  /** How high the rails lie from dot to dot: they never move. */
  private lay_(q: Tram, up: boolean) { const key = (q.line.face ? 'b' : 'a') + +up; let l = this.heights.get(key); if (!l) { const f = q.line.fork, a = up ? f!.points[0][0] * CELL : q.from, b = up ? f!.points[f!.points.length - 1][0] * CELL : q.to; l = { x0: a, y: Int16Array.from({ length: Math.round(b - a) }, (_, i) => Math.round(q.rail(a + i, up))) }; this.heights.set(key, l); } return l; }
  private rails(w: World, c: CanvasRenderingContext2D, q: Tram) {
    const b = this.box('rail'), cam = Math.round(w.cam); for (const up of q.line.fork ? [true, false] : [false]) {
      const l = this.lay_(q, up), x0 = Math.max(l.x0, cam - 4), x1 = Math.min(l.x0 + l.y.length, cam + W + 4); for (let x = x0; x < x1;) { const y = l.y[x - l.x0], g = up ? undefined : q.line.gaps.find(([a, z]) => x >= a * CELL && x < z * CELL); if (g) { x = g[1] * CELL; continue; } const u = ((x % b[2]) + b[2]) % b[2]; let n = 1; while (x + n < x1 && n < b[2] - u && l.y[x + n - l.x0] === y && !(!up && q.line.gaps.some(([a]) => a * CELL === x + n))) n++; this.put(c, 'rail', x - cam, FEET - y - 2, [u, 0, n, b[3]]); x += n; }
      if (!up) for (const g of q.line.gaps) for (const [e, s] of [[g[0] * CELL, 1], [g[1] * CELL, -1]] as const) { const X = e - cam; if (X < -40 || X > W + 40) continue; const y = FEET - q.rail(e - s) - 2; for (let k = 0; k < 15; k++) this.put(c, 'rail', X + (s > 0 ? k : -k - 1), y + Math.round(k * k * .045), [(40 + k) % b[2], 0, 1, Math.max(3, 6 - (k >> 2))]); for (let k = 0; k < 9; k += 3) this.put(c, 'rail', X + (s > 0 ? k : -k - 3), y + 7 + (k >> 1), [60 + k * 5, 7, 3, 14 - k]); }
    }
  }
  /** What they stand on: crossed legs, and under those the towers that go down into the mist, or on to the rock. */
  private trestles(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w); if (!this.legs) { this.legs = []; for (const q of [r.first, r.second]) for (const up of q.line.fork ? [true, false] : [false]) { const p = up ? q.line.fork!.points : q.line.points, a = p[0][0] + (up ? 5 : 2), b = p[p.length - 1][0] - 1; for (let u = Math.ceil(a / LEGS) * LEGS; u < b; u += LEGS) { if (!up && q.line.gaps.some(([m, n]) => u > m - 3.4 && u < n + 3.4)) continue; const y = q.rail(u * CELL, up); let low = Math.floor(y / CELL) - 1; if (r.land.stone(u, low)) continue; while (low > 100 && !r.land.stone(u, low)) low--; this.legs.push({ x: u * CELL, y, low: (low + 1) * CELL }); } } }
    const b = this.box('legs'), t = this.has('tower') ? this.box('tower') : null; for (const l of this.legs) { const x = Math.round(l.x - w.cam); if (x < -70 || x > W + 70) continue; const y = FEET - Math.round(l.y) + 14; if (t) for (let v = y + b[3] - 8; v < Math.min(H - this.up, FEET - l.low);) { const m = Math.min(t[3], FEET - l.low - v); this.put(c, 'tower', x - (t[2] >> 1), v, [0, 0, t[2], m]); v += m; } this.put(c, 'legs', x - (b[2] >> 1), y, [0, 0, b[2], Math.min(b[3], Math.max(4, FEET - l.low - y))]); }
  }

  /* ---------- the train ---------- */
  private train(w: World, c: CanvasRenderingContext2D, q: Tram, key: string) {
    const X = (x: number) => Math.round(x - w.cam), cb = this.box('car'); this.chased(w, c, q); if (q.s === 'gone' || X(q.front) < -80 || X(q.rear) > W + 80) return;
    for (let i = q.cars - 1; i >= 0; i--) { const m = q.mid(i), a = Math.atan2(q.way(m - 24) - q.way(m + 24), 48), rolls = q.s === 'rolls' && this.time % 13 === i * 4 ? 1 : 0; for (const s of [-22, 23]) this.turn(c, 'wheel', 'wheel', 9, 9, X(m + s), FEET - q.way(m + s) - 8, this.wheels % (Math.PI * 2)); this.turn(c, key + i, 'car', (cb[2] >> 1) - 1, 0, X(m), FEET - q.top(m) - 2 + rolls, a); }
    this.arm(c, X(q.front - 15), FEET - Math.round(q.top(q.front - 15)), q.s === 'stands' ? -.5 : Math.min(.6, -.5 + q.t * .11), key + 'brake', q.s === 'stands');
  }
  /** A lever on its foot. It leans the way it has been struck, and glints as long as it hasn't been. */
  private arm(c: CanvasRenderingContext2D, x: number, y: number, a: number, key: string, shines: boolean) { const f = this.box('foot'); this.put(c, 'foot', x - (f[2] >> 1), y - f[3] + 1); this.turn(c, key, 'arm', 9, 28, x, y - f[3] + 11, a); if (shines && this.time % 96 < 14) this.v.flares.put(c, 'glint', this.time % 96 / 2.6, x + Math.round(Math.sin(a) * 26), y - f[3] + 11 - Math.round(Math.cos(a) * 26), 1, 'amber'); }
  private wayside(w: World, c: CanvasRenderingContext2D, q: Tram, key: string) {
    const X = (x: number) => Math.round(x - w.cam), b = this.box('tub'); const f = q.line.fork; if (f && Math.abs(X(f.lever * CELL) - W / 2) < W / 2 + 40) { this.sways.set(-1, Math.min(1, (this.sways.get(-1) ?? 0) + (q.up ? .12 : 0))); this.arm(c, X(f.lever * CELL), FEET - Math.round(q.rail(f.lever * CELL)) - 1, .55 - (q.up ? this.sways.get(-1)! * 1.1 : 0), key + 'lever', !q.up && q.s === 'rolls' && q.front < f.lever * CELL); }
    for (const [i, u] of q.tubs.entries()) { const x = X(u.x); if (x < -60 || x > W + 60 || u.s === 'gone') continue; if (u.s === 'hangs') { const near = q.holds(u.x) || q.s === 'rolls' && q.front > u.x - 60 && q.front < u.x + 260, sway = Math.round(Math.sin(this.time * .06 + i * 2) * (near ? 4 : 1.6)), foot = FEET - Math.round(q.rail(u.x)) - CAR.high - 14, top = FEET - (u.x < 134 * CELL ? u.x > 112 * CELL ? 192 : 198 : u.x > 206 * CELL ? 178 : 186) * CELL; this.chain(c, x + sway, foot - b[3] + 6, top, sway); this.put(c, 'tub', x + sway - (b[2] >> 1), foot - b[3]); } else this.turn(c, key + 'tub' + i, 'tub', b[2] >> 1, 30, x, FEET - Math.round(u.y) - (u.s === 'lies' ? 15 : 22), u.s === 'lies' ? -1.45 : -Math.min(1.45, u.t * .09)); }
    const k = this.box('block'); for (const p of q.blocks) { const x = X(p.x); if (p.t >= 0 || x < -70 || x > W + 70) continue; this.put(c, 'block', x - (k[2] >> 1), FEET - Math.round(q.rail(p.x)) - k[3] + 5); }
    if (q.line.end === 'buffers') { const x = X(q.to + 16), y = FEET - Math.round(q.rail(q.to)), e = this.box('cross'); if (x > -60 && x < W + 60) { this.put(c, 'cross', x - (e[2] >> 1) + (q.s === 'ends' && q.t < 14 ? (14 - q.t) >> 2 : 0), y - e[3] + 3); } }
  }
  /** The great face. It falls out of the roof, and it slides after them on its lower edge, with its mouth open. */
  private chased(w: World, c: CanvasRenderingContext2D, q: Tram) {
    const e = q.face; if (e.s === 'far' || e.s === 'gone') return; const x = Math.round(e.x - w.cam); if (x < -150 || x > W + 150) return; const breaks = e.s === 'breaks', left = FACE.breaks - e.t, up = breaks ? left > 15 ? 420 : Math.round(1.7 * left * left) : 0; if (breaks && up >= 420) return;
    const y = FEET - Math.round(q.way(e.x) - e.drop) - up, gap = q.rear - e.x - FACE.half, wide = breaks ? .5 : this.snaps < 12 ? 0 : this.reels < 18 ? .1 : Math.max(.16, Math.min(1, 1.1 - gap / 260)) * (.86 + Math.sin(this.time * .35) * .14), lean = breaks ? -.06 : (this.reels < 20 ? -.16 * (1 - this.reels / 20) : .05) + Math.sin(this.time * .5) * .012 + Math.atan2(q.way(e.x - 40) - q.way(e.x + 40), 80), hop = !breaks && this.time % 7 < 2 ? 1 : 0; this.jaws(c, x, y - hop, lean, wide);
  }
  private jaws(c: CanvasRenderingContext2D, x: number, y: number, lean: number, open: number) {
    if (!this.has('skull')) { const b = this.box('face'); this.turn(c, 'face', 'face', b[2] >> 1, b[3], x, y, lean); return; } const s = this.box('skull'), P = JAW, [fx, fy] = [P.foot, s[3] + P.rides]; for (const u of [-46, -24, -2]) this.turn(c, 'wheel', 'wheel', 9, 9, Math.round(x + u * Math.cos(lean) + 9 * Math.sin(lean)), Math.round(y + u * Math.sin(lean) - 9 * Math.cos(lean)), this.wheels % (Math.PI * 2)); // the lower jaw hangs on its hinge and turns by itself
    const cos = Math.cos(lean), sin = Math.sin(lean), at = (u: number, v: number) => [x + (u - fx) * cos - (v - fy) * sin, y + (u - fx) * sin + (v - fy) * cos] as const, [hx, hy] = at(P.hinge[0], P.hinge[1]); if (this.has('throat')) this.turn(c, 'throat', 'throat', fx - P.throat[0], fy - P.throat[1], x, y, lean); this.turn(c, 'jaw', 'jaw', P.hinge[0] - P.jaw[0], P.hinge[1] - P.jaw[1], hx, hy, lean - (1 - open) * P.opens); this.turn(c, 'skull', 'skull', fx, fy, x, y, lean)
  }

  /* ---------- the shaft ---------- */
  /** So much lower the floor hangs there. */
  private hangs(w: World, x: number) { const f = this.rules(w).lift; return f.s === 'lies' ? 0 : f.lean * 9 * (LIFT.x - x) / (LIFT.w / 2); }
  dips(w: World, a: Actor) { const f = this.rules(w).lift; return f.lean > .02 && a.at === f.top && Math.abs(a.x - LIFT.x) < LIFT.w / 2 + 12 ? Math.round(this.hangs(w, a.x)) : 0; }
  private shaft(w: World, c: CanvasRenderingContext2D) {
    const f = this.rules(w).lift, X = (x: number) => Math.round(x - w.cam), left = X(LIFT.x - LIFT.w / 2); if (left > W + 20 || left < -LIFT.w - 60) return; const g = this.box('guide'), roof = FEET - 172 * CELL, low = FEET - 12 * CELL, tile = (x: number, y0: number, y1: number) => { for (let y = low - Math.ceil((low - y0) / g[3]) * g[3]; y < y1; y += g[3]) if (y < H - this.up && y + g[3] > -this.up) this.put(c, 'guide', x, y, [0, 0, g[2], Math.min(g[3], y1 - y)]); };
    for (const s of [-1, 1]) tile(X(LIFT.x + s * (LIFT.w / 2 + 11)) - (g[2] >> 1), roof, low); const y = FEET - Math.round(f.top), t = this.time;
    // what hangs against it goes up as it goes down, on the same wheel
    { const b = this.box('weight'), x = X(LIFT.x + LIFT.w / 2 + 62), v = FEET - Math.round(30 * CELL + (LIFT.from - f.top) * .86); if (f.s !== 'lies') { this.chain(c, x, v - b[3] + 8, roof); this.put(c, 'weight', x - (b[2] >> 1), v - b[3]); } }
    const slices = 8, b = this.box('plate'); for (const [i, k] of f.broke.entries()) { const right = i > 1, x = X(LIFT.x + (right ? 1 : -1) * (LIFT.w / 2 - (i % 2 ? 22 : 8))), dy = Math.round(this.hangs(w, x + w.cam)); if (k < 0) { if (f.s !== 'lies') this.chain(c, x, y + dy - 2, roof); } else if (k < 120 && f.s !== 'hangs' || k < 60) { const end = y + dy - 90 - k * k * .5; this.chain(c, x + Math.round(Math.sin(k * .4) * 9 * Math.exp(-k / 26)), end, roof, Math.sin(k * .4) * 9 * Math.exp(-k / 26)); this.chain(c, x, y + dy, Math.round(y + dy - Math.max(0, 40 - k))); } }
    for (let u = 0; u < b[2]; u += slices) { const x = LIFT.x - b[2] / 2 + u; this.put(c, 'plate', X(x), y - 6 + Math.round(this.hangs(w, x + 4)), [u, 0, Math.min(slices, b[2] - u), b[3]]); }
    const p = this.box('post'); for (const s of [-1, 1] as const) { const x = X(LIFT.x + s * (LIFT.w / 2 - 7)), v = y + 40 - p[3] + Math.round(this.hangs(w, LIFT.x + s * 150)); c.save(); c.translate(x, v); if (s > 0) c.scale(-1, 1); this.put(c, 'post', -(p[2] >> 1), 0); c.restore(); }
    this.arm(c, X(LIFT.brake), y + Math.round(this.hangs(w, LIFT.brake)), f.s === 'hangs' ? -.5 : f.s === 'falls' ? f.bites < 14 ? .75 - f.bites * .06 : -.2 + Math.sin(t * .7) * .08 : .3, 'brake', f.s === 'hangs' || f.s === 'falls' && f.bites > 30); this.moulds(w, c, y);
  }
  /** Iron out of the dark over them. */
  private moulds(w: World, c: CanvasRenderingContext2D, y: number) {
    const f = this.rules(w).lift, b = this.box('coffin'); for (const [i, m] of f.moulds.entries()) { const x = Math.round(m.x - w.cam), foot = y + Math.round(this.hangs(w, m.x)); if (m.s === 'waits' || x < -60 || x > W + 60) continue; const shade = (k: number) => { const g = this.v.ink; for (let u = -Math.round(MOULD.half * k); u <= MOULD.half * k; u++) { const d = Math.abs(u) / (MOULD.half * k + .01); for (let v = 0; v < 4; v++) if (d < .96 - Math.abs(v - 1.4) * .16 + (grain(u * .7, v * 3) - .5) * .2) g.dot(x + u, foot - 3 + v, g.color(TINT.dark)); } g.flush(c); };
      if (m.s === 'warns') shade(.35 + m.t / MOULD.warns * .6); if (m.s === 'falls') { shade(1); this.put(c, 'coffin', x - (b[2] >> 1), FEET - Math.round(m.y) - b[3]); this.chain(c, x, FEET - Math.round(m.y) - b[3] + 6, FEET - Math.round(m.y) - b[3] - 40); } if (m.s === 'stands') this.put(c, 'coffin', x - (b[2] >> 1) + (m.t > MOULD.opens * .4 ? this.time % 3 - 1 : 0), foot - b[3] + 2);
      if (m.s === 'open' && m.t < 900) for (const s of [0, 1] as const) { const h = this.box('half' + s), k = Math.min(1, m.t / 16), a = (s ? 1 : -1) * k * k * 1.36; this.turn(c, `half${i}${s}`, 'half' + s, s ? h[2] - 2 : 2, h[3], x + (s ? 1 : -1) * (h[2] - 3) * (1), foot + 1 - Math.round(k * 2), a); } }
  }

  /* ---------- the dark, and the hall ---------- */
  private iron(w: World, c: CanvasRenderingContext2D) {
    const e = this.rules(w).echoes, X = (x: number) => Math.round(x - w.cam), b = this.box('gong'); for (const g of e.gongs) {
      const x = X(g.at.x), y = FEET - g.at.y, roof = FEET - 27 * CELL, sway = g.t >= 0 ? Math.round(Math.sin(g.t * .24) * 9 * Math.exp(-g.t / 70)) : 0; if (x > -80 && x < W + 80) { for (const s of [-15, 15]) this.chain(c, x + sway + s, y - 60, roof, sway); this.put(c, 'gong', x + sway - (b[2] >> 1), y - 64); if (g.t < 0 && this.time % 110 < 14) this.v.flares.put(c, 'glint', this.time % 110 / 2.6, x + 9, y - 50, 1, 'cold'); }
      const r = g.at.roof; if (!r) continue; const u = X(r.x), k = this.box('weight'); if (u < -120 || u > W + 120) continue; if (g.falls < ROOF.wait) { const left = g.falls < 0 ? 99 : ROOF.wait - g.falls, down = left < 16 ? Math.round((r.top - r.at) * (1 - left / 16) ** 2) : 0, shakes = g.falls > 0 && this.time % 4 < 2 ? 1 : 0; for (const [i, d] of [-34, 34, 0].entries()) { const v = FEET - r.top - (i > 1 ? 22 : 0) + down; if (!down) this.chain(c, u + d + shakes, v - k[3] + 8, roof); this.put(c, 'weight', u + d - (k[2] >> 1) + shakes, v - k[3]); } } else { const n = this.has('heap') ? 'heap' : 'rubble', h = this.box(n); this.put(c, n, u - (h[2] >> 1), FEET - r.at - h[3] + 5); }
    }
  }
  private hall(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), b = r.bowl, X = (x: number) => Math.round(x - w.cam); if (X(HALL.x1) < -80 || X(HALL.x0) > W + 80 || this.up > 40 * CELL) return; if (this.has('anvil')) { const a = this.box('anvil'); for (const [x, flip] of [[150.5, false], [173.5, true]] as const) { c.save(); c.translate(X(x * CELL), FEET - 15 * CELL - 3); if (flip) c.scale(-1, 1); this.put(c, 'anvil', -(a[2] >> 1), 0); c.restore(); } }
    if (!this.has('crucible')) return; const k = this.box('crucible'), lean = -Math.asin(Math.max(-.9, Math.min(.9, b.sway / BOWL.rope))), foot = FEET - Math.round(b.foot), x = X(b.mid); // it hangs from one point high up in the vault, and stands the way its chain stands
    const top = FEET - Math.round(b.at + BOWL.hangs + BOWL.rope), n = 40; for (let i = 0; i < n; i++) { const y = foot - k[3] + 10 - i * 17; if (y < top || y < -this.up - 20) break; const q = X(b.x + b.sway * (y - top) / (foot - top)); this.put(c, 'chain', q - (this.box('chain')[2] >> 1), y - 17, [0, (this.box('chain')[3] - 17) % this.box('chain')[3], this.box('chain')[2], 18]); } this.turn(c, 'crucible', 'crucible', k[2] >> 1, k[3], x, foot, lean);
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g, r = this.rules(w); this.up = Math.round(r.land.high); const high = this.up > 80 * CELL; if (high) this.trestles(w, c); this.chains(w, c); if (this.up < 175 * CELL) this.galleries(w, c);
    this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.frames(w, c); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); if (high) { this.sleeps(w, c); for (const [k, q] of [['a', r.first], ['b', r.second]] as const) { this.wayside(w, c, q, k); this.train(w, c, q, k); this.rails(w, c, q); } }
    this.shaft(w, c); const burns = high || r.hearths.all.some((f, i) => r.hearths.lit[i] >= 0 && Math.abs(f.x * CELL - w.cam - W / 2) < W * .75); if (!burns) this.hearths(w, c); if (!high) { this.iron(w, c); this.hall(w, c); this.hush(w, c); } this.flying(w, c); if (burns) this.hearths(w, c); this.stars(w, c); this.rings(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** The galleries' railings stand behind whoever waits there. */
  private galleries(w: World, c: CanvasRenderingContext2D) { if (!this.has('gangway')) return; const b = this.box('gangway'); for (const [x0, x1, y] of [[288, 293, 128], [314, 320, 117], [288, 291, 108], [314, 320, 100]] as const) { const x = Math.round(x0 * CELL - w.cam), m = Math.min(b[2], (x1 - x0) * CELL); if (x < W && x > -160) this.put(c, 'gangway', x, FEET - y * CELL - 34, [x0 > 300 ? b[2] - m : 0, 0, m, Math.min(b[3], 40)]); } }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { if (!this.has(n)) return; const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  private chains(w: World, c: CanvasRenderingContext2D) { for (const [x0, x1, y, roof] of HUNG) for (const x of [x0 * CELL + 8, x1 * CELL - 8]) { const u = Math.round(x - w.cam); if (u > -8 && u < W + 8) this.chain(c, u, FEET - y * CELL + 2, FEET - roof * CELL); } }
  /** A frame of timber where the mountain has been cut open. */
  private frames(w: World, c: CanvasRenderingContext2D) { const g = this.box('guide'); for (const [x, y0, y1] of FRAMES) { const u = Math.round(x * CELL - w.cam) - (g[2] >> 1); if (u < -20 || u > W + 20) continue; for (let y = FEET - y1 * CELL - 8; y < FEET - y0 * CELL + 10; y += g[3]) if (y < H - this.up && y + g[3] > -this.up) this.put(c, 'guide', u, y, [0, 0, g[2], Math.min(g[3], FEET - y0 * CELL + 10 - y)]); } }
  /** It has fallen into the mountain with him. There it lies with closed eyes. */
  private sleeps(w: World, c: CanvasRenderingContext2D) { const x = Math.round(3.4 * CELL - w.cam); if (x < -160) return; const b = this.box('face'), n = this.has('heap') ? 'heap' : 'rubble'; if (this.rules(w).second.face.s === 'far') this.turn(c, 'sleeps', 'face', b[2] >> 1, b[3], x + 8, FEET - 186 * CELL + 14, -.2); const h = this.box(n); this.put(c, n, x - (h[2] >> 1) + 6, FEET - 186 * CELL - h[3] + 5); }
  private flying(w: World, c: CanvasRenderingContext2D) { for (const q of this.bits) { const b = this.box(q.n); let t = this.turns.get(q.key); if (!t) this.turns.set(q.key, t = new Turned(() => this.sheet, [b[0] + q.part[0], b[1] + q.part[1], q.part[2], q.part[3]], [q.part[2] >> 1, q.part[3] >> 1])); const m = t.at(q.a); c.drawImage(m.im, Math.round(q.x - w.cam) - m.x, Math.round(q.y) - m.y); } }

  /* ---------- in front ---------- */
  /** The fire on whoever is near it: from what hangs between the two of them, from the mouth behind him, and from the lamps. */
  protected fire(w: World, a: Actor, n: number): readonly [number, number] | null {
    const r = this.rules(w); let k = 0, side = 1; if (n === 5) { const d = r.bowl.mid - a.x; k = Math.max(.24, .95 - Math.abs(d) / 330); side = d > 0 ? 1 : -1; } if (n === 2 && r.second.face.s === 'comes') { const d = r.second.face.x + FACE.half - a.x; k = Math.max(0, .95 - Math.abs(d) / 230); side = d > 0 ? 1 : -1; }
    for (const [name, x, y] of THINGS) if (name === 'lamp') { const d = x * CELL - a.x; if (Math.abs(d) > 90 || Math.abs(y * CELL - a.at!) > 60) continue; const q = .7 * (1 - Math.abs(d) / 90); if (q > k) { k = q; side = d > 0 ? 1 : -1; } } return k > .05 ? [k * side, k * .7] : null;
  }
  over(w: World) { const c = this.v.g, r = this.rules(w); if (r.part === 'counts' || r.part === 'dark') { const x = r.bowl.mid - w.cam; if (Math.abs(x - W / 2) < W / 2 + 80) cast(c, 'fire', x, FEET - HALL.at, 90, 18, .5); } const e = r.second.face; if (e.s === 'comes') { const x = e.x + FACE.half - w.cam; if (x > -80 && x < W + 80) cast(c, 'fire', x, FEET - r.second.way(e.x + FACE.half), 60, 12, .5); } }
  private pressed = 0; private braked = 0;
  /** The key for his blade at the first brake, and where the floor falls and there is nothing left but the brake. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.hp <= 0) return null; if (r.first.s === 'stands' && r.first.aboard && h.y <= 0) return ++this.pressed > 30 && this.pressed < 540 ? { keys: ['blade'], now: true } : null; this.pressed = 0;
    if (r.lift.s === 'falls' && r.lift.blows < 1 && h.y <= 0) return ++this.braked > 14 ? { keys: ['blade'], now: true } : null; this.braked = 0; return null;
  }
  front(w: World) { this.shafts(w); if (this.up < 80 * CELL) return; const c = this.v.g; for (const [x, name, hangs] of NEAR) { if (!this.has(name)) continue; const b = this.box(name), at = Math.round((x - w.cam) * 1.6); if (at > -b[2] && at < W) this.put(c, name, at, hangs ? -16 : H - b[3] + (name === 'near0' ? 92 : 34)); } }
}
interface Leg { readonly x: number; readonly y: number; readonly low: number }
interface Bit { readonly n: string; readonly part: readonly [number, number, number, number]; x: number; y: number; readonly vx: number; vy: number; a: number; readonly va: number; t: number; readonly key: string }
/** The great face from the side: where its foot is, where the jaw hangs in it, where the jaw's picture and the throat's lie in the skull's, and how far it opens. */
/** Which dot of the great face stands over the rail and where its jaw hangs, all in the dots of the painting, in which it is open as wide as it goes; and by how much it shuts. How high it rides on its wheels. */
const JAW = { foot: 64, hinge: [63, 109], jaw: [62, 99], throat: [58, 82], opens: .48, rides: 13 } as const;
/** From the dark to the light, in steps. */
const DARKS = Array.from({ length: STEPS + 1 }, (_, i) => Math.round(255 * HUSH * (1 - i / STEPS) ** 1.15));
/** Uneven like split stone: the light ends in torn edges. */
/** Broad blots, and where in the picture the ore runs: 0 to 3, the brighter the further ahead. */
const noise2 = () => { const t = new Float32Array(65536), at = (x: number, y: number, n: number) => { const u = x / n, v = y / n, i = Math.floor(u), j = Math.floor(v), m = 256 / n, g = (a: number, b: number) => grain((a % m) * 5.3 + n, (b % m) * 9.1), s = (q: number) => q * q * (3 - 2 * q), fu = s(u - i), fv = s(v - j); return (g(i, j) * (1 - fu) + g(i + 1, j) * fu) * (1 - fv) + (g(i, j + 1) * (1 - fu) + g(i + 1, j + 1) * fu) * fv; }; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) t[y * 256 + x] = at(x, y, 64) * .5 + at(x, y, 32) * .3 + at(x, y, 8) * .2; return t; };
const veins = (im: CanvasImageSource & { width: number; height: number }) => { const w = im.width / FINE, h = im.height / FINE, g = sheet(w, h); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, w, h); const p = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) { const l = p[i * 4] * .3 + p[i * 4 + 1] * .6 + p[i * 4 + 2] * .1; d[i] = l > 150 ? 3 : l > 105 ? 2 : l > 84 ? 1 : 0; } return { w, d }; };
const noise = () => { const t = new Float32Array(65536); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const e = (n: number, m: number) => Math.sin(n / 256 * Math.PI * 2 * m); t[y * 256 + x] = Math.max(0, Math.min(1, grain(Math.floor((x + e(y, 3) * 5) / 3) * 1.9, Math.floor(y / 2) * 2.7) * .7 + grain(x * .11, y * .13) * .4)); } return t; };
