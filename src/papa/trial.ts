// Three ways his blows can look, to be laid beside each other while one plays: as they are; with what another hand drew into his sheet, blades out of the ground where he comes down, sand behind the sword he drags, a ray when he turns a blow aside;
// and out of three sheets of effects lightning, cold steel, blood and smoke. Key 8 goes from one to the next, in the browser only (main.ts). What isn't chosen goes again, and this page with it.
// Here too everything stands on whole dots, in flat colours, and falls to pieces instead of fading.
import { onWater } from './brine';
import { grain } from './ink';
import { FLAME, GROUND, LIGHTS, type Glow } from './strokes';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const TOP = STREET.top;
const SAND = ['#f0d493', '#cf9f56', '#93663a'] as const;
/** Light to dark: lightning, blood, and what is left when it is over. */
export const FROST = ['#ffffff', '#dcebf5', '#a9c3d6', '#6f8ba3', '#3f5468'] as const, SMOKE = ['#8a8790', '#5e5c66', '#3d3c45'] as const;
/** His own light in the third way, in the place of the six tones of the flame: white steel with a rim of blood. Where the blade goes round there is much of the fifth, and it has to be darker. */
export const STEEL = ['#ffffff', '#dcebf5', '#a9c3d6', '#6f8ba3', '#a81a22', '#5e0c14'] as const, ROUND = ['#ffffff', '#dcebf5', '#a9c3d6', '#a81a22', '#5e0c14', '#38080e'] as const;
const light = (pic: string) => LIGHTS.find(s => s.l.includes(pic))!, CUT = light('C12'), FALL = light('C32'), RING = light('C51'), BEAM = light('A35'), STAR = light('U42'), THRUST = light('D71');

/** One picture after the other, and for how many ticks each is seen. */
type Row = readonly (readonly [pic: string, ticks: number])[];
export const ROWS = {
  /** Out of the sky into the ground where he comes down. */
  smite: [['smite2', 1], ['smite3', 2], ['smite4', 6], ['slam4', 4], ['slam5', 5], ['slam6', 6], ['slam7', 8], ['slam8', 8]],
  /** And into whoever he has gone through more than once. */
  bolt: [['smite1', 1], ['smite2', 2], ['smite3', 2], ['smite4', 3], ['smite5', 5], ['smite6', 6], ['smite7', 7], ['smite8', 6]],
  /** The heaviest blow into the ground, and the one that ends the four. */
  slam: [['slam2', 2], ['slam3', 5], ['slam4', 4], ['slam5', 5], ['slam6', 6], ['slam7', 8], ['slam8', 8]], quake: [['slam1', 2], ['slam4', 4], ['slam5', 5], ['slam8', 9]],
  /** Steel on steel. */
  clash: [['clash1', 2], ['clash2', 3], ['clash3', 4], ['clash4', 3], ['clash5', 4], ['clash6', 6], ['clash7', 4], ['clash8', 4]],
  /** The point of the sword, where he comes out of the lightning. */
  cone: [['cone2', 2], ['cone3', 3], ['cone4', 3], ['cone5', 4], ['cone6', 6], ['cone7', 6], ['cone8', 5]],
  /** He rolls: something red tears itself out of him, and smoke stays. */
  mist: [['mist3', 5], ['mist5', 5], ['mist6', 6], ['mist7', 7], ['mist8', 6]],
  /** The last blow. */
  death: [['mortal1', 2], ['mortal3', 5], ['mortal4', 4], ['mortal6', 6], ['mortal7', 7], ['mortal8', 5]],
  dust: [['slash7', 8], ['slash8', 7]],
} satisfies Record<string, Row>;
/** Which picture of the sheet hangs in the place of his own light, drawing by drawing of it: how many of them each lasts, where its middle is, and whether it is turned upside down, for the cut that rises. */
const ARCS = [[CUT, [['arc1', 1], ['arc3', 1], ['slash3', 4], ['slash4', 4], ['slash5', 5], ['slash6', 6]], 9, -50, true], [FALL, [['arc2', 1], ['slash3', 3], ['slash4', 3], ['slash5', 4], ['slash6', 5]], 13, -36, false]] as const;

/** Something drawn that has begun. `low`: behind whoever stands there. `of`: for the first ticks it goes with him. */
interface Burst { row: Row; x: number; y: number; face: 1 | -1; age: number; low: boolean; seed: number; of?: Actor; stays?: number; lift?: number }
interface Fan { x: number; y: number; age: number; seed: number }
interface Ray { x: number; y: number; face: 1 | -1; age: number; seed: number }
interface Crumb { x: number; y: number; vx: number; vy: number; floor: number; age: number; life: number; big: boolean; tone: string }
interface Heap { x: number; y: number; age: number; high: number }
interface Shape { pic: string; x: number; y: number; face: 1 | -1; age: number; seed: number }
type Box = readonly [x: number, y: number, w: number, h: number, ax: number, ay: number, tx?: number, wide?: number];
/** How many blades come out of the ground, how far out they stand, and after how many ticks they break. */
const BLADES = 46, WIDE = 52, BREAKS = 9, GONE = 26, RAY = 11, HEAP = 26, SCAR = 90;
/** The point of the sword he drags behind him, from his feet: where it touches the ground. */
const DRAGS = [-47, -4] as const;

export class Trials {
  /** 0: as it is. 1: what the other hand drew. 2: lightning, steel and blood. */
  set: 0 | 1 | 2 = 0;
  /** What one hears of it besides: which sound, where, how loud. Whoever plays them takes them out (main.ts). */
  said: [name: string, x: number, level: number][] = [];
  private bursts: Burst[] = []; private fans: Fan[] = []; private rays: Ray[] = []; private crumbs: Crumb[] = []; private heaps: Heap[] = []; private shapes: Shape[] = []; private n = 0; private time = 0;
  private arc: number[] | null = null; private im: HTMLImageElement | null = null; private boxes: Record<string, Box> = {}; private asked = false;
  constructor(private v: View, private art: string) {}
  fresh() { this.bursts = []; this.fans = []; this.rays = []; this.crumbs = []; this.heaps = []; this.shapes = []; this.arc = null; this.said = []; }
  /** The sheet is fetched when it is first wanted. */
  private async fetch() {
    if (this.asked) return; this.asked = true; const im = new Image(); await Promise.all([new Promise<void>((ok, no) => { im.onload = () => ok(); im.onerror = () => no(new Error('picture missing: trial')); im.src = this.art + 'trial.webp'; }), fetch(this.art + 'trial.json').then(r => r.json()).then((j: Record<string, Box>) => { this.boxes = j; })]); this.im = im;
  }
  /** The next way, and it shows itself around him. */
  next(w: World) {
    this.set = (this.set + 1) % 3 as 0 | 1 | 2; this.fresh(); const h = w.hero, y = TOP + h.z; void this.fetch().then(() => { if (this.set === 2) this.starts('slam', h.x, y, h.face, true); });
    if (this.set === 1) this.fans.push({ x: h.x, y, age: 0, seed: ++this.n }); if (!this.set) for (const f of [1, -1] as const) this.v.strokes.puff(h.x - f * 4, h.z, f);
  }

  private starts(row: keyof typeof ROWS, x: number, y: number, face: 1 | -1 = 1, low = false, more: Partial<Burst> = {}) { this.bursts.push({ row: ROWS[row], x, y, face, age: 0, low, seed: ++this.n * 7.3 % 61, ...more }); }
  /** Something of his that one also hears. */
  cue(name: string, a: Actor, y: number) {
    if (!this.set || a.who !== 'hero') return; const ahead = (n: number) => a.x + a.face * n;
    if (this.set === 1) { if (name === 'ground' && a.move === 'crash') this.fans.push({ x: a.x, y, age: 0, seed: ++this.n }); if (name === 'block') this.rays.push({ x: ahead(24), y: y - 49, face: a.face, age: 0, seed: ++this.n }); return; }
    if (name === 'ground') {
      if (a.move === 'crash') { this.starts('smite', a.x, y, a.face, true); this.said.push(['fthunder', a.x, .7], ['fcrack', a.x, .5]); } else if (a.move === 'slam') { this.starts('slam', ahead(28), y, a.face, true); this.said.push(['fthunder', a.x, .7]); }
      else if (a.move === 'cut4' || a.move === 'dash') { this.starts('quake', ahead(a.move === 'dash' ? 56 : 28), y, a.face); this.said.push(['fcrack', a.x, .5]); }
    }
    if (name === 'bites') this.starts('dust', ahead(34), y, a.face, true, { age: -6 });
    if (name === 'roll') this.starts('mist', a.x, y, a.face, true, { of: a, stays: 5 });
  }
  /** He has struck somebody. True if this shows it, and the usual star needn't. */
  hits(b: Extract<Beat, { k: 'spark' }>, w: World): boolean {
    if (this.set !== 2) return false; const y = TOP + b.z - b.y; if (b.kind === 'iron') { this.starts('clash', b.x, y - 12, b.dir < 0 ? -1 : 1); this.said.push(['zap', b.x, .5]); return true; }
    if (!w.actors.some(a => a !== w.hero && a.hp <= 0 && Math.abs(a.x - b.x) < 46 && Math.abs(a.z - b.z) < 20)) return false; const way = b.dir < 0 ? -1 : 1, x = b.x + way * 24; if (!this.bursts.some(p => p.row === ROWS.death && p.age < 3 && Math.abs(p.x - x) < 70)) this.starts('death', x, y, way, true); return true;
  }
  /** He comes out of the lightning: the point of his sword is the first of him. */
  arrives(b: Extract<Beat, { k: 'flit' }>) { if (this.set !== 2 || b.n === undefined) return; const g = TOP + (b.toZ ?? b.z), dir = b.to < b.x ? -1 : 1; if (b.n === 1 && (b.toY ?? b.y) < 40) this.starts('cone', b.to + dir * 80, g - 38, dir, true, { age: -3 }); }
  smites(x: number, y: number) { this.starts('bolt', x, y); }

  tick(w: World) {
    this.time++; if (!this.set) return; const h = w.hero, s = w.now(h);
    const held = h.freeze > 0 && this.time % 3 > 0; if (!held) this.bursts = this.bursts.filter(b => { b.age++; if (b.of && b.age <= (b.stays ?? 0)) b.x = b.of.x; return b.age < b.row.reduce((n, r) => n + r[1], 0); }); this.fans = this.fans.filter(f => ++f.age < GONE); this.rays = this.rays.filter(r => ++r.age < RAY); this.shapes = this.shapes.filter(s => ++s.age < 17);
    this.crumbs = this.crumbs.filter(c => { c.x += c.vx; c.y += c.vy; c.vy += .13; if (c.y > c.floor) { c.y = c.floor; c.vy = 0; c.vx *= .5; } return ++c.age < c.life; }); this.heaps = this.heaps.filter(p => ++p.age < SCAR);
    if (this.set === 1 && h.who === 'hero' && !s.gone && !h.freeze && h.y === 0 && w.arm === 'sword' && this.v.shows(h, w).startsWith('W') && h.move === 'walk') this.drags(w, h);
    if (this.set === 2 && h.move === 'roll' && !h.freeze && this.time % 3 === 0) this.shapes.push({ pic: this.v.shows(h, w), x: h.x, y: TOP + h.z - h.y, face: h.face, age: 0, seed: ++this.n * 3.7 % 61 });
    if (this.time % 4 === 0) { const full = this.set === 2 && w.rage >= 100 && !w.great && h.who === 'hero' && w.arm === 'sword' && !h.freeze && /^(idle|walk|run|guard|hold)$/.test(h.move), a = full && this.v.steel(w), b = a && this.v.steel(w); this.arc = a && b ? [...a, ...b, ++this.n * 5.3 % 61] : null; }
  }
  /** All his rage is there: lightning runs along the blade until he uses it. */
  private charged(w: World) {
    if (!this.arc) return; const h = w.hero, [ax, ay, bx, by, s] = this.arc, x = Math.round(h.x - w.cam), y = Math.round(TOP + h.z - h.y), f = h.face, a = grain(s, 3.3) * 6.3, far = 9 + grain(3.3, s) * 12; this.v.levin.crack([x + f * ax, y + ay - 2], [x + f * bx, y + by + 1], 1, FROST[0], s); this.v.levin.crack([x + f * bx, y + by], [x + f * bx + Math.cos(a) * far, y + by + Math.sin(a) * far], 1, grain(s, s) > .6 ? '#e23b36' : FROST[1], s + 7);
  }
  /** The point of the sword on the stones: sand and pebbles fly up behind it, a low wall of them stays for a moment, and a scratch for a while. */
  private drags(w: World, h: Actor) {
    const x = h.x + h.face * DRAGS[0], y = TOP + h.z + DRAGS[1], wet = onWater(w.place), r = Math.random; this.heaps.push({ x, y, age: 0, high: wet ? 2 + r() * 2 : 4 + r() * 5 });
    for (let k = this.time % 2 ? 2 : 3 + r() * 3; k > 0; k--) this.crumbs.push({ x: x - h.face * r() * 6, y: y - 1, vx: -h.face * (.2 + r() * 1.9), vy: -.7 - r() * r() * 2.7, floor: y + r() * 3 - 1, age: 0, life: 18 + r() * 20, big: r() < .4, tone: (wet ? GROUND.sea : SAND)[r() < .3 ? 0 : r() < .6 ? 1 : 2] });
    if (!wet && this.time % 7 === 0) for (let k = 0; k < 3; k++) this.crumbs.push({ x, y: y - 1, vx: -h.face * (.8 + r() * 1.8), vy: -.6 - r() * 1.6, floor: 999, age: 0, life: 7 + r() * 7, big: false, tone: r() < .5 ? '#ffe2a4' : '#ff9a3c' });
  }

  /** On the ground and behind whoever stands there. */
  under(w: World) {
    if (!this.set) return; const cam = w.cam, i = this.v.ink;
    for (const p of this.heaps) { const x = Math.round(p.x - cam), y = Math.round(p.y), sea = onWater(w.place), g = sea ? GROUND.sea : SAND, deep = GROUND[this.v.earth][3]; if (x < -2 || x > 642) continue; if (!sea && grain(p.x * .31, 4.4) > p.age / SCAR * 1.05 - .1) { i.dot(x, y, i.color(deep)); i.dot(x + 1, y, i.color(deep)); } if (p.age >= HEAP) continue; const high = Math.round(p.high * (1 - p.age / HEAP)); for (let v = 0; v < high; v++) for (let u = 0; u < 2; u++) i.dot(x + u, y - v, i.color(g[v >= high - 1 ? 0 : v > 0 ? 1 : 2])); }
    for (const f of this.fans) this.fan(f, cam, true); for (const s of this.shapes) this.shape(s, cam); i.flush(this.v.g); for (const b of this.bursts) if (b.low) this.burst(b, cam);
  }
  /** In front of them all. */
  over(w: World) {
    if (!this.set) return; const cam = w.cam, i = this.v.ink; for (const f of this.fans) this.fan(f, cam, false); for (const r of this.rays) this.ray(r, cam); this.charged(w);
    for (const c of this.crumbs) { const x = Math.round(c.x - cam), y = Math.round(c.y), n = i.color(c.tone); i.dot(x, y, n); if (c.big) { i.dot(x + 1, y, n); i.dot(x, y - 1, n); i.dot(x + 1, y - 1, n); } } i.flush(this.v.g); for (const b of this.bursts) if (!b.low) this.burst(b, cam);
  }
  /** One of his own lights is about to be drawn. True if another one hangs in its place. */
  takes(g: Glow, cam: number): boolean {
    if (this.set !== 2 || !this.im) return false; if (g.of === STAR || g.of === BEAM || g.of === THRUST && g.i >= THRUST.l.indexOf('D71')) return true;
    const arc = ARCS.find(a => a[0] === g.of); if (!arc) return false; let k = g.i; for (const [pic, n] of arc[1]) if ((k -= n) < 0) { this.pic(pic, g.x - cam + g.face * arc[2], TOP + g.z - g.y + arc[3], g.face, arc[4]); break; } return true;
  }
  /** One of his own lights has been drawn. The star of the other hand is round: a small sun sits in it. */
  tops(g: Glow, cam: number) { if (this.set === 2 && g.of === RING && g.i > 3 && g.i < 16) this.sparks(g, cam); if (this.set === 1 && g.of === STAR && g.i < 5) this.sun(Math.round(g.x - cam) + g.face * [12, 14, 15, 15, 15][g.i], Math.round(TOP + g.z - g.y) - [47, 48, 50, 50, 50][g.i], g.i); }
  /** The tones his own light has now, if they aren't his. */
  tones(g: Glow): readonly string[] | undefined { return this.set === 2 ? g.of === RING ? ROUND : STEEL : undefined; }

  private pic(name: string, x: number, y: number, face: 1 | -1, flip = false) { const b = this.boxes[name], c = this.v.g; if (!b || !this.im) return; c.save(); c.translate(Math.round(x), Math.round(y)); if (face < 0 || flip) c.scale(face, flip ? -1 : 1); c.drawImage(this.im, b[0], b[1], b[2], b[3], -b[4], -b[5], b[2], b[3]); c.restore(); }
  private burst(b: Burst, cam: number) {
    if (b.age < 0) return; let t = b.age, k = 0; while (t >= b.row[k][1]) t -= b.row[k++][1]; const name = b.row[k][0], f = this.boxes[name], x = b.x - cam; if (x < -200 || x > 840 || !f) return;
    if (f[7]) { this.column(Math.round(x) + b.face * f[6]!, Math.round(b.y) - f[5], f[7], b.seed + k * 5.1); this.v.ink.flush(this.v.g); } this.pic(name, x, b.y, b.face);
  }
  /** What the sheet cut off: from the upper end of the picture on up into the sky, crooked, white inside and steel outside, with arms. */
  private column(x: number, y: number, wide: number, seed: number) {
    const i = this.v.ink, c = FROST.map(s => i.color(s)), at: [number, number][] = [[x, y + 2]]; for (let v = y, k = 0; v > -30; k++) { v -= 11 + grain(k * 3.3, seed) * 20; at.push([at[k][0] + (k % 2 ? 1 : -1) * (3 + grain(seed, k * 2.1) * 13) + (grain(k, seed + 9) - .5) * 4, v]); }
    const rim = wide > 7 ? 2 : 1; for (let k = 1; k < at.length; k++) { const [ax, ay] = at[k - 1], [bx, by] = at[k]; for (let v = Math.round(ay); v > by; v--) { const m = ax + (bx - ax) * (ay - v) / (ay - by), half = wide / 2 * (.86 + grain(v * .21, seed) * .3); for (let u = Math.round(m - half - rim); u <= m + half + rim; u++) { const d = half + rim - Math.abs(u - m); i.dot(u, v, c[d < 1 ? 3 : d < rim ? 2 : d < rim + 1.2 ? 1 : 0]); } } }
    for (let k = 1; k < at.length - 1; k++) if (grain(k * 7.7, seed) > .35) { const side = at[k][0] > at[k - 1][0] ? 1 : -1, far = 14 + grain(seed, k) * 26; this.v.levin.crack([at[k][0], at[k][1]], [at[k][0] + side * far, at[k][1] + 10 + grain(k, seed) * 22], wide > 7 ? 2 : 1, FROST[wide > 7 ? 1 : 2], seed + k); }
  }
  /** Small lightning runs along the blade's way around him. */
  private sparks(g: Glow, cam: number) {
    const q = g.i >> 1, x = g.x - cam - g.face * 4, y = TOP + g.z - g.y - 36; for (let k = 0; k < 4; k++) { const a = grain(q * 3.1 + k * 7.7, 2.2) * 6.3, b = a + .5 + grain(k, q) * .5, r = g.i < 8 ? 1 : 1.12; this.v.levin.crack([x + Math.cos(a) * 80 * r, y + Math.sin(a) * 19 * r], [x + Math.cos(b) * 88 * r, y + Math.sin(b) * 24 * r], g.i < 6 ? 2 : 1, FROST[k % 2], q * 4.1 + k); }
    this.v.ink.flush(this.v.g);
  }
  /** His own shape in smoke, where he was a moment ago. It is torn off in strips, against the way he goes. */
  private shape(s: Shape, cam: number) {
    const v = this.v, c = v.g, f = v.box('hero', s.pic); if (!f) return; const x = Math.round(s.x - cam), y = Math.round(s.y), tone = SMOKE[s.age < 4 ? 1 : 2]; if (x < -80 || x > 720) return; if (s.age < 3) { v.sprite('hero', s.pic, x, y, s.face, tone); return; }
    const top = Math.round(y - f[5] / 2), high = f[3] / 2; for (let k = 0; k * 2 < high; k++) { if (grain(k * 1.37, s.seed) < (s.age - 5) / 10) continue; c.save(); c.beginPath(); c.rect(-40, top + k * 2, 720, 2); c.clip(); v.sprite('hero', s.pic, x - s.face * Math.round(Math.pow(s.age - 2, 1.25) * grain(k * 2.71, s.seed) * .9), y, s.face, tone, c); c.restore(); }
  }

  /** Blades out of the ground, all of them away from him: white for a moment, then red, then dark, and then they break. Every other one stands behind him. */
  private fan(f: Fan, cam: number, back: boolean) {
    const i = this.v.ink, C = FLAME.map(s => i.color(s)), y0 = Math.round(f.y), x0 = f.x - cam; if (x0 < -160 || x0 > 800) return;
    for (let k = 0; k < BLADES; k++) {
      const u = (k + .5) / BLADES * 2 - 1, r = (n: number) => grain(k * 2.37 + n * 5.3, f.seed * 3.1 + n * 1.7), side = u + (r(1) - .5) * .1, near = k % 3 === 0 && Math.abs(side) > .44; if (near === back) continue;
      const t = f.age - Math.abs(side) * 2.2; if (t < 0) continue; const lean = side * 1.16 + (r(3) - .5) * .3, ux = Math.sin(lean), uy = -Math.cos(lean), bx = x0 + side * WIDE, by = y0 + (back ? -1 - r(2) * 6 : 1 + r(2) * 4);
      const long = (26 + Math.pow(r(4), 1.5) * 86) * (near ? .7 : 1) * [.55, .92, 1.07][Math.min(2, Math.floor(t))], wide = 1.3 + r(5) * 1.7, over = BREAKS + r(6) * 4, q = Math.max(0, (t - over) / (GONE - over - 3)), dark = t < 1 ? 0 : t < 2.6 ? 1 : (near ? 3 : 4) - (r(7) > (near ? .8 : .55) ? 1 : 0) + (q > .35 ? 1 : 0);
      for (let s = 0; s < long; s += .7) {
        const p = s / long, piece = Math.floor(s / 7), g = grain(piece * 3.1 + k * .77, f.seed + 2.2); if (q && (g < q * 1.2 || p < q * .55)) continue; const half = wide * (1 - p) + .3, off = q * (3 + g * 9), down = q * q * (6 + g * 14), x = bx + ux * (s + off), y = by + uy * (s + off) + down; if (y > by + 1) continue;
        for (let v = -half; v <= half; v += .7) i.dot(Math.round(x - uy * v), Math.round(y + ux * v), C[Math.min(5, dark + (v < -half + .8 && half > .9 ? -1 : v > half - .9 && half > 1.2 ? 1 : 0) + (p > .8 && t > 2.6 ? 1 : 0))] ?? C[0]);
      }
    }
  }
  /** What he has turned aside goes on without him, as thin as a hair. */
  private ray(r: Ray, cam: number) {
    const i = this.v.ink, C = FLAME.map(s => i.color(s)), t = r.age, x0 = Math.round(r.x - cam), y = Math.round(r.y), long = t < 1 ? 58 : 94; for (let s = 0; s < long; s++) { const u = s / long; if (t > 4 && (grain(Math.floor(s / 6) * 2.7, r.seed) < (t - 4) * .16 || u < (t - 4) * .09)) continue; const x = x0 + r.face * (s + (t > 4 ? (t - 4) * 2 : 0)), half = t < 5 ? u < .3 ? 1 : 0 : 0; for (let v = -half; v <= half; v++) i.dot(x, y + v, C[v ? 3 : t < 2 ? 0 : u < .45 ? 1 : u < .8 ? 2 : 3]); if (!half && u < .7 && t < 4) i.dot(x, y + 1, C[3]); }
  }
  /** The middle of it: white, with a torn rim. Then it is eaten away from the inside. */
  private sun(x: number, y: number, k: number) {
    const i = this.v.ink, C = FLAME.map(s => i.color(s)), R = [8, 15, 17, 18, 18][k], hole = [0, 0, 0, 9, 14][k]; for (let v = -R - 4; v <= R + 4; v++) for (let u = -R - 4; u <= R + 4; u++) { const d = Math.hypot(u, v), a = Math.atan2(v, u), edge = R * (.78 + grain(a * 2.6 + 9, k + 3) * .4), in2 = hole * (.6 + grain(a * 1.9 + 4, k + 7) * .9); if (d > edge || d < in2) continue; i.dot(x + u, y + v, C[d > edge - 1.4 ? 2 : d > edge * .74 ? 1 : 0]); } i.flush(this.v.g);
  }
}
