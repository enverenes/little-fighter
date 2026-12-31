// What the marsh looks like (marsh.ts): the last light behind it, reeds in rows, a hut on posts, the tree and what hangs in it, still water with all of it once more upside down, and the dark in which somebody else has a light.
import { CANE, MAT, type Cane } from './canes';
import { FINE, grain, patch } from './ink';
import { CELL } from './land';
import { FEET, H, Scape, sheet, W, type Part, type Pool, type Tint } from './scape';
import { BOAT, DARK, GAPS, HEARTHS, LOADS, POST, RINGS as HUNG, ROTTEN, SEA, STARS, TREE, type Marsh } from './marsh';
import { Turned } from './turn';
import type { Lit } from './dress';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The colours of a marsh when the sun has just gone. */
const TINT: Tint = {
  name: 'marsh', dark: '#070b09', shade: 'rgba(7,11,9,.55)', chip: ['#232c22', '#8d9160'], grit: ['#6b6f4a', '#454c36', '#232c22'], dirt: ['#7d8056', '#4c5239', '#262e23'], wood: ['#8d8a5c', '#5b5b40', '#2f3428'], drops: ['#e9e6a8', '#6f7a52'],
  air: [214, 214, 150], dust: ['#f0ec9e', '#8d8c4e'], hue: ['#ddd89a', '#8fb7a4'], sky: '#aeb184', rim: '#e4e0a0', fire: '#a9e4cf',
  sea: ['#0c1410', 'rgba(9,15,12,.84)', '#e9e6a8', '#7a8458', '#5c6748', '#3c4836'], skin: ['rgba(9,15,12,.5)', '#e9e6a8', '#8d9566', '#46523d', '#aeb07a', '#6d7754'],
};
/** Where the last light stands over the horizon when he begins, how far it goes along with him, and how strong it is on him. */
const GLOW = { x: 500, by: .086, a: .85 } as const;
/** In the picture when he begins: how low the far painting ends, and in which row the horizon is. */
const FAR = { end: 388, line: 214 } as const;
/** What stands between the light and him: how far each of the two rows moves with him, sideways and up, and how high its foot stands in the picture when he begins. */
const HILL = { by: .2, up: .16, foot: 262 } as const, ROW = { by: .48, up: .5, foot: 300 } as const;
/** The nearer row: which of the two, and from where on, in its own measure. */
const ROWS: readonly (readonly [name: string, x: number])[] = [['marsh-row1', -308], ['marsh-row2', 492], ['marsh-row1', 1292], ['marsh-row2', 2072]];
/** How much of a row lies under its foot. */
const DEEP = 120;
/** Walls right behind him: the hut from inside, and the thicket. Where they begin and how high they stand, in units. */
const WALLS = [{ name: 'marsh-in', x: 64 * CELL + 6, y: 10 * CELL }, { name: 'marsh-thick', x: DARK.from - 40, y: 14 * CELL - 20 }] as const;
/** What stands on posts: which ones, from which height in units down to which, and where, in units. */
const POSTS: readonly (readonly [from: number, to: number, at: readonly number[]])[] = [
  [172, 96, [1292, 1352, 1420, 1484]], [172, SEA - 30, [1634, 1690, 1746]], [92, SEA - 30, [1050, 1088]], [92, SEA - 30, [1772, 1812, 1848]], [152, 98, [1226, 1254]], [172, 98, [2766, 2812]]];
/** Which planks are what, by the field they begin in. */
const BOARDS: Readonly<Record<string, readonly [string, number]>> = { '64,9': ['deck', 34], '81,9': ['deck', 150], '52,5': ['deck', 90], '88,5': ['deck', 260], '61,7': ['beam', 20], '138,8': ['beam', 70], '62,15': ['beam', 120], '68,20': ['', 0] };
/** The hut's two walls, where its reeds lie on them, and how far they hang over. */
const HUT = { walls: [66 * CELL, 73 * CELL], low: 14 * CELL, high: 21 * CELL, thatch: 64 * CELL } as const;
/** From how high each of the traps hangs. */
const HANGS = [20.6 * CELL, 22.9 * CELL, 35.4 * CELL] as const;
/** The line that holds the tree: the post it goes to, and how far it sags. And the one the boat goes along: from post to post. */
const LINE = { x: 1784, y: 262, sag: 96, falls: 46 } as const, HAUL = { x0: 1852, x1: 2730, y: 134, sag: 16 } as const;
/** In the picture of the tree: where its foot is. And how much of it stays in the ground. */
const FOOT = [384, 738] as const;
/** What stands and hangs about: its foot, or the knot it hangs from, in units. */
const THINGS: readonly { readonly name: string; readonly x: number; readonly y: number; readonly hangs?: boolean; readonly over?: boolean }[] = [
  { name: 'lamp', x: -150, y: 100 }, { name: 'rack', x: 164, y: 100 }, { name: 'idol', x: 768, y: 100 }, { name: 'stake', x: LINE.x, y: 98 }, { name: 'moor', x: HAUL.x0 - 2, y: 98 }, { name: 'moor', x: HAUL.x1 + 4, y: 100 }, { name: 'baskets', x: 1196, y: 100 }, { name: 'net', x: 1240, y: 156, hangs: true }, { name: 'net', x: 2790, y: 176, hangs: true }, { name: 'spears', x: 1450, y: 200 }, { name: 'baskets', x: 2870, y: 100 }, { name: 'net', x: 1270, y: 314, hangs: true }, { name: 'lamp', x: 3388, y: 280 }, { name: 'spears', x: 3466, y: 280 }, { name: 'idol', x: 3540, y: 280 }];
/** The black things close to the eye: at which place, what, how far its foot lies under the picture. */
const NEAR: readonly (readonly [x: number, name: string, low: number])[] = [
  [-620, 'near0', 96], [-140, 'near2', 70], [330, 'near1', 116], [820, 'near2', 66], [1230, 'near0', 112], [1700, 'near2', 66], [2140, 'near1', 104], [2700, 'near0', 120], [3300, 'near2', 60], [3820, 'near0', 96], [4300, 'near2', 70], [4760, 'near1', 112], [5180, 'near0', 104], [5640, 'near2', 64], [6060, 'near0', 110], [6520, 'near2', 66]];
/** A gust comes every so many ticks, and runs that fast. For how many ticks each picture of a fall is seen, and which it is. */
const GUST = { every: 620, fast: 4.6 } as const, FALLS = [['r6', 4], ['r7', 5], ['r8', 6]] as const;
/** Where the lantern is in each picture of the one who carries it: in front of its feet, and above them. */
const LAMP: Record<string, readonly [number, number]> = { xa0: [32, 20], xa1: [30, 20], xa2: [31, 19], xa3: [27, 19], xa4: [33, 55], xa12: [32, 20], xa13: [30, 20], xa14: [31, 19], xa15: [27, 19], xa16: [33, 55], xa5: [14, 13], xa6: [37, 6], xa7: [34, 4], xa8: [18, 22] };
/** How far its light carries, in rings, and how much of the dark is left in each of them. How dark the thicket is at its darkest. */
const RINGS = [[62, 0], [84, .28], [104, .52], [122, .76]] as const, MURK = { a: .9, color: '#040706' } as const;

export class Fen extends Scape<Marsh> {
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: GAPS, pools: [], rings: HUNG, rotten: ROTTEN, stars: STARS, hearths: HEARTHS, thin: true, own: (x, y) => y >= 14 && y < 21 && x >= 66 && x < 75, planks: (x, y) => BOARDS[x + ',' + y] }, TINT); }
  fresh() { super.fresh(); this.snapped = -1; this.pressed = 0; }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'reeds') v.sedge.falls(b.x, b.z, Math.sign(b.n), Math.abs(b.n) > 1 ? 7 : 0);
    if (b.what === 'notch') { v.spray(b.x, y - b.y, 12, STRAW, -w.hero.face * 1.4, y); for (let k = 0; k < 5; k++) v.bit(b.x + (Math.random() - .5) * 40, y - 70 - Math.random() * 60, (Math.random() - .5) * .7, .2, 80, STRAW[k % 4], .006); }
    if (b.what === 'mat') { for (const s of [-1, 1]) { v.flares.add('crown', b.x + s * b.n * .32, y + 2, 3, 'tide'); v.flares.add('ripple', b.x + s * b.n * .5, y + 4, 4, 'tide'); } v.spray(b.x, y - 2, 26, TINT.drops, 0, y + 4); }
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'line') { this.snapped = 0; v.flares.add('hit', b.x, y, 3, 'cold', w.hero.face); v.spray(b.x, y, 18, TINT.wood, -1.4, y + 400); }
    if (b.what === 'runs') { v.spray(b.x, y - 4, 3, TINT.dirt, 1, y); }
    if (b.what === 'treefall') { for (let k = 0; k < 16; k++) v.puff(b.x - 150 + Math.random() * 250, y + 8 - Math.random() * 14, 24 + Math.random() * 34, 8 + Math.random() * 20, k % 3 ? 'soot' : 'smoke', Math.random() * 3, (Math.random() - .4) * .7, -Math.random() * .3); v.spray(b.x, y, 60, TINT.wood, .4, y + 60); v.spray(b.x - 120, y + 60, 30, TINT.drops, -.5, y + 160); v.flares.add('land', b.x, y + 6, 4, 'smoke'); }
  }
  protected inside(x: number) { return x > DARK.from && x < DARK.to ? 1 : 0; }
  protected moon(_n: number, cam: number) { return { x: GLOW.x - (cam + 480) * GLOW.by, a: GLOW.a }; }
  protected open(): Part[] { return [{ n: 0, x: 0, y: 0, w: W, h: H }]; }
  /** The sky over the water, islands far out, and the row of reeds and wrecks that stands nearer. */
  protected lies(_n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const x = cam + 480, h = high - 98, img = this.v.img, tall = (s: string) => img[s].height / FINE, wide = (s: string) => img[s].width / FINE, l: [string, number, number][] = [['marsh-far', Math.round(-x * GLOW.by), Math.round(FAR.end - tall('marsh-far') + h * .06)]];
    const mid = wide('marsh-mid'); for (let q = -90 - x * HILL.by; q < W; q += mid) if (q + mid > 0) l.push(['marsh-mid', Math.round(q), Math.round(HILL.foot + DEEP - tall('marsh-mid') + h * HILL.up)]);
    for (const [name, at] of ROWS) { const q = Math.round(at - x * ROW.by); if (q < W && q + wide(name) > 0) l.push([name, q, Math.round(ROW.foot + DEEP - tall(name) + h * ROW.up)]); } return l;
  }

  /* ---------- the dark, and the light in it ---------- */
  /** Where the lantern is just now, and how far its light carries. */
  private lamp(w: World): { x: number; y: number; k: number } | null { const g = this.rules(w).guide, l = LAMP[w.now(g.a).pic]; if (g.part === 'away') return null; if (g.hidden) return { x: g.a.x + 6, y: g.a.at! + 22, k: .3 }; return l ? { x: g.a.x + g.a.face * l[0], y: g.a.at! + g.a.y + l[1], k: Math.max(.24, g.light) } : null; }
  protected fire(w: World, a: Actor): readonly [number, number] | null {
    const l = this.lamp(w); if (!l) return null; const d = l.x - a.x, far = RINGS[3][0] * l.k + 26, k = 1 - Math.hypot(d, l.y - a.at! - a.y - 30) / far; return k > 0 ? [Math.min(1, k * 1.7) * (Math.abs(d) < 12 ? .7 : Math.sign(d)), Math.min(1, k * 1.8)] : null;
  }
  /** In the thicket nothing of the evening reaches anybody. */
  lamps(a: Actor): Lit[] | null { const l = super.lamps(a), k = this.shaded(a.x); if (!l || !k) return l; return l.flatMap(q => { const v = q.color === TINT.fire ? q.a : Math.round(q.a * (1 - k) * 3) / 3; return v > 0 ? [{ ...q, a: v }] : []; }); }
  private shaded(x: number) { return Math.round(Math.max(0, Math.min(1, (x - DARK.from) / DARK.fades, (DARK.to - x) / DARK.fades)) * 4) / 4; }
  private night: HTMLCanvasElement | null = null; private readonly murk = sheet(W, H); private readonly holes = new Map<number, HTMLCanvasElement>();
  /** The dark stands between the reeds: at its two ends it is torn from top to bottom, as they are. */
  private dusk() {
    const x0 = DARK.from - 20, wide = DARK.to - DARK.from + 40, g = sheet(wide, H); for (let x = 0; x < wide; x++) { const k = Math.max(0, Math.min(1, (x - 20) / DARK.fades, (wide - 20 - x) / DARK.fades)); let y = 0; while (y < H) { const n = 9 + Math.floor(grain(x * .9, y * .13) * 34), q = Math.floor(k * 5 + grain((x >> 1) * .7, y * .05) * 1.2 - .1) / 5; g.globalAlpha = Math.max(0, Math.min(1, q)) * MURK.a; g.fillStyle = MURK.color; g.fillRect(x, y, 1, n); y += n; } } g.globalAlpha = 1; void x0; return g.canvas;
  }
  /** What a light takes out of it: rings with a torn edge, never quite the same. */
  private hole(size: number) {
    let c = this.holes.get(size); if (c) return c; const r = Math.ceil(RINGS[3][0] * size / 20) + 6, g = sheet(r * 2, r * 2); for (let i = RINGS.length - 1; i >= 0; i--) { const [far, left] = RINGS[i], q = far * size / 20; g.globalCompositeOperation = 'copy'; if (i === RINGS.length - 1) { g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 1, 1); } g.globalCompositeOperation = 'source-over'; for (let v = -Math.ceil(q) - 5; v <= q + 5; v++) { const e = (s: number) => Math.round(Math.sqrt(Math.max(0, q * q - v * v)) + (grain(v * .37 + s * 9, size + i * 3) - .5) * 8 * Math.min(1, size / 12)), a = e(1), b = e(2); if (Math.abs(v) > q) continue; g.clearRect(r - a, r + v, a + b, 1); g.fillStyle = `rgba(0,0,0,${1 - left})`; g.fillRect(r - a, r + v, a + b, 1); } }
    this.holes.set(size, c = g.canvas); return c;
  }
  /** Over everybody who is in there. Only what has a light of its own shows in it. */
  private shuts(w: World) {
    const c = this.v.g, at = Math.round(DARK.from - 20 - w.cam); this.night ??= this.dusk(); if (at < W && at + this.night.width > 0) {
      const g = this.murk; g.globalCompositeOperation = 'copy'; g.drawImage(this.night, at, 0); g.globalCompositeOperation = 'destination-out'; const t = this.time, l = this.lamp(w); if (l) { const size = Math.max(4, Math.round(l.k * 20 + (grain(t * .09, 3) - .5) * 1.6)), m = this.hole(size); g.drawImage(m, Math.round(l.x - w.cam) - (m.width >> 1), Math.round(FEET - l.y + this.up) - (m.height >> 1)); }
      const own = this.hole(9); g.globalAlpha = .8; g.drawImage(own, Math.round(w.hero.x - w.cam) - (own.width >> 1), Math.round(FEET - w.hero.at! - w.hero.y - 30 + this.up) - (own.height >> 1)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; c.drawImage(g.canvas, 0, -this.up, W, H);
    }
    const l = this.lamp(w); if (l && l.x > w.cam - 60 && l.x < w.cam + W + 60) { const x = l.x - w.cam, y = FEET - l.y, k = (.82 + (grain(this.time * .11, 3) - .5) * .2) * l.k; this.v.cold(x, y, 13, k); this.v.cold(x, y, 40, k * .5); }
    for (const q of this.rules(w).canes.all) if (q.by && q.stirs > 0 && this.time % 23 > 4) { const x = Math.round(q.x - w.cam), y = FEET - q.at; c.fillStyle = '#c9f5e4'; for (const d of [-4, 2]) patch(c, x + d, y - 33, 2, 1); c.fillStyle = '#7aa399'; for (const d of [-4, 2]) patch(c, x + d, y - 32, 2, 1); }
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.posts(w, c); this.insides(w, c); this.lines(w, c); this.tree(w, c); this.built(w, c); this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.moving(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** Only where it is falling water would hide somebody; otherwise the water is a mirror, and that hides whoever is in it. */
  protected water(w: World, front: boolean) { if (!front) super.water(w, false); }
  pool(w: World): Pool | null {
    const y = FEET - SEA, high = H - y - this.up; if (high <= 0 || high >= 128) return null; const at = (n: number) => Math.round(n * CELL - w.cam), parts = GAPS.map(([a, b]) => [Math.max(0, at(a)), Math.min(W, at(b))] as const).filter(([a, b]) => b > a); if (!parts.length) return null;
    const line = FAR.line + (this.up - 98) * .06, by = 1.7; return { x0: parts[0][0], x1: parts[parts.length - 1][1], parts, ends: [], y, high, dark: .62, tone: '6,12,9', sky: [by, line + (y + this.up - line) * -.35] };
  }
  /** What stands in the water, and what is built on the bank. */
  private posts(w: World, c: CanvasRenderingContext2D) { for (const [k, [from, to, all]] of POSTS.entries()) for (const [n, at] of all.entries()) { const name = 'post' + (k + n) % 4, b = this.box(name), x = Math.round(at - w.cam); if (x < -30 || x > W + 30) continue; for (let y = from; y > to; y -= b[3]) this.put(c, name, x - (b[2] >> 1), FEET - y, [0, 0, b[2], Math.min(b[3], y - to)]); } }
  private insides(w: World, c: CanvasRenderingContext2D) { for (const q of WALLS) { const im = this.v.img[q.name], x = Math.round(q.x - w.cam), wide = im.width / FINE, tall = im.height / FINE; if (x < W && x + wide > 0) c.drawImage(im, x, FEET - q.y - tall, wide, tall); } }
  private built(w: World, c: CanvasRenderingContext2D) {
    const X = (x: number) => Math.round(x - w.cam); for (const x of HUT.walls) if (X(x) > -60 && X(x) < W) this.put(c, 'wall', X(x), FEET - HUT.high);
    { const b = this.box('thatch'), x = X(HUT.thatch); if (x < W && x > -b[2]) this.put(c, 'thatch', x, FEET - HUT.high - 6); } { const x = X(75 * CELL - 8), b = this.box('jib'); if (x < W && x > -b[2]) this.put(c, 'jib', x, FEET - HANGS[0] - 6); }
    for (const q of THINGS) { const b = this.box(q.name), x = X(q.x) - (b[2] >> 1); if (x > -b[2] && x < W) this.put(c, q.name, x, FEET - q.y - (q.hangs ? 0 : b[3] - 5)); }
    { const im = this.v.img['marsh-hull'], x = X(POST.hull) - HULL[0]; if (x < W) c.drawImage(im, x, FEET - 14 * CELL - HULL[1], im.width / FINE, im.height / FINE); }
  }
  /** A rope between two knots: it sags, and it is made of short twisted pieces. */
  private rope(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sag = 0, thick = 2) {
    const i = this.v.ink, n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let q = 0; q <= n; q++) { const k = q / n, x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k + 4 * sag * k * (1 - k)), m = q % 4; if (x < -4 || x > W + 4) continue; i.dot(x, y, i.color(m < 2 ? '#7d7a50' : '#3b4030')); if (thick > 1) i.dot(Math.abs(x1 - x0) > Math.abs(y1 - y0) ? x : x + 1, Math.abs(x1 - x0) > Math.abs(y1 - y0) ? y + 1 : y, i.color(m === 1 ? '#a9a670' : '#1c231b')); } i.flush(c);
  }
  /** The line that holds the tree goes over the whole water. When it is cut it falls, and the water has it. */
  private snapped = -1;
  private lines(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), X = (x: number) => x - w.cam, [kx, ky] = TREE.knot, a = X(LINE.x), b = X(kx); if (b > -20 && a < W + 20) { const t = r.bole.cut; if (t < 0) { const lean = r.bole.lean(); void lean; this.rope(c, a, FEET - LINE.y, b, FEET - ky, LINE.sag, 2); } else if (t < LINE.falls) { const k = t / LINE.falls; this.rope(c, a, FEET - LINE.y, b - 420 * k, FEET - ky + (ky - SEA) * k * k, LINE.sag + 90 * k, 2); } }
    const s = r.land.slab('punt')!, y = FEET - HAUL.y; if (X(HAUL.x1) > -20 && X(HAUL.x0) < W + 20) { const bow = FEET - s.top + 5; this.rope(c, X(HAUL.x0), y, X(s.x + 5), bow, HAUL.sag * Math.min(1, (s.x - HAUL.x0) / 200), 1); this.rope(c, X(s.x + s.w - 5), bow, X(HAUL.x1), y, HAUL.sag * Math.min(1, (HAUL.x1 - s.x - s.w) / 200), 1); }
  }
  private whole: Turned | null = null;
  /** It stands, creaks, goes over around its foot, and lies on the dike. */
  private tree(w: World, c: CanvasRenderingContext2D) {
    const b = this.rules(w).bole, im = this.v.img['marsh-tree'], x = Math.round(TREE.x - w.cam), y = FEET - TREE.y; if (x < -760 || x > W + 480) return; const lean = b.down ? TREE.over : b.cut < 0 ? 0 : b.lean(); this.whole ??= new Turned(() => im, [0, 0, im.width, im.height], FOOT, FINE);
    if (!lean) { c.drawImage(im, x - FOOT[0], y - FOOT[1], im.width / FINE, im.height / FINE); return; } const t = this.whole.at(lean); c.drawImage(t.im, x - t.x, y - t.y);
  }
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, X = (x: number) => Math.round(x - w.cam), Y = (y: number) => FEET - Math.round(y); { const b = this.box('stump'), x = X(TREE.x) - (b[2] >> 1); if (x < W && x > -b[2]) this.put(c, 'stump', x, FEET - TREE.y - b[3] + 6); }
    for (const [i, q] of LOADS.entries()) { const s = l.slab('load' + i)!, on = i === 0 || s.on; if (!on) continue; const x = X(s.x + s.w / 2), y = Y(s.top), b = this.box('eel'); if (x < -90 || x > W + 90) continue; this.rope(c, x, y - 26, X(q.x), Y(HANGS[i])); for (const d of [-1, 1]) this.rope(c, x, y - 26, x + d * (s.w / 2 - 6), y, 0, 1); this.put(c, 'eel', x - (b[2] >> 1), y - 7); }
    this.reeds(w, c); for (const m of r.canes.mats) if (m.slab.on) { const b = this.box('mat' + (m.of.x > 700 ? 1 : 0)), x = X(m.slab.x + m.slab.w / 2) - (b[2] >> 1); if (x < W && x > -b[2]) this.put(c, 'mat' + (m.of.x > 700 ? 1 : 0), x, Y(m.slab.top) - 5); }
    { const s = l.slab('punt')!, b = this.box('boat'), x = X(s.x + s.w / 2) - (b[2] >> 1); if (x < W && x > -b[2]) this.put(c, 'boat', x, Y(s.top) - BOATS); }
    this.rots(w, c); this.rings(w, c); this.hearths(w, c); this.stars(w, c); for (const [i, t] of r.thorns.all.entries()) this.spears(c, t, i, w.cam, false);
  }

  /* ---------- the reeds ---------- */
  /** How far the wind bends them just now: a gust runs over them from the left, and in between they swing by themselves. */
  private bent(x: number) { const t = this.time, g = ((t - x / GUST.fast) % GUST.every + GUST.every) % GUST.every; if (g < 92) return g < 9 ? 'r1' : g < 50 ? 'r2' : g < 62 ? 'r1' : g < 80 ? 'r3' : 'r0'; const q = (t + x * 1.9) % 230; return q < 44 ? 'r1' : q > 118 && q < 150 ? 'r3' : 'r0'; }
  /** Which picture of the low ones it is now, and whether it is seen from the other side. */
  private pic(q: Cane): [string, boolean] {
    if (q.cut) { let t = q.cut; for (const [n, long] of FALLS) { if (t <= long) return [n, q.dir < 0]; t -= long; } return ['r9', q.dir < 0]; }
    if (q.opens > 0) return ['r5', false]; if (q.stirs > 0) { const k = Math.floor(this.time / 4) % 4; return [['r4', 'r1', 'r4', 'r3'][k], k > 1]; } return [this.bent(q.x), false];
  }
  private flips(c: CanvasRenderingContext2D, name: string, x: number, y: number, ax: number, flip: boolean) { if (!flip) { this.put(c, name, x - ax, y); return; } c.save(); c.translate(x, y); c.scale(-1, 1); this.put(c, name, -ax, 0); c.restore(); }
  private readonly sheaves = [0, 1].map(() => null as Turned | null);
  private reeds(w: World, c: CanvasRenderingContext2D) {
    for (const q of this.rules(w).canes.all) { const x = Math.round(q.x - w.cam), y = FEET - q.at; if (x < -240 || x > W + 240) continue; if (q.tall) { this.tall(c, q, x, y); continue; } const [pic, flip] = this.pic(q), b = this.box(pic), wet = q.at < SEA + 10; if (wet && q.cut > 15) { this.put(c, 'mat1', x - 40, FEET - SEA - 3, [20, 0, 74, 9]); continue; } this.flips(c, pic, x, y - b[3] + 4, b[2] >> 1, flip); }
  }
  /** The tall ones: they sway row by row, a blow takes a bite out of them, then they go over and slide out on the water. */
  private tall(c: CanvasRenderingContext2D, q: Cane, x: number, y: number) {
    const [, , bw, bh] = this.box('tall'), foot = y + 4; if (!q.cut) {
      const shakes = q.stirs > 0 ? Math.sin(this.time * .9) * 2.4 : 0, wind = Math.sin((this.time + q.x) / 47) * 2.2 + q.tall * (3 + q.n * 5) + shakes; for (let r = 0; r < bh;) { const off = (v: number) => Math.round(wind * ((bh - v) / bh) ** 2), o = off(r); let n = 1; while (r + n < bh && off(r + n) === o) n++; this.put(c, 'tall', x - (bw >> 1) + o, foot - bh + r, [0, r, bw, n]); r += n; }
      if (q.n) { const i = this.v.ink, s = -q.tall; for (let v = 0; v < 9; v++) { const deep = 15 - Math.abs(v - 4) * 3 + Math.floor(grain(v * 1.7, q.x) * 6); for (let u = 0; u < deep; u++) i.dot(x + s * (STEMS - u), foot - 30 + v, i.color(u > deep - 2 ? '#8d9160' : '#070b09')); } i.flush(c); } return;
    }
    const b = this.box('stub'); this.put(c, 'stub', x - (b[2] >> 1), foot - b[3]); if (q.cut >= CANE.falls) return; const k = (q.cut / CANE.falls) ** 1.9, i = q.tall > 0 ? 0 : 1, t = (this.sheaves[i] ??= new Turned(() => this.sheet, this.box('tall'), [bw >> 1, bh - 14])).at(q.tall * k * Math.PI / 2); c.drawImage(t.im, x - t.x + q.tall * Math.round(MAT.from * k), foot - 14 - t.y + Math.round((q.at - SEA) * k ** 3));
  }

  /* ---------- in front ---------- */
  over(w: World) {
    const c = this.v.g, th = this.rules(w).thorns.all; for (const i of new Set(w.actors.flatMap(a => a.nailed ? [a.nailed.n] : []))) this.spears(c, th[i], i, w.cam, true); this.skin(w); this.v.sedge.over(w); this.shuts(w);
    const t = w.yard?.get('twig'); if (t) this.v.cold(t.x - w.cam, FEET + t.z - t.y - 10, 24, .5 + (grain(this.time * .11, 3) - .5) * .16);
    for (let i = 0; i < 18; i++) { const on = (this.time + i * 57) % 170; if (on > 60) continue; const x = ((i * 131.7 - w.cam * (.8 + i % 3 * .1) + Math.sin(this.time / 60 + i) * 16) % 680 + 680) % 680 - 20, y = 150 + i * 37 % 150 + Math.sin(this.time / 43 + i * 2) * 7 - this.up; c.fillStyle = on > 12 && on < 46 ? '#f0ec9e' : '#8d8c4e'; patch(c, x, y, 1, 1); }
  }
  dim(w: World, a: Actor) { const k = this.shaded(a.x); if (!k) return super.dim(w, a); const f = this.fire(w, a); return Math.round(Math.max(0, k * .8 * (1 - (f?.[1] ?? 0))) * 5) / 5; }
  private pressed = 0; private climbed = 0; private pulled = false;
  /** The key for his blade, over his head: when he stands before the first reeds, before the first tall ones, and where the line is tied. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene) return null; if (h.grip) return h.move === 'hang' && this.climbed < 1 ? { keys: ['up'], now: true } : null; if (h.y > 0) return null; const all = r.canes.all, low = all.find(q => q.x > 60 && !q.tall)!, high = all.find(q => q.tall)!, knot = r.bole.cut < 0 && Math.abs(h.x - TREE.knot[0]) < 70 && h.at! > TREE.knot[1] - 60;
    const near = [low, high].some(q => !q.cut && Math.abs(q.x - h.x) < CANE.half + 16 && Math.abs(q.at - h.at!) < 20); if (!near && !knot) { this.pressed = 0; return null; } return ++this.pressed > 24 && this.pressed < 540 ? { keys: ['blade'], now: true } : null;
  }
  tick(w: World) { super.tick(w); const v = this.v, r = this.rules(w), pulls = w.hero.move === 'pull'; if (pulls && !this.pulled) this.climbed++; this.pulled = pulls;
    for (const q of r.canes.all) if (!q.cut && q.stirs > 0 && q.stirs % 9 === 1 && Math.abs(q.x - w.cam - 320) < 400) v.bit(q.x + (Math.random() - .5) * 60, FEET - q.at - 70 - Math.random() * 20, (Math.random() - .5) * .8, .1, 44, STRAW[Math.random() * 4 | 0], .01);
    const b = r.bole; if (b.cut > 4 && !b.down) { const [x, y] = b.at(TREE.x + (Math.random() - .5) * 30, TREE.y + 100 + Math.random() * 560); v.bit(x, FEET - y, .3 + Math.random(), .2, 90, TINT.wood[b.cut % 3], .1); if (b.cut % 9 === 3) v.puff(TREE.x - 10 + Math.random() * 20, FEET - TREE.y, 26, 12, 'soot'); } }
  front(w: World) { const c = this.v.g, cam = w.cam, high = this.rules(w).land.high; for (const [x, name, low] of NEAR) { const b = this.box(name), at = Math.round(x - cam * 1.32); if (at > -b[2] && at < W) this.put(c, name, at, Math.round(Math.max(H - b[3] + 6, H - b[3] + low + (high - 98) * 1.2))); } }
}
/** What flies about when a blade goes through them. */
const STRAW = ['#a89a58', '#7d7440', '#565330', '#b08a54', '#3d3f28'];
/** In the picture of the ship: the left foot of the hole in its side. In that of the boat: in which row its boards lie. */
const HULL = [123, 433] as const, BOATS = 6;
/** Half the width of a tall sheaf where its stems stand; its leaves go further out. */
const STEMS = 18;
void BOAT;
